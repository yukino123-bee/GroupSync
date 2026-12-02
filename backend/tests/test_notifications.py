from tests.conftest import register
from tests.test_evaluations import ev, setup as eval_setup
from tests.test_project_submissions import enrolled_team, submit
from tests.test_submissions import up
from tests.test_tasks import team


def msgs(client, h):
    return [n["message"] for n in client.get("/api/notifications", headers=h).json()]


def count(client, h):
    return client.get("/api/notifications/unread-count", headers=h).json()["count"]


def test_task_flow_notifications(client):
    lead, mem, out, gid, ids = team(client)
    assert msgs(client, lead) == ["Ann Lee wants to join Alpha"]  # join request reached the leader
    base = f"/api/groups/{gid}/tasks"
    t = client.post(base, json={"title": "Design DB", "assignee_id": ids["member"]}, headers=lead).json()
    url = f"{base}/{t['id']}"
    assert msgs(client, mem) == ["New task assigned: Design DB"]
    up(client, mem, url)
    assert "Ann Lee submitted work for: Design DB" in msgs(client, lead)
    client.post(url + "/review", json={"action": "request_revision", "feedback": "More"}, headers=lead)
    assert msgs(client, mem)[0] == "Revision requested: Design DB"
    up(client, mem, url)
    client.post(url + "/review", json={"action": "approve"}, headers=lead)
    assert msgs(client, mem)[0] == "Approved: Design DB"
    assert msgs(client, out) == []  # outsiders get nothing

    # reassigning notifies the new assignee
    client.put(url, json={"title": "Design DB", "assignee_id": ids["leader"]}, headers=lead)
    assert msgs(client, lead)[0] == "New task assigned: Design DB"


def test_read_state_and_isolation(client):
    lead, mem, out, gid, ids = team(client)
    client.post(f"/api/groups/{gid}/tasks", json={"title": "Task A", "assignee_id": ids["member"]}, headers=lead)
    client.post(f"/api/groups/{gid}/tasks", json={"title": "Task B", "assignee_id": ids["member"]}, headers=lead)
    assert count(client, mem) == 2
    first, second = client.get("/api/notifications", headers=mem).json()  # newest first
    assert first["message"].endswith("Task B") and first["read"] is False and first["created_at"].endswith("Z")
    assert client.post(f"/api/notifications/{first['id']}/read", headers=mem).json()["read"] is True
    assert count(client, mem) == 1
    assert client.post(f"/api/notifications/{second['id']}/read", headers=lead).status_code == 404  # not theirs
    assert client.post(f"/api/notifications/{second['id']}/read", headers=out).status_code == 404
    assert client.get("/api/notifications?unread_only=true", headers=mem).json()[0]["id"] == second["id"]
    assert client.post("/api/notifications/read-all", headers=mem).status_code == 204
    assert count(client, mem) == 0 and len(client.get("/api/notifications", headers=mem).json()) == 2  # history kept
    assert client.get("/api/notifications").status_code == 401
    assert len(client.get("/api/notifications?limit=1", headers=mem).json()) == 1


def test_enrollment_and_evaluation_notifications(client):
    lead, mem, out, gid, url, t, v = eval_setup(client)
    assert any("asked to enroll" in m for m in msgs(client, t))
    assert any(m.startswith("Alpha submitted Library System") for m in msgs(client, t))
    assert "Enrollment of Alpha in Web was approved" in msgs(client, lead)

    ev(client, t, v["id"], grade=60, decision="needs_revision")
    assert "Your teacher requests a revision of Alpha (version 1)" in msgs(client, lead)
    assert "Alpha was evaluated: 60/100" in msgs(client, mem)
    assert not any("was evaluated" in m for m in msgs(client, lead))  # leader gets the revision notice only
    v2 = submit(client, lead, url, files=[("c.pdf", b"3")]).json()
    ev(client, t, v2["id"], grade=90)
    assert "Alpha was evaluated: 90/100" in msgs(client, lead) and "Alpha was evaluated: 90/100" in msgs(client, mem)


def test_announcements(client):
    teacher = register(client, "teacher", "t@x.com")
    other = register(client, "teacher", "other@x.com")
    lead, mem, out, gid, ids = team(client)
    c = client.post("/api/classes", json={"name": "Web", "academic_year": "2026-2027", "year_level": "3"}, headers=teacher).json()
    r = client.post(f"/api/groups/{gid}/enrollment", json={"class_code": c["class_code"]}, headers=lead).json()
    client.post(f"/api/enrollments/{r['id']}/approve", headers=teacher)

    a = client.post("/api/announcements", json={"type": "class", "class_id": c["id"], "title": "Midterm", "message": "Friday"}, headers=teacher)
    assert a.status_code == 201 and a.json()["type"] == "class" and a.json()["teacher_name"] == "Ann Lee"
    g = client.post("/api/announcements", json={"type": "group", "group_id": gid, "title": "Alpha only", "message": "See me"}, headers=teacher).json()
    assert g["group_name"] == "Alpha"
    for h in (lead, mem):  # every member of the enrolled group is notified
        assert "New announcement in Web: Midterm" in msgs(client, h)
        assert [x["title"] for x in client.get("/api/announcements", headers=h).json()] == ["Alpha only", "Midterm"]
    assert [x["title"] for x in client.get(f"/api/announcements?group_id={gid}", headers=mem).json()] == ["Alpha only", "Midterm"]
    assert client.get("/api/announcements", headers=out).json() == []  # not in any class
    assert client.get(f"/api/announcements?group_id={gid}", headers=out).status_code == 404
    assert msgs(client, out) == []

    assert [x["title"] for x in client.get("/api/announcements", headers=teacher).json()] == ["Alpha only", "Midterm"]
    assert client.get("/api/announcements", headers=other).json() == []
    # validation + permissions
    body = {"type": "class", "class_id": c["id"], "title": "x", "message": "m"}
    assert client.post("/api/announcements", json=body | {"title": "Hi"}, headers=other).status_code == 404
    assert client.post("/api/announcements", json=body | {"type": "group", "group_id": gid, "title": "Hi"}, headers=other).status_code == 404
    assert client.post("/api/announcements", json=body | {"title": "Hi"}, headers=lead).status_code == 403
    assert client.post("/api/announcements", json={"type": "class", "title": "Hi", "message": "m"}, headers=teacher).status_code == 422
    assert client.post("/api/announcements", json=body | {"title": "Hi", "message": "  "}, headers=teacher).status_code == 422
