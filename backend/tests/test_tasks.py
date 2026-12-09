from sqlalchemy import select
import pytest

from app.core.database import SessionLocal
from app.models.task import ActivityLog
from tests.conftest import register


@pytest.mark.parametrize("departure", ["leave", "remove"])
def test_departed_member_cannot_see_assigned_tasks(client, departure):
    lead, mem, out, gid, ids = team(client)
    task = client.post(f"/api/groups/{gid}/tasks", headers=lead, json={
        "title": "Private task", "assignee_id": ids["member"], "deadline": "2030-01-01T00:00:00Z",
    }).json()
    # Membership in another group must not restore access to the departed group.
    client.post("/api/groups", headers=mem, json={"name": "Other group", "project_title": "Other project"})
    assert client.get("/api/student/dashboard", headers=mem).json()["pending_tasks"] == 1
    if departure == "leave":
        response = client.post(f"/api/groups/{gid}/leave", headers=mem)
    else:
        response = client.delete(f"/api/groups/{gid}/members/{ids['member']}", headers=lead)
    assert response.status_code == 204
    assert client.get("/api/tasks/mine", headers=mem).json() == []
    dashboard = client.get("/api/student/dashboard", headers=mem).json()
    assert dashboard["pending_tasks"] == 0
    assert dashboard["upcoming_deadlines"] == []
    assert client.get(f"/api/groups/{gid}/tasks/{task['id']}", headers=mem).status_code == 404
    assert client.get(f"/api/groups/{gid}/tasks/{task['id']}", headers=lead).status_code == 200


def team(client):
    lead = register(client, "student", "l@x.com")
    mem = register(client, "student", "m@x.com")
    out = register(client, "student", "o@x.com")
    g = client.post("/api/groups", json={"name": "Alpha", "project_title": "Project"}, headers=lead).json()
    r = client.post("/api/groups/join", json={"group_code": g["group_code"]}, headers=mem).json()
    client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead)
    d = client.get(f"/api/groups/{g['id']}", headers=lead).json()
    ids = {m["role"]: m["user_id"] for m in d["members"]}
    return lead, mem, out, g["id"], ids


def test_task_lifecycle_and_visibility(client):
    lead, mem, out, gid, ids = team(client)
    url = f"/api/groups/{gid}/tasks"
    body = {"title": "Design DB", "assignee_id": ids["member"], "priority": "high",
            "deadline": "2026-12-01T10:00:00+08:00", "description": " "}
    r = client.post(url, json=body, headers=lead)
    assert r.status_code == 201
    t = r.json()
    assert t["status"] == "pending" and t["description"] is None and t["assignee_name"] == "Ann Lee"
    assert t["deadline"] == "2026-12-01T02:00:00Z"  # stored as UTC

    own = client.post(url, json=body | {"title": "Lead's own", "assignee_id": ids["leader"]}, headers=lead).json()
    assert len(client.get(url, headers=lead).json()) == 2
    assert [x["id"] for x in client.get(url, headers=mem).json()] == [t["id"]]  # member sees only theirs
    assert client.get(f"{url}/{own['id']}", headers=mem).status_code == 404
    assert client.get(f"{url}/{t['id']}", headers=mem).status_code == 200
    assert client.get(url, headers=out).status_code == 404  # outsider
    assert [x["id"] for x in client.get("/api/tasks/mine", headers=mem).json()] == [t["id"]]

    # reassign, then soft-delete; history stays in the activity log
    r = client.put(f"{url}/{t['id']}", json=body | {"assignee_id": ids["leader"]}, headers=lead)
    assert r.json()["assignee_id"] == ids["leader"]
    assert client.get("/api/tasks/mine", headers=mem).json() == []
    assert client.delete(f"{url}/{t['id']}", headers=lead).status_code == 204
    assert client.get(f"{url}/{t['id']}", headers=lead).status_code == 404
    with SessionLocal() as db:
        actions = [a.action for a in db.scalars(select(ActivityLog).where(ActivityLog.task_id == t["id"]))]
    assert actions == ["task_created", "task_assigned", "task_reassigned", "task_edited", "task_deleted"]


def test_task_permissions_and_validation(client):
    lead, mem, out, gid, ids = team(client)
    url = f"/api/groups/{gid}/tasks"
    body = {"title": "Design DB", "assignee_id": ids["member"]}
    t = client.post(url, json=body, headers=lead).json()
    for h in (mem, out):  # members and outsiders can't create, edit or delete
        assert client.post(url, json=body, headers=h).status_code in (403, 404)
        assert client.put(f"{url}/{t['id']}", json=body, headers=h).status_code in (403, 404)
        assert client.delete(f"{url}/{t['id']}", headers=h).status_code in (403, 404)
    outsider_id = client.get("/api/auth/me", headers=out).json()["id"]
    assert client.post(url, json=body | {"assignee_id": outsider_id}, headers=lead).status_code == 422
    assert client.post(url, json=body | {"title": "x"}, headers=lead).status_code == 422
    assert client.post(url, json=body | {"priority": "urgent"}, headers=lead).status_code == 422
    teacher = register(client, "teacher", "t@x.com")
    assert client.get("/api/tasks/mine", headers=teacher).status_code == 403
    assert client.get(f"/api/groups/{gid}/tasks/9999", headers=lead).status_code == 404
