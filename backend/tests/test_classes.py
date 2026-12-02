from tests.conftest import register

BODY = dict(name="Web Development", academic_year="2026-2027", year_level="3rd Year", section="A")


def test_teacher_class_lifecycle(client):
    t = register(client, "teacher", "t@x.com")
    r = client.post("/api/classes", json=BODY | {"description": "  "}, headers=t)
    assert r.status_code == 201
    c = r.json()
    assert len(c["class_code"]) == 8 and c["description"] is None and c["teacher_name"] == "Ann Lee"
    other = client.post("/api/classes", json=BODY, headers=t).json()
    assert other["class_code"] != c["class_code"]

    r = client.put(f"/api/classes/{c['id']}", json=BODY | {"name": "Databases"}, headers=t)
    assert r.json()["name"] == "Databases" and r.json()["class_code"] == c["class_code"]

    assert client.post(f"/api/classes/{c['id']}/archive", headers=t).json()["archived_at"]
    assert [x["id"] for x in client.get("/api/classes", headers=t).json()] == [other["id"]]
    assert len(client.get("/api/classes?include_archived=true", headers=t).json()) == 2


def test_permissions_and_validation(client):
    t1 = register(client, "teacher", "t1@x.com")
    t2 = register(client, "teacher", "t2@x.com")
    s = register(client, "student", "s@x.com")
    cid = client.post("/api/classes", json=BODY, headers=t1).json()["id"]

    assert client.post("/api/classes", json=BODY, headers=s).status_code == 403
    assert client.get("/api/classes", headers=s).status_code == 403
    assert client.get("/api/classes").status_code == 401
    for call in (client.get, client.post):
        url = f"/api/classes/{cid}" + ("/archive" if call == client.post else "")
        assert call(url, headers=t2).status_code == 404
    assert client.put(f"/api/classes/{cid}", json=BODY, headers=t2).status_code == 404
    assert client.get("/api/classes", headers=t2).json() == []
    assert client.post("/api/classes", json=BODY | {"name": ""}, headers=t1).status_code == 422
