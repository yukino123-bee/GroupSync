from tests.conftest import register
from tests.test_evaluations import ev, setup as eval_setup
from tests.test_submissions import up
from tests.test_tasks import team


def test_student_dashboard_and_pages(client):
    lead, mem, out, gid, ids = team(client)
    base = f"/api/groups/{gid}/tasks"
    t1 = client.post(base, json={"title": "Late task", "assignee_id": ids["member"], "deadline": "2030-01-02T00:00:00Z"}, headers=lead).json()
    client.post(base, json={"title": "Soon task", "assignee_id": ids["member"], "deadline": "2030-01-01T00:00:00Z"}, headers=lead)
    client.post(base, json={"title": "Leader's own", "assignee_id": ids["leader"]}, headers=lead)
    d = client.get("/api/student/dashboard", headers=mem).json()
    assert (d["groups_count"], d["classes_count"], d["pending_tasks"]) == (1, 0, 2)
    assert [x["title"] for x in d["upcoming_deadlines"]] == ["Soon task", "Late task"]  # soonest first
    acts = [a["action"] for a in d["recent_activity"]]
    assert "task_assigned" in acts and all(a["group_name"] == "Alpha" for a in d["recent_activity"])

    up(client, mem, f"{base}/{t1['id']}")  # submitted work no longer counts as pending
    assert client.get("/api/student/dashboard", headers=mem).json()["pending_tasks"] == 1
    # member's feed excludes the leader's own task; the leader's feed includes everything
    mem_titles = {a["task_title"] for a in client.get("/api/student/dashboard", headers=mem).json()["recent_activity"]}
    lead_titles = {a["task_title"] for a in client.get("/api/student/dashboard", headers=lead).json()["recent_activity"]}
    assert "Leader's own" not in mem_titles and "Leader's own" in lead_titles
    assert client.get("/api/student/dashboard", headers=out).json()["groups_count"] == 0
    assert client.get("/api/student/dashboard", headers=register(client, "teacher", "tt@x.com")).status_code == 403


def test_student_classes_and_submissions(client):
    lead, mem, out, gid, url, t, v = eval_setup(client)
    classes = client.get("/api/student/classes", headers=mem).json()
    assert [(c["name"], c["group_name"], c["teacher_name"]) for c in classes] == [("Web", "Alpha", "Ann Lee")]
    assert client.get("/api/student/classes", headers=out).json() == []
    subs = client.get("/api/student/submissions", headers=mem).json()
    assert [s["id"] for s in subs] == [v["id"]]
    assert client.get("/api/student/submissions", headers=out).json() == []


def test_teacher_dashboard_and_groups(client):
    lead, mem, out, gid, url, t, v = eval_setup(client)
    base = f"/api/groups/{gid}/tasks"
    ids = {m["role"]: m["user_id"] for m in client.get(f"/api/groups/{gid}", headers=lead).json()["members"]}
    for title in ("One task", "Two task"):
        client.post(base, json={"title": title, "assignee_id": ids["member"]}, headers=lead)
    d = client.get("/api/teacher/dashboard", headers=t).json()
    assert (d["classes_count"], d["groups_count"], d["pending_enrollments"], d["pending_evaluations"]) == (1, 1, 0, 1)
    assert [s["id"] for s in d["recent_submissions"]] == [v["id"]]
    g = d["group_progress"][0]
    assert (g["group_name"], g["member_count"], g["tasks_total"], g["tasks_done"]) == ("Alpha", 2, 2, 0)
    assert (g["latest_version"], g["latest_status"], g["latest_grade"]) == (1, "pending_evaluation", None)

    ev(client, t, v["id"], grade=88.5)
    g = client.get("/api/teacher/groups", headers=t).json()[0]
    assert (g["latest_status"], g["latest_grade"]) == ("approved", 88.5)
    other = register(client, "teacher", "other-t@x.com")  # another teacher sees none of it
    od = client.get("/api/teacher/dashboard", headers=other).json()
    assert (od["classes_count"], od["groups_count"], od["pending_evaluations"], od["group_progress"]) == (0, 0, 0, [])
    assert client.get("/api/teacher/dashboard", headers=lead).status_code == 403


def test_account_settings(client):
    h = register(client, "student", "me@x.com")
    assert client.patch("/api/auth/me", json={"full_name": "  New Name "}, headers=h).json()["full_name"] == "New Name"
    assert client.patch("/api/auth/me", json={"full_name": "x"}, headers=h).status_code == 422
    body = {"current_password": "password1", "new_password": "newpassword", "confirm_password": "newpassword"}
    assert client.post("/api/auth/change-password", json=body | {"current_password": "wrong"}, headers=h).status_code == 400
    assert client.post("/api/auth/change-password", json=body | {"confirm_password": "other"}, headers=h).status_code == 422
    assert client.post("/api/auth/change-password", json=body | {"new_password": "short", "confirm_password": "short"}, headers=h).status_code == 422
    res = client.post("/api/auth/change-password", json=body, headers=h)
    assert res.status_code == 200 and res.json()["access_token"]
    assert client.get("/api/auth/me", headers=h).status_code == 401
    new_h = {"Authorization": f"Bearer {res.json()['access_token']}"}
    assert client.get("/api/auth/me", headers=new_h).status_code == 200
    assert client.post("/api/auth/login", json={"email": "me@x.com", "password": "password1"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "me@x.com", "password": "newpassword"}).status_code == 200
