from tests.conftest import register

CLASS = dict(name="Web Development", academic_year="2026-2027", year_level="3rd Year")
G = dict(name="Team Alpha", project_title="Library System")


def mk_group(client, h, name="Team Alpha"):
    return client.post("/api/groups", json=G | {"name": name}, headers=h).json()


def enroll(client, h, gid, code):
    return client.post(f"/api/groups/{gid}/enrollment", json={"class_code": code}, headers=h)


def test_enrollment_flow(client):
    t = register(client, "teacher", "t@x.com")
    lead = register(client, "student", "l@x.com")
    mem = register(client, "student", "m@x.com")
    c = client.post("/api/classes", json=CLASS, headers=t).json()
    g = mk_group(client, lead)
    r = client.post("/api/groups/join", json={"group_code": g["group_code"]}, headers=mem).json()
    client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead)

    p = client.get(f"/api/enrollments/lookup/{c['class_code'].lower()}", headers=lead).json()
    assert p["teacher_name"] == "Ann Lee" and p["name"] == "Web Development"
    assert client.get("/api/enrollments/lookup/NOPE", headers=lead).status_code == 404

    assert enroll(client, mem, g["id"], c["class_code"]).status_code == 403  # not the leader
    req = enroll(client, lead, g["id"], c["class_code"]).json()
    assert req["status"] == "pending"
    assert enroll(client, lead, g["id"], c["class_code"]).status_code == 409  # already pending
    assert client.get(f"/api/groups/{g['id']}", headers=lead).json()["pending_enrollment"] == "Web Development"

    pend = client.get(f"/api/classes/{c['id']}/enrollment-requests", headers=t).json()
    assert [x["id"] for x in pend] == [req["id"]]
    assert client.post(f"/api/enrollments/{req['id']}/approve", headers=t).json()["status"] == "approved"
    assert client.post(f"/api/enrollments/{req['id']}/approve", headers=t).status_code == 409

    d = client.get(f"/api/groups/{g['id']}", headers=mem).json()
    assert d["class_name"] == "Web Development" and d["class_id"] == c["id"]
    groups = client.get(f"/api/classes/{c['id']}/groups", headers=t).json()
    assert groups == [{"id": g["id"], "name": "Team Alpha", "project_title": "Library System",
                       "leader_name": "Ann Lee", "member_count": 2}]
    assert enroll(client, lead, g["id"], c["class_code"]).status_code == 409  # already enrolled

    # teacher removes the group: data and members stay, group can enrol again
    assert client.post(f"/api/classes/{c['id']}/groups/{g['id']}/remove", headers=t).status_code == 204
    d = client.get(f"/api/groups/{g['id']}", headers=mem).json()
    assert d["class_id"] is None and len(d["members"]) == 2
    assert enroll(client, lead, g["id"], c["class_code"]).status_code == 201


def test_one_group_per_class_end_to_end(client):
    t = register(client, "teacher", "t@x.com")
    l1 = register(client, "student", "l1@x.com")
    l2 = register(client, "student", "l2@x.com")
    mem = register(client, "student", "m@x.com")
    c = client.post("/api/classes", json=CLASS, headers=t).json()
    g1, g2 = mk_group(client, l1, "One"), mk_group(client, l2, "Two")
    for g, lead in ((g1, l1), (g2, l2)):  # mem sits in both groups
        r = client.post("/api/groups/join", json={"group_code": g["group_code"]}, headers=mem).json()
        client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead)
    r1 = enroll(client, l1, g1["id"], c["class_code"]).json()
    client.post(f"/api/enrollments/{r1['id']}/approve", headers=t)
    # mem is now tied to class via g1, so g2 cannot enrol in the same class
    assert enroll(client, l2, g2["id"], c["class_code"]).status_code == 409


def test_enrollment_race_blocked_at_approval(client):
    t = register(client, "teacher", "t@x.com")
    l1 = register(client, "student", "l1@x.com")
    l2 = register(client, "student", "l2@x.com")
    mem = register(client, "student", "m@x.com")
    c = client.post("/api/classes", json=CLASS, headers=t).json()
    g1, g2 = mk_group(client, l1, "One"), mk_group(client, l2, "Two")
    for g, lead in ((g1, l1), (g2, l2)):
        r = client.post("/api/groups/join", json={"group_code": g["group_code"]}, headers=mem).json()
        client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead)
    r1 = enroll(client, l1, g1["id"], c["class_code"]).json()
    r2 = enroll(client, l2, g2["id"], c["class_code"]).json()  # both pending at once
    assert client.post(f"/api/enrollments/{r1['id']}/approve", headers=t).status_code == 200
    assert client.post(f"/api/enrollments/{r2['id']}/approve", headers=t).status_code == 409
    d = client.get(f"/api/groups/{g2['id']}", headers=l2).json()
    assert d["class_id"] is None  # rolled back cleanly


def test_permissions(client):
    t1 = register(client, "teacher", "t1@x.com")
    t2 = register(client, "teacher", "t2@x.com")
    lead = register(client, "student", "l@x.com")
    c = client.post("/api/classes", json=CLASS, headers=t1).json()
    g = mk_group(client, lead)
    req = enroll(client, lead, g["id"], c["class_code"]).json()

    assert client.get(f"/api/classes/{c['id']}/enrollment-requests", headers=t2).status_code == 404
    assert client.post(f"/api/enrollments/{req['id']}/approve", headers=t2).status_code == 404
    assert client.post(f"/api/enrollments/{req['id']}/approve", headers=lead).status_code == 403  # no self-approval
    assert client.post("/api/enrollments/9999/approve", headers=t1).status_code == 404
    assert client.post(f"/api/enrollments/{req['id']}/reject", headers=t1).json()["status"] == "rejected"
    assert client.get(f"/api/groups/{g['id']}", headers=lead).json()["pending_enrollment"] is None
    assert enroll(client, lead, g["id"], c["class_code"]).status_code == 201  # can retry after rejection

    client.post(f"/api/classes/{c['id']}/archive", headers=t1)
    assert client.get(f"/api/enrollments/lookup/{c['class_code']}", headers=lead).status_code == 404
