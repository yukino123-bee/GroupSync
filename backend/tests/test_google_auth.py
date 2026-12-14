import pytest

from app.core import google as google_mod
from app.core.config import settings
from app.routers import auth as auth_router

CLIENT_ID = "test-client.apps.googleusercontent.com"


@pytest.fixture()
def google(monkeypatch):
    """Fakes Google's token check: the credential string maps to a set of claims."""
    tokens = {}
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", CLIENT_ID)
    monkeypatch.setattr(auth_router, "verify_google_credential", lambda c: tokens.get(c))
    return tokens


def claims(sub="g-1", email="g@x.com", name="Gina Park"):
    return {"sub": sub, "email": email, "email_verified": True, "name": name, "aud": CLIENT_ID}


def gpost(client, credential, role="student"):
    return client.post("/api/auth/google", json={"credential": credential, "role": role})


def test_google_creates_account_with_role_then_logs_in(client, google):
    google["token-aaaaaaaaaaaaaaaaaaaa"] = claims()
    r = gpost(client, "token-aaaaaaaaaaaaaaaaaaaa", role="teacher")
    assert r.status_code == 200
    user = r.json()["user"]
    assert user["email"] == "g@x.com" and user["role"] == "teacher" and user["full_name"] == "Gina Park"
    headers = {"Authorization": f"Bearer {r.json()['access_token']}"}
    assert client.get("/api/auth/me", headers=headers).status_code == 200

    # second sign-in finds the same account, and role from the form doesn't change it
    again = gpost(client, "token-aaaaaaaaaaaaaaaaaaaa", role="student")
    assert again.json()["user"]["id"] == user["id"] and again.json()["user"]["role"] == "teacher"


def test_google_links_existing_password_account(client, google):
    client.post("/api/auth/register", json=dict(full_name="Ann Lee", email="ann@x.com", password="password1",
                                                confirm_password="password1", role="student"))
    google["token-bbbbbbbbbbbbbbbbbbbb"] = claims(sub="g-2", email="Ann@x.com")
    r = gpost(client, "token-bbbbbbbbbbbbbbbbbbbb", role="teacher")
    assert r.status_code == 200 and r.json()["user"]["full_name"] == "Ann Lee"
    assert r.json()["user"]["role"] == "student"
    # password login still works after linking
    assert client.post("/api/auth/login", json={"email": "ann@x.com", "password": "password1"}).status_code == 200


def test_google_rejects_bad_token_and_unconfigured(client, google, monkeypatch):
    assert gpost(client, "token-not-known-xxxxxxxxx").status_code == 401
    assert gpost(client, "token-not-known-xxxxxxxxx", role="admin").status_code == 422
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", "")
    assert gpost(client, "token-not-known-xxxxxxxxx").status_code == 503


def test_verifier_checks_audience_and_verified_email(monkeypatch):
    monkeypatch.setattr(settings, "GOOGLE_CLIENT_ID", f"other-id, {CLIENT_ID}")
    base = claims() | {"iss": "https://accounts.google.com"}
    for payload, ok in [(base, True), (base | {"aud": "evil"}, False),
                        (base | {"email_verified": False}, False), (base | {"iss": "evil.com"}, False)]:
        monkeypatch.setattr(google_mod.id_token, "verify_oauth2_token", lambda *a, p=payload, **k: p)
        assert (google_mod.verify_google_credential("x") is not None) is ok

    def boom(*a, **k):
        raise ValueError("bad signature")
    monkeypatch.setattr(google_mod.id_token, "verify_oauth2_token", boom)
    assert google_mod.verify_google_credential("x") is None
