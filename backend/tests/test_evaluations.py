from tests.conftest import register
from tests.test_project_submissions import enrolled_team, submit


def setup(client):
    lead, mem, out, gid, url = enrolled_team(client)
    token = client.post("/api/auth/login", json={"email": "t@x.com", "password": "password1"}).json()["access_token"]
    teacher = {"Authorization": f"Bearer {token}"}
    v = submit(client, lead, url).json()
    return lead, mem, out, gid, url, teacher, v


def ev(client, h, vid, **kw):
    body = {"grade": 95, "feedback": "Great work", "decision": "approved"} | kw
    return client.post(f"/api/project-submissions/{vid}/evaluation", json=body, headers=h)


def test_evaluate_approve_flow(client):
    lead, mem, out, gid, url, t, v = setup(client)
    pend = client.get("/api/project-submissions?status=pending_evaluation", headers=t).json()
    assert [p["id"] for p in pend] == [v["id"]] and pend[0]["evaluation"] is None
    d = client.get(f"/api/project-submissions/{v['id']}", headers=t).json()
    assert d["group_name"] == "Alpha" and len(d["files"]) == 2
    f = d["files"][0]
    assert client.get(f"/api/project-submissions/{v['id']}/files/{f['id']}/download", headers=t).content == b"one"

    r = ev(client, t, v["id"])
    assert r.status_code == 201
    e = r.json()["evaluation"]
    assert r.json()["status"] == "approved" and e["grade"] == 95 and e["max_grade"] == 100
    assert e["evaluated_by_name"] == "Ann Lee" and e["feedback"] == "Great work"
    assert ev(client, t, v["id"]).status_code == 409  # a version is evaluated once
    # the group sees the result
    mine = client.get(url, headers=mem).json()[0]
    assert mine["status"] == "approved" and mine["evaluation"]["grade"] == 95
    assert client.get("/api/project-submissions?status=pending_evaluation", headers=t).json() == []


def test_revision_cycle_keeps_history(client):
    lead, mem, out, gid, url, t, v1 = setup(client)
    assert ev(client, t, v1["id"], grade=60.5, feedback="Add tests", decision="needs_revision").status_code == 201
    v2 = submit(client, lead, url, files=[("c.pdf", b"3")]).json()  # allowed now
    assert v2["version"] == 2 and v2["evaluation"] is None
    ev(client, t, v2["id"], grade=88)
    hist = client.get(f"/api/project-submissions?group_id={gid}", headers=t).json()
    assert [(p["version"], p["status"], p["evaluation"]["grade"]) for p in hist] == [
        (2, "approved", 88), (1, "needs_revision", 60.5)]  # both evaluations preserved
    assert submit(client, lead, url).status_code == 409


def test_permissions_and_validation(client):
    lead, mem, out, gid, url, t, v = setup(client)
    other = register(client, "teacher", "other@x.com")
    path = f"/api/project-submissions/{v['id']}"
    for h in (lead, mem, out):  # students can't evaluate or use teacher endpoints
        assert ev(client, h, v["id"]).status_code == 403
        assert client.get("/api/project-submissions", headers=h).status_code == 403
    assert ev(client, other, v["id"]).status_code == 404  # not their class
    assert client.get(path, headers=other).status_code == 404
    assert client.get("/api/project-submissions", headers=other).json() == []
    assert client.get(f"{path}/files/{v['files'][0]['id']}/download", headers=other).status_code == 404
    assert ev(client, t, 9999).status_code == 404
    for bad in ({"grade": 101}, {"grade": -1}, {"feedback": "  "}, {"decision": "pending_evaluation"}):
        assert ev(client, t, v["id"], **bad).status_code == 422
    assert client.get(path, headers=t).json()["status"] == "pending_evaluation"  # nothing changed
