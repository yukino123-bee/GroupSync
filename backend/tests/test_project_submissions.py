import os
import pytest

from app.core.database import SessionLocal
from app.models.project_submission import ProjectSubmission
from tests.conftest import register
from tests.test_tasks import team

CLASS = dict(name="Web", academic_year="2026-2027", year_level="3")


@pytest.mark.parametrize("old_status", ["approved", "pending_evaluation", "needs_revision"])
def test_class_transfer_uses_current_class_status_and_preserves_versions(client, old_status):
    lead, mem, out, gid, url = enrolled_team(client)
    old = submit(client, lead, url).json()
    set_status(old["id"], old_status)
    old_teacher = client.post("/api/auth/login", json={"email": "t@x.com", "password": "password1"}).json()
    headers = {"Authorization": f"Bearer {old_teacher['access_token']}"}
    assert client.post(f"/api/classes/{old['class_id']}/groups/{gid}/remove", headers=headers).status_code == 204
    teacher = register(client, "teacher", "new-teacher@x.com")
    new_class = client.post("/api/classes", json=CLASS | {"name": "New class"}, headers=teacher).json()
    request = client.post(f"/api/groups/{gid}/enrollment", json={"class_code": new_class["class_code"]}, headers=lead).json()
    assert client.post(f"/api/enrollments/{request['id']}/approve", headers=teacher).status_code == 200
    progress = client.get("/api/teacher/groups", headers=teacher).json()[0]
    assert progress["latest_version"] is None
    response = submit(client, lead, url)
    assert response.status_code == 201
    new = response.json()
    assert new["class_id"] == new_class["id"] and new["version"] == 2
    assert submit(client, lead, url).status_code == 409
    set_status(new["id"], "needs_revision")
    assert submit(client, lead, url).json()["version"] == 3
    history = client.get(url, headers=mem).json()
    assert [v["version"] for v in history] == [3, 2, 1]
    assert history[-1]["class_id"] == old["class_id"]


def enrolled_team(client):
    t = register(client, "teacher", "t@x.com")
    lead, mem, out, gid, ids = team(client)
    c = client.post("/api/classes", json=CLASS, headers=t).json()
    req = client.post(f"/api/groups/{gid}/enrollment", json={"class_code": c["class_code"]}, headers=lead).json()
    client.post(f"/api/enrollments/{req['id']}/approve", headers=t)
    return lead, mem, out, gid, f"/api/groups/{gid}/project-submissions"


def submit(client, h, url, title="Library System", files=(("a.pdf", b"one"), ("b.zip", b"two"))):
    return client.post(url, data={"project_title": title, "notes": "final"},
                       files=[("files", f) for f in files], headers=h)


def set_status(pid, value):
    with SessionLocal() as db:
        db.get(ProjectSubmission, pid).status = value
        db.commit()


def test_versions_preserved_and_rules(client):
    lead, mem, out, gid, url = enrolled_team(client)
    r = submit(client, lead, url)
    assert r.status_code == 201
    v1 = r.json()
    assert v1["version"] == 1 and v1["status"] == "pending_evaluation" and v1["class_name"] == "Web"
    assert [f["file_name"] for f in v1["files"]] == ["a.pdf", "b.zip"]

    assert submit(client, lead, url).status_code == 409  # v1 still waiting for the teacher
    set_status(v1["id"], "needs_revision")
    v2 = submit(client, lead, url, files=[("c.pdf", b"three")]).json()
    assert v2["version"] == 2
    versions = client.get(url, headers=mem).json()  # members can follow progress, newest first
    assert [v["version"] for v in versions] == [2, 1]
    assert [f["file_name"] for f in versions[1]["files"]] == ["a.pdf", "b.zip"]  # v1 untouched

    f = versions[1]["files"][0]
    assert client.get(f"{url}/{v1['id']}/files/{f['id']}/download", headers=mem).content == b"one"
    set_status(v2["id"], "approved")
    assert submit(client, lead, url).status_code == 409  # approved is final


def test_permissions_and_validation(client):
    lead, mem, out, gid, url = enrolled_team(client)
    assert submit(client, mem, url).status_code == 403  # only the leader submits
    assert submit(client, out, url).status_code == 404
    assert client.get(url, headers=out).status_code == 404
    assert submit(client, lead, url, files=[("x.exe", b"bad")]).status_code == 422
    assert submit(client, lead, url, title="x").status_code == 422
    assert client.post(url, data={"project_title": "Library"}, headers=lead).status_code == 422  # no files
    # first file is fine, second is rejected: the first must not be left behind
    assert submit(client, lead, url, files=[("a.pdf", b"ok"), ("x.exe", b"bad")]).status_code == 422
    assert os.listdir("./test_uploads") == []
    assert client.get(url, headers=lead).json() == []
    v = submit(client, lead, url).json()
    assert client.get(f"{url}/{v['id']}/files/{v['files'][0]['id']}/download", headers=out).status_code == 404
    assert client.get(f"{url}/{v['id']}/files/9999/download", headers=lead).status_code == 404


def test_group_must_be_enrolled(client):
    lead, mem, out, gid, ids = team(client)
    r = submit(client, lead, f"/api/groups/{gid}/project-submissions")
    assert r.status_code == 409 and "Enroll" in r.json()["detail"]
