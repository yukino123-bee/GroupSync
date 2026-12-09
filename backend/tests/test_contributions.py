from tests.conftest import register
from tests.test_submissions import up
from tests.test_tasks import team


def test_former_member_history_survives_departure_and_reassignment(client):
    lead, mem, out, gid, ids = team(client)
    base = f"/api/groups/{gid}/tasks"
    body = {"title": "Historical work", "assignee_id": ids["member"]}
    task = client.post(base, json=body, headers=lead).json()
    up(client, mem, f"{base}/{task['id']}")
    client.put(f"{base}/{task['id']}", json=body | {"assignee_id": ids["leader"]}, headers=lead)
    assert client.post(f"/api/groups/{gid}/leave", headers=mem).status_code == 204
    response = client.get(f"/api/groups/{gid}/contributions", headers=lead)
    assert response.status_code == 200
    records = {r["user_id"]: r for r in response.json()}
    former = records[ids["member"]]
    assert former["role"] == "former_member"
    assert former["summary"]["tasks_assigned"] == 1
    assert former["summary"]["submissions"] == 1
    assert former["tasks"][0]["reassigned_away"] is True
    assert former["timeline"]
    assert client.get(f"/api/groups/{gid}/contributions", headers=mem).status_code == 404
    # Rejoining must merge history into the current membership, without duplicates.
    group = client.get(f"/api/groups/{gid}", headers=lead).json()
    request = client.post("/api/groups/join", json={"group_code": group["group_code"]}, headers=mem).json()
    assert client.post(f"/api/groups/{gid}/requests/{request['id']}/approve", headers=lead).status_code == 200
    mine = client.get(f"/api/groups/{gid}/contributions", headers=mem).json()
    assert len(mine) == 1 and mine[0]["role"] == "member"
    assert mine[0]["summary"]["submissions"] == 1


def test_contribution_records_and_visibility(client):
    lead, mem, out, gid, ids = team(client)
    base = f"/api/groups/{gid}/tasks"
    t = client.post(base, json={"title": "Design DB", "assignee_id": ids["member"]}, headers=lead).json()
    url = f"{base}/{t['id']}"
    up(client, mem, url)
    client.post(url + "/review", json={"action": "request_revision", "feedback": "Add ERD"}, headers=lead)
    up(client, mem, url, notes="v2")
    client.post(url + "/review", json={"action": "approve"}, headers=lead)
    client.post(url + "/finalize", headers=lead)

    recs = {r["role"]: r for r in client.get(f"/api/groups/{gid}/contributions", headers=lead).json()}
    m = recs["member"]
    assert m["summary"] == {"tasks_assigned": 1, "submissions": 2, "revisions_requested": 1,
                            "approved": 1, "finalized": 1, "tasks_created": 0}
    task = m["tasks"][0]
    assert task["created_by_name"] == "Ann Lee" and task["approved_at"] and task["finalized_at"]
    assert [(r["revision_number"], r["decision"], r["feedback"]) for r in task["revisions"]] == [
        (1, "revision_required", "Add ERD"), (2, "approved", None)]
    assert m["timeline"][0]["action"] == "task_finalized" and m["timeline"][-1]["action"] == "task_created"
    assert recs["leader"]["summary"]["tasks_created"] == 1 and recs["leader"]["tasks"] == []

    # a member sees only their own record; outsiders see nothing
    mine = client.get(f"/api/groups/{gid}/contributions", headers=mem).json()
    assert [r["role"] for r in mine] == ["member"]
    assert client.get(f"/api/groups/{gid}/contributions", headers=out).status_code == 404

    # history survives deleting the task and reassigning
    client.delete(url, headers=lead)
    again = client.get(f"/api/groups/{gid}/contributions", headers=lead).json()
    task = next(r for r in again if r["role"] == "member")["tasks"][0]
    assert task["deleted"] is True and len(task["revisions"]) == 2


def test_reassigned_task_stays_in_both_records(client):
    lead, mem, out, gid, ids = team(client)
    base = f"/api/groups/{gid}/tasks"
    body = {"title": "Docs", "assignee_id": ids["member"]}
    t = client.post(base, json=body, headers=lead).json()
    client.put(f"{base}/{t['id']}", json=body | {"assignee_id": ids["leader"]}, headers=lead)
    recs = {r["role"]: r for r in client.get(f"/api/groups/{gid}/contributions", headers=lead).json()}
    assert recs["member"]["tasks"][0]["reassigned_away"] is True
    assert recs["leader"]["tasks"][0]["reassigned_away"] is False


def test_teacher_access_limited_to_own_enrolled_groups(client):
    t1 = register(client, "teacher", "t1@x.com")
    t2 = register(client, "teacher", "t2@x.com")
    lead, mem, out, gid, ids = team(client)
    c = client.post("/api/classes", json={"name": "Web", "academic_year": "2026-2027", "year_level": "3"},
                    headers=t1).json()
    url = f"/api/classes/{c['id']}/groups/{gid}/contributions"
    assert client.get(url, headers=t1).status_code == 404  # group not enrolled yet
    req = client.post(f"/api/groups/{gid}/enrollment", json={"class_code": c["class_code"]}, headers=lead).json()
    client.post(f"/api/enrollments/{req['id']}/approve", headers=t1)
    assert len(client.get(url, headers=t1).json()) == 2
    assert client.get(url, headers=t2).status_code == 404  # another teacher's class
    assert client.get(url, headers=lead).status_code == 403  # students use the group endpoint
