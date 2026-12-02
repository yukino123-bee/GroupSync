import os

from tests.test_tasks import team


def setup(client):
    lead, mem, out, gid, ids = team(client)
    base = f"/api/groups/{gid}/tasks"
    t = client.post(base, json={"title": "Design DB", "assignee_id": ids["member"]}, headers=lead).json()
    return lead, mem, out, f"{base}/{t['id']}", t


def up(client, h, url, name="report.pdf", data=b"%PDF-1 hello", notes="done"):
    return client.post(url + "/submissions", files={"file": (name, data)}, data={"notes": notes}, headers=h)


def status_of(client, h, url):
    return client.get(url.rsplit("/", 1)[0] + f"/{url.rsplit('/', 1)[1]}", headers=h).json()["status"]


def test_full_workflow_with_revisions(client):
    lead, mem, out, url, t = setup(client)
    r = up(client, mem, url)
    assert r.status_code == 201 and r.json()["revision_number"] == 1
    assert status_of(client, mem, url) == "submitted"
    assert up(client, mem, url).status_code == 409  # can't resubmit while waiting for review

    assert client.post(url + "/review", json={"action": "start"}, headers=lead).json()["status"] == "under_review"
    # revision needs written feedback
    assert client.post(url + "/review", json={"action": "request_revision"}, headers=lead).status_code == 422
    r = client.post(url + "/review", json={"action": "request_revision", "feedback": "Add ERD"}, headers=lead)
    assert r.json()["status"] == "revision_required"

    r2 = up(client, mem, url, data=b"%PDF-2 better", notes="fixed")
    assert r2.json()["revision_number"] == 2
    subs = client.get(url + "/submissions", headers=mem).json()
    assert [(s["revision_number"], s["decision"], s["feedback"]) for s in subs] == [
        (1, "revision_required", "Add ERD"), (2, None, None)]  # revision 1 preserved with its feedback
    assert client.get(f"{url}/submissions/{subs[0]['id']}/download", headers=mem).content == b"%PDF-1 hello"

    assert client.post(url + "/finalize", headers=lead).status_code == 409  # not approved yet
    assert client.post(url + "/review", json={"action": "approve"}, headers=lead).json()["status"] == "approved"
    assert up(client, mem, url).status_code == 409
    assert client.post(url + "/finalize", headers=lead).json()["status"] == "finalized"
    assert client.post(url + "/review", json={"action": "approve"}, headers=lead).status_code == 409


def test_permissions(client):
    lead, mem, out, url, t = setup(client)
    other = f"{url.rsplit('/', 1)[0]}/{t['id'] + 999}"
    assert up(client, out, url).status_code == 404  # outsider
    assert up(client, lead, url).status_code == 403  # leader is not the assignee
    assert up(client, mem, other).status_code == 404
    up(client, mem, url)
    for action in ("start", "approve"):  # members can't review their own work
        assert client.post(url + "/review", json={"action": action}, headers=mem).status_code == 403
    assert client.post(url + "/finalize", headers=mem).status_code == 403
    assert client.get(url + "/submissions", headers=out).status_code == 404
    sid = client.get(url + "/submissions", headers=lead).json()[0]["id"]
    assert client.get(f"{url}/submissions/{sid}/download", headers=out).status_code == 404
    assert client.get(f"{url}/submissions/{sid}/download", headers=lead).status_code == 200


def test_upload_validation_and_attachments(client):
    lead, mem, out, url, t = setup(client)
    assert up(client, mem, url, name="evil.exe").status_code == 422
    assert up(client, mem, url, name="../../etc/passwd.txt", data=b"x").status_code == 201  # path stripped
    assert up(client, mem, url, name="empty.txt", data=b"").status_code in (409, 422)
    assert os.listdir("./test_uploads")  # stored under random keys
    assert all("passwd" not in n for n in os.listdir("./test_uploads"))

    lead, mem, out, url, t = setup_fresh(client)
    assert up(client, mem, url, data=b"x" * (1024 * 1024 + 1)).status_code == 413
    assert os.listdir("./test_uploads") == []  # failed upload leaves nothing behind
    assert client.get(url + "/submissions", headers=mem).json() == []

    r = client.post(url + "/attachments", files={"file": ("brief.docx", b"brief")}, headers=lead)
    assert r.status_code == 201
    assert client.post(url + "/attachments", files={"file": ("brief.docx", b"brief")}, headers=mem).status_code == 403
    aid = r.json()["id"]
    assert client.get(url + "/attachments", headers=mem).json()[0]["file_name"] == "brief.docx"
    d = client.get(f"{url}/attachments/{aid}/download", headers=mem)
    assert d.content == b"brief" and "attachment" in d.headers["content-disposition"]
    assert client.get(f"{url}/attachments/{aid}/download", headers=out).status_code == 404


def setup_fresh(client):
    from app.core.database import Base, engine
    import shutil
    Base.metadata.drop_all(engine); Base.metadata.create_all(engine)
    shutil.rmtree("./test_uploads", ignore_errors=True)
    return setup(client)
