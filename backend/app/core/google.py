from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from app.core.config import settings

_request = google_requests.Request()


def google_client_ids() -> list[str]:
    return [c.strip() for c in settings.GOOGLE_CLIENT_ID.split(",") if c.strip()]


def verify_google_credential(credential: str) -> dict | None:
    """Checks a Google ID token's signature, expiry, issuer and audience. Returns its claims or None."""
    client_ids = google_client_ids()
    if not client_ids:
        return None
    try:
        claims = id_token.verify_oauth2_token(credential, _request, audience=None)
    except ValueError:
        return None
    if claims.get("aud") not in client_ids:
        return None
    if claims.get("iss") not in ("accounts.google.com", "https://accounts.google.com"):
        return None
    if not claims.get("email") or not claims.get("email_verified"):
        return None
    return claims
