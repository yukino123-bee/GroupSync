import os

os.environ["ENVIRONMENT"] = "test"
os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32bytes"
os.environ["DATABASE_URL"] = "sqlite:///./pytest.db"
os.environ["UPLOAD_DIR"] = "./test_uploads"
os.environ["MAX_UPLOAD_MB"] = "1"

import shutil  # noqa: E402

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core.database import Base, engine  # noqa: E402
from app.core.rate_limit import reset_rate_limits  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def client():
    reset_rate_limits()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    shutil.rmtree("./test_uploads", ignore_errors=True)
    return TestClient(app)


def register(client, role="student", email="a@x.com"):
    r = client.post("/api/auth/register", json=dict(
        full_name="Ann Lee", email=email, password="password1",
        confirm_password="password1", role=role))
    return {"Authorization": f"Bearer {r.json()['access_token']}"}
