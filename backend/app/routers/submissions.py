from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.task import StoredFile, Task, TaskAttachment, TaskSubmission
from app.models.user import User
from app.routers.groups import conflict, leader_membership, my_membership
from app.routers.tasks import get_task, log
from app.schemas.task import AttachmentOut, ReviewIn, SubmissionOut, TaskOut
from app.routers.tasks import to_out
from app.services.notifications import group_leader_id, notify
from app.utils import storage

router = APIRouter(prefix="/api/groups/{group_id}/tasks/{task_id}", tags=["submissions"])
student = require_role("student")


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def task_for(db: Session, group_id: int, task_id: int, user: User) -> tuple[Task, bool]:
    """The task plus 'is leader'. Only the leader and the assignee may touch a task's files."""
    m = my_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    if m.role != "leader" and t.assignee_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return t, m.role == "leader"




async def store(db: Session, upload: UploadFile, user: User) -> StoredFile:
    key, name, size = await storage.save_upload(upload)
    f = StoredFile(storage_key=key, original_name=name, size=size, uploaded_by=user.id)
    db.add(f)
    db.flush()
    return f


def send(f: StoredFile) -> FileResponse:
    return FileResponse(storage.path_of(f.storage_key), filename=f.original_name,
                        media_type="application/octet-stream",  # never let the browser render uploads
                        headers={"X-Content-Type-Options": "nosniff"})


def subs_out(db: Session, subs: list[TaskSubmission]) -> list[SubmissionOut]:
    if not subs:
        return []
    files = {f.id: f for f in db.scalars(select(StoredFile).where(StoredFile.id.in_({s.file_id for s in subs})))}
    user_ids = {s.submitted_by for s in subs} | {s.reviewed_by for s in subs if s.reviewed_by}
    users = {u.id: u.full_name for u in db.scalars(select(User).where(User.id.in_(user_ids)))}
    return [
        SubmissionOut(
            id=s.id, revision_number=s.revision_number,
            file_name=files[s.file_id].original_name, file_size=files[s.file_id].size,
            notes=s.notes, submitted_by_name=users[s.submitted_by],
            submitted_at=s.submitted_at, decision=s.decision, feedback=s.feedback,
            reviewed_by_name=users[s.reviewed_by] if s.reviewed_by else None, reviewed_at=s.reviewed_at,
        )
        for s in subs
    ]


def sub_out(db: Session, s: TaskSubmission) -> SubmissionOut:
    return subs_out(db, [s])[0]


# ---- reference files attached by the leader ----

