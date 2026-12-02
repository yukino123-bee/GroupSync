import hmac

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token, password_version
from app.models.user import User

bearer = HTTPBearer(auto_error=False)


def get_current_user(creds=Depends(bearer), db: Session = Depends(get_db)) -> User:
    decoded = decode_access_token(creds.credentials) if creds else None
    if not decoded:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    user_id, pv = decoded
    user = db.get(User, user_id)
    if not user or not hmac.compare_digest(pv, password_version(user.password_hash)):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    return user


def require_role(role: str):
    def check(user: User = Depends(get_current_user)) -> User:
        if user.role != role:
            raise HTTPException(status.HTTP_403_FORBIDDEN, f"{role.capitalize()} account required")
        return user

    return check
