from fastapi import Depends

from app.dependencies.auth import require_role
from app.main import app


@app.get("/_teacher_only")
def _teacher_only(user=Depends(require_role("teacher"))):
    return {"id": user.id}


def reg(client, role="student", email="a@x.com", **kw):
    body = dict(full_name="Ann Lee", email=email, password="password1",
                confirm_password="password1", role=role) | kw
    return client.post("/api/auth/register", json=body)


def auth(r):
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def test_register_login_me(client):
    r = reg(client)
    assert r.status_code == 201 and r.json()["user"]["role"] == "student"
    assert "password" not in r.text
    r = client.post("/api/auth/login", json={"email": "A@x.com", "password": "password1"})
    assert r.status_code == 200
    assert client.get("/api/auth/me", headers=auth(r)).json()["email"] == "a@x.com"


def test_validation_and_errors(client):
    assert reg(client, confirm_password="nope1234").status_code == 422
    assert reg(client, role="admin").status_code == 422
    assert reg(client, password="short", confirm_password="short").status_code == 422
    assert reg(client).status_code == 201
    assert reg(client, email="A@X.com").status_code == 409
    bad = client.post("/api/auth/login", json={"email": "a@x.com", "password": "wrongpass"})
    assert bad.status_code == 401


def test_protected_and_roles(client):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401
    student = reg(client)
    teacher = reg(client, role="teacher", email="t@x.com")
    assert client.get("/_teacher_only", headers=auth(student)).status_code == 403
    assert client.get("/_teacher_only", headers=auth(teacher)).status_code == 200


def test_login_rate_limit(client):
    reg(client)
    for _ in range(10):
        r = client.post("/api/auth/login", json={"email": "a@x.com", "password": "wrongpass"})
        assert r.status_code == 401
    assert client.post("/api/auth/login", json={"email": "a@x.com", "password": "password1"}).status_code == 429
