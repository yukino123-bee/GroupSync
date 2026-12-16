import secrets
import requests
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.google import google_client_ids, verify_google_credential
from app.core.rate_limit import rate_limit
from app.core.security import create_access_token, hash_password, verify_password
from app.dependencies.auth import get_current_user
from app.models.user import User
from app.schemas.user import ForgotPasswordIn, GoogleIn, LoginIn, PasswordIn, ProfileIn, RegisterIn, ResetPasswordIn, TokenOut, UserOut
from jose import JWTError, jwt

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _token(user: User) -> TokenOut:
    return TokenOut(access_token=create_access_token(user.id, user.password_hash), user=user)


@router.post("/register", response_model=TokenOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(rate_limit("register", limit=10, window=60))])
def register(data: RegisterIn, db: Session = Depends(get_db)):
    email = data.email.lower()
    user = User(full_name=data.full_name.strip(), email=email, role=data.role,
                password_hash=hash_password(data.password))
    db.add(user)
    try:
        db.commit()  # unique index is the source of truth, avoids a check-then-insert race
    except IntegrityError:
        db.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    return _token(user)


@router.post("/login", response_model=TokenOut,
             dependencies=[Depends(rate_limit("login", limit=10, window=60))])
def login(data: LoginIn, db: Session = Depends(get_db)):
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    return _token(user)


@router.post("/forgot-password", dependencies=[Depends(rate_limit("forgot-password", limit=5, window=900))])
def forgot_password(data: ForgotPasswordIn, db: Session = Depends(get_db)):
    # Always return the same response so account existence is not disclosed.
    user = db.scalar(select(User).where(User.email == data.email.lower()))
    if user and settings.RESEND_API_KEY:
        token = jwt.encode(
            {"sub": str(user.id), "purpose": "password-reset", "exp": datetime.now(timezone.utc) + timedelta(minutes=30)},
            settings.SECRET_KEY,
            algorithm=settings.ALGORITHM,
        )
        reset_url = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={token}"
        try:
            response = requests.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {settings.RESEND_API_KEY}", "Content-Type": "application/json"},
                json={
                    "from": settings.RESEND_FROM_EMAIL,
                    "to": [user.email],
                    "subject": "Reset your GroupSync password",
                    "html": f"<p>We received a request to reset your GroupSync password.</p><p><a href=\"{reset_url}\">Reset your password</a></p><p>This link expires in 30 minutes.</p>",
                },
                timeout=10,
            )
            response.raise_for_status()
        except requests.RequestException:
            # Do not reveal provider/account details to the caller.
            pass
    return {"message": "If an account exists for that email, a reset link has been sent."}


@router.post("/reset-password", response_model=TokenOut, dependencies=[Depends(rate_limit("reset-password", limit=10, window=900))])
def reset_password(data: ResetPasswordIn, db: Session = Depends(get_db)):
    try:
        claims = jwt.decode(data.token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if claims.get("purpose") != "password-reset":
            raise JWTError
        user_id = int(claims["sub"])
    except (JWTError, KeyError, ValueError, TypeError):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reset link is invalid or expired")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "This reset link is invalid or expired")
    user.password_hash = hash_password(data.password)
    db.commit()
    return _token(user)


@router.post("/google", response_model=TokenOut,
             dependencies=[Depends(rate_limit("google", limit=10, window=60))])
def google_login(data: GoogleIn, db: Session = Depends(get_db)):
    if not google_client_ids():
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Google sign-in is not configured")
    claims = verify_google_credential(data.credential)
    if not claims:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Google sign-in failed. Please try again.")

    sub, email = claims["sub"], claims["email"].lower()
    user = db.scalar(select(User).where(User.google_sub == sub))
    if not user:
        # Google verified this email, so it's safe to link an existing password account to it
        user = db.scalar(select(User).where(User.email == email))
        if user:
            user.google_sub = sub
        else:
            name = (claims.get("name") or email.split("@")[0]).strip()[:120]
            user = User(full_name=name if len(name) >= 2 else email[:120], email=email, role=data.role,
                        google_sub=sub, password_hash=hash_password(secrets.token_urlsafe(32)))
            db.add(user)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            raise HTTPException(status.HTTP_409_CONFLICT, "This account is already linked. Please try again.")
    return _token(user)


@router.get("/me", response_model=UserOut)
def me(user: User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=UserOut)
def update_profile(data: ProfileIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    user.full_name = data.full_name.strip()
    db.commit()
    return user


@router.post("/change-password", response_model=TokenOut)
def change_password(data: PasswordIn, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect")
    user.password_hash = hash_password(data.new_password)
    db.commit()
    return _token(user)
