from tests.conftest import register
from tests.test_project_submissions import enrolled_team


def test_class_and_group_assignments(client):
    lead, mem, outsider, gid, _ = enrolled_team(client)
    t_tok = client.post("/api/auth/login", json={"email": "t@x.com", "password": "password1"}).json()["access_token"]
    teacher = {"Authorization": f"Bearer {t_tok}"}
    cid = client.get("/api/classes", headers=teacher).json()[0]["id"]

    # Teacher posts class-wide assignment
    r1 = client.post("/api/assignments", headers=teacher, json={
        "type": "class",
        "class_id": cid,
        "title": "Midterm Prototype",
        "instructions": "Submit your working prototype and ERD.",
        "due_date": "2026-12-20T17:00:00",
    })
    assert r1.status_code == 201 and r1.json()["type"] == "class" and r1.json()["group_id"] is None

    # Teacher posts group-specific assignment
    r2 = client.post("/api/assignments", headers=teacher, json={
        "type": "group",
        "group_id": gid,
        "title": "Extra Security Review",
        "instructions": "Add rate limiting tests for your login endpoint.",
    })
    assert r2.status_code == 201 and r2.json()["type"] == "group" and r2.json()["group_id"] == gid

    # Students in the enrolled group see both; outsider sees none
    assert len(client.get("/api/assignments", headers=lead).json()) == 2
    assert len(client.get(f"/api/assignments?group_id={gid}", headers=mem).json()) == 2
    assert client.get("/api/assignments", headers=outsider).json() == []
    assert client.get(f"/api/assignments?group_id={gid}", headers=outsider).status_code == 404

    # Students cannot create or delete assignments
    assert client.post("/api/assignments", headers=lead, json={
        "type": "class", "class_id": cid, "title": "Nope", "instructions": "Not allowed",
    }).status_code == 403
    assert client.delete(f"/api/assignments/{r2.json()['id']}", headers=lead).status_code == 403

    # Another teacher cannot delete or target this class
    other_t = register(client, "teacher", "other-t@x.com")
    assert client.delete(f"/api/assignments/{r2.json()['id']}", headers=other_t).status_code == 404

    # Owning teacher can delete
    assert client.delete(f"/api/assignments/{r2.json()['id']}", headers=teacher).status_code == 204
    assert len(client.get("/api/assignments", headers=teacher).json()) == 1
