import pytest
from sqlalchemy.exc import IntegrityError

from app.core.database import SessionLocal
from app.models.class_model import Class
from app.models.group import Group, GroupMember
from tests.conftest import register

G = dict(name="Team Alpha", project_title="Library System", subject="Web Dev")


def setup(client):
    lead = register(client, "student", "lead@x.com")
    mem = register(client, "student", "mem@x.com")
    g = client.post("/api/groups", json=G, headers=lead).json()
    return lead, mem, g


def join(client, headers, code):
    return client.post("/api/groups/join", json={"group_code": code}, headers=headers)


def test_create_lookup_join_approve(client):
    lead, mem, g = setup(client)
    assert g["my_role"] == "leader" and len(g["group_code"]) == 8 and g["member_count"] == 1

    p = client.get(f"/api/groups/lookup/{g['group_code'].lower()}", headers=mem).json()
    assert p["leader_name"] == "Ann Lee" and "group_code" not in p
    assert client.get(f"/api/groups/{g['id']}", headers=mem).status_code == 404  # not a member yet

    r = join(client, mem, g["group_code"]).json()
    assert r["status"] == "pending"
    assert join(client, mem, g["group_code"]).status_code == 409
    pending = client.get(f"/api/groups/{g['id']}/requests", headers=lead).json()
    assert [x["id"] for x in pending] == [r["id"]]

    assert client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead).json()["status"] == "approved"
    assert client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead).status_code == 409
    d = client.get(f"/api/groups/{g['id']}", headers=mem).json()
    assert d["my_role"] == "member" and len(d["members"]) == 2
    assert len(client.get("/api/groups", headers=mem).json()) == 1
    assert join(client, mem, g["group_code"]).status_code == 409  # already a member


def test_reject_then_rerequest_and_leave(client):
    lead, mem, g = setup(client)
    r = join(client, mem, g["group_code"]).json()
    client.post(f"/api/groups/{g['id']}/requests/{r['id']}/reject", headers=lead)
    assert client.get("/api/groups", headers=mem).json() == []
    r2 = join(client, mem, g["group_code"])
    assert r2.status_code == 201 and r2.json()["status"] == "pending"
    client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead)
    assert client.post(f"/api/groups/{g['id']}/leave", headers=mem).status_code == 204
    assert client.post(f"/api/groups/{g['id']}/leave", headers=lead).status_code == 400
    assert join(client, mem, g["group_code"]).status_code == 201  # can ask again after leaving


def test_leader_only_actions(client):
    lead, mem, g = setup(client)
    other = register(client, "student", "o@x.com")
    r = join(client, mem, g["group_code"]).json()
    gid = g["id"]
    for h in (mem, other):  # member and outsider
        assert client.put(f"/api/groups/{gid}", json=G, headers=h).status_code in (403, 404)
        assert client.get(f"/api/groups/{gid}/requests", headers=h).status_code in (403, 404)
        assert client.post(f"/api/groups/{gid}/requests/{r['id']}/approve", headers=h).status_code in (403, 404)
    client.post(f"/api/groups/{gid}/requests/{r['id']}/approve", headers=lead)
    assert client.delete(f"/api/groups/{gid}/members/{r['user_id']}", headers=mem).status_code == 403
    assert client.put(f"/api/groups/{gid}", json=G | {"name": "Beta"}, headers=lead).json()["name"] == "Beta"
    assert client.delete(f"/api/groups/{gid}/members/{r['user_id']}", headers=lead).status_code == 204
    assert client.get(f"/api/groups/{gid}", headers=mem).status_code == 404
    leader_id = client.get(f"/api/groups/{gid}", headers=lead).json()["members"][0]["user_id"]
    assert client.delete(f"/api/groups/{gid}/members/{leader_id}", headers=lead).status_code == 400


def test_roles_and_validation(client):
    t = register(client, "teacher", "t@x.com")
    assert client.post("/api/groups", json=G, headers=t).status_code == 403
    assert client.get("/api/groups").status_code == 401
    s = register(client, "student", "s@x.com")
    assert client.post("/api/groups", json=G | {"name": ""}, headers=s).status_code == 422
    assert join(client, s, "NOPE").status_code == 404


def test_one_group_per_class(client):
    lead, mem, g = setup(client)
    lead2 = register(client, "student", "lead2@x.com")
    g2 = client.post("/api/groups", json=G, headers=lead2).json()
    with SessionLocal() as db:  # simulate Phase 5 enrolment of both groups into one class
        teacher = register(client, "teacher", "t@x.com")  # noqa: F841
        c = Class(class_code="CLASS123", teacher_id=1, name="X", academic_year="2026", year_level="1")
        db.add(c); db.flush()
        for gid in (g["id"], g2["id"]):
            db.get(Group, gid).class_id = c.id
            for m in db.query(GroupMember).filter_by(group_id=gid):
                m.class_id = c.id
        db.commit()
        class_id = c.id

    r = join(client, mem, g["group_code"]).json()
    client.post(f"/api/groups/{g['id']}/requests/{r['id']}/approve", headers=lead)
    # mem is now in a group of this class: joining the other group of the same class is refused
    assert join(client, mem, g2["group_code"]).status_code == 409
    # and the database itself refuses a second membership in the class
    with SessionLocal() as db:
        db.add(GroupMember(group_id=g2["id"], user_id=2, class_id=class_id, role="member"))
        with pytest.raises(IntegrityError):
            db.commit()