@router.post("/attachments", response_model=AttachmentOut, status_code=status.HTTP_201_CREATED)
async def add_attachment(group_id: int, task_id: int, file: UploadFile = File(...),
                         db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    f = None
    try:
        f = await store(db, file, user)
        a = TaskAttachment(task_id=t.id, file_id=f.id)
        db.add(a)
        log(db, t, user, "attachment_added", t.assignee_id, f.original_name)
        db.commit()
    except BaseException:
        db.rollback()
        if f:
            storage.delete(f.storage_key)
        raise
    return AttachmentOut(id=a.id, file_name=f.original_name, file_size=f.size)


@router.get("/attachments", response_model=list[AttachmentOut])
def list_attachments(group_id: int, task_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    t, _ = task_for(db, group_id, task_id, user)
    rows = db.execute(select(TaskAttachment, StoredFile).join(StoredFile, StoredFile.id == TaskAttachment.file_id)
                      .where(TaskAttachment.task_id == t.id).order_by(TaskAttachment.id))
    return [AttachmentOut(id=a.id, file_name=f.original_name, file_size=f.size) for a, f in rows]


@router.get("/attachments/{attachment_id}/download")
def download_attachment(group_id: int, task_id: int, attachment_id: int, db: Session = Depends(get_db),
                        user: User = Depends(student)):
    t, _ = task_for(db, group_id, task_id, user)
    a = db.get(TaskAttachment, attachment_id)
    if not a or a.task_id != t.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return send(db.get(StoredFile, a.file_id))


# ---- member submissions (one row per revision, never overwritten) ----

@router.post("/submissions", response_model=SubmissionOut, status_code=status.HTTP_201_CREATED)
async def submit_work(group_id: int, task_id: int, file: UploadFile = File(...), notes: str | None = Form(None),
                      db: Session = Depends(get_db), user: User = Depends(student)):
    t, _ = task_for(db, group_id, task_id, user)
    if t.assignee_id != user.id:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the assigned member can submit work")
    if t.status not in ("pending", "revision_required"):
        raise conflict(f"This task cannot accept a submission while it is {t.status.replace('_', ' ')}")
    notes = (notes or "").strip()[:4000] or None
    f = None
    try:
        f = await store(db, file, user)
        rev = (db.scalar(select(func.max(TaskSubmission.revision_number)).where(TaskSubmission.task_id == t.id)) or 0) + 1
        s = TaskSubmission(task_id=t.id, revision_number=rev, file_id=f.id, notes=notes, submitted_by=user.id)
        db.add(s)
        t.status = "submitted"
        log(db, t, user, "work_submitted", user.id, f"revision {rev}")
        notify(db, [group_leader_id(db, group_id)], "work_submitted", f"{user.full_name} submitted work for: {t.title}", f"/student/groups/{group_id}")
        db.commit()
    except IntegrityError:  # two submissions raced for the same revision number
        db.rollback()
        storage.delete(f.storage_key)
        raise conflict("A submission was just made for this task; reload and try again")
    except BaseException:
        db.rollback()
        if f:
            storage.delete(f.storage_key)
        raise
    return sub_out(db, s)


@router.get("/submissions", response_model=list[SubmissionOut])
def list_submissions(group_id: int, task_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    t, _ = task_for(db, group_id, task_id, user)
    q = select(TaskSubmission).where(TaskSubmission.task_id == t.id).order_by(TaskSubmission.revision_number)
    return subs_out(db, list(db.scalars(q)))


@router.get("/submissions/{submission_id}/download")
def download_submission(group_id: int, task_id: int, submission_id: int, db: Session = Depends(get_db),
                        user: User = Depends(student)):
    t, _ = task_for(db, group_id, task_id, user)
    s = db.get(TaskSubmission, submission_id)
    if not s or s.task_id != t.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return send(db.get(StoredFile, s.file_id))


# ---- leader review ----

@router.post("/review", response_model=TaskOut)
def review(group_id: int, task_id: int, data: ReviewIn, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    if data.action == "start":
        if t.status != "submitted":
            raise conflict("Only a submitted task can be moved to review")
        t.status = "under_review"
        log(db, t, user, "review_started", t.assignee_id)
    else:
        if t.status not in ("submitted", "under_review"):
            raise conflict("There is no submission waiting for a decision")
        if data.action == "request_revision" and not data.feedback:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Feedback is required when requesting a revision")
        latest = db.scalar(select(TaskSubmission).where(TaskSubmission.task_id == t.id)
                           .order_by(TaskSubmission.revision_number.desc()))
        if not latest:
            raise conflict("There is no submission waiting for a decision")
        latest.decision = "approved" if data.action == "approve" else "revision_required"
        latest.feedback, latest.reviewed_by, latest.reviewed_at = data.feedback, user.id, now()
        t.status = latest.decision
        approved = data.action == "approve"
        log(db, t, user, "task_approved" if approved else "revision_requested",
            t.assignee_id, f"revision {latest.revision_number}")
        notify(db, [t.assignee_id], "work_approved" if approved else "revision_requested",
               f"{'Approved' if approved else 'Revision requested'}: {t.title}", f"/student/groups/{group_id}")
    db.commit()
    return to_out(db, t)


@router.post("/finalize", response_model=TaskOut)
def finalize(group_id: int, task_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    if t.status != "approved":
        raise conflict("Only approved work can be finalized")
    t.status = "finalized"
    log(db, t, user, "task_finalized", t.assignee_id)
    db.commit()
    return to_out(db, t)
