from collections import defaultdict

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.class_model import Class
from app.models.evaluation import Evaluation
from app.models.group import Group
from app.models.project_submission import ProjectSubmission, ProjectSubmissionFile
from app.models.task import ActivityLog, StoredFile
from app.models.user import User
from app.routers.groups import conflict, leader_membership, my_membership
from app.routers.submissions import send, store
from app.schemas.project_submission import EvaluationOut, ProjectSubmissionOut
from app.schemas.task import AttachmentOut
from app.services.notifications import notify
from app.utils import storage

router = APIRouter(prefix="/api/groups/{group_id}/project-submissions", tags=["project-submissions"])
student = require_role("student")
MAX_FILES = 10


def out_many(db: Session, items: list[ProjectSubmission]) -> list[ProjectSubmissionOut]:
    if not items:
        return []
    sub_ids = [p.id for p in items]
    files_by_sub: dict[int, list[AttachmentOut]] = defaultdict(list)
    for sid, link_id, name, size in db.execute(
        select(ProjectSubmissionFile.submission_id, ProjectSubmissionFile.id, StoredFile.original_name, StoredFile.size)
        .join(StoredFile, StoredFile.id == ProjectSubmissionFile.file_id)
        .where(ProjectSubmissionFile.submission_id.in_(sub_ids))
        .order_by(ProjectSubmissionFile.id)
    ):
        files_by_sub[sid].append(AttachmentOut(id=link_id, file_name=name, file_size=size))
    evals = {
        ev.submission_id: ev
        for ev in db.scalars(select(Evaluation).where(Evaluation.submission_id.in_(sub_ids)))
    }
    group_ids = {p.group_id for p in items}
    class_ids = {p.class_id for p in items}
    user_ids = {p.submitted_by for p in items} | {ev.evaluated_by for ev in evals.values()}
    groups = {g.id: g.name for g in db.scalars(select(Group).where(Group.id.in_(group_ids)))}
    classes = {c.id: c.name for c in db.scalars(select(Class).where(Class.id.in_(class_ids)))}
    users = {u.id: u.full_name for u in db.scalars(select(User).where(User.id.in_(user_ids)))}
    result = []
    for p in items:
        ev = evals.get(p.id)
        evaluation = EvaluationOut(
            grade=float(ev.grade), feedback=ev.feedback, status=ev.status,
            evaluated_by_name=users[ev.evaluated_by], evaluated_at=ev.evaluated_at,
        ) if ev else None
        result.append(ProjectSubmissionOut(
            id=p.id, group_id=p.group_id, class_id=p.class_id, evaluation=evaluation,
            version=p.version, project_title=p.project_title, project_description=p.project_description,
            notes=p.notes, status=p.status, group_name=groups[p.group_id],
            class_name=classes[p.class_id], submitted_by_name=users[p.submitted_by],
            submitted_at=p.submitted_at, files=files_by_sub[p.id],
        ))
    return result


def out(db: Session, p: ProjectSubmission) -> ProjectSubmissionOut:
    return out_many(db, [p])[0]


@router.post("", response_model=ProjectSubmissionOut, status_code=status.HTTP_201_CREATED)
async def submit_project(group_id: int, project_title: str = Form(..., min_length=2, max_length=200),
                         project_description: str | None = Form(None), notes: str | None = Form(None),
                         files: list[UploadFile] = File(...), db: Session = Depends(get_db),
                         user: User = Depends(student)):
    leader_membership(db, group_id, user)
    g = db.get(Group, group_id)
    if not g.class_id:
        raise conflict("Enroll the group in a class before submitting the final project")
    if not 1 <= len(files) <= MAX_FILES:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, f"Upload between 1 and {MAX_FILES} files")
    # Versions remain unique across the group; revision eligibility belongs to the current class.
    latest = db.scalar(select(ProjectSubmission).where(ProjectSubmission.group_id == group_id)
                       .order_by(ProjectSubmission.version.desc()))
    class_latest = db.scalar(select(ProjectSubmission).where(ProjectSubmission.group_id == group_id,
                                                            ProjectSubmission.class_id == g.class_id)
                             .order_by(ProjectSubmission.version.desc()))
    if class_latest and class_latest.status != "needs_revision":
        raise conflict("The latest version is " + class_latest.status.replace("_", " ")
                       + "; a new version can only be submitted after the teacher requests a revision")
    stored: list[StoredFile] = []
    try:
        for f in files:
            stored.append(await store(db, f, user))
        p = ProjectSubmission(
            group_id=group_id, class_id=g.class_id, version=(latest.version if latest else 0) + 1,
            project_title=project_title.strip(), project_description=(project_description or "").strip() or None,
            notes=(notes or "").strip()[:4000] or None, submitted_by=user.id)
        db.add(p)
        db.flush()
        db.add_all(ProjectSubmissionFile(submission_id=p.id, file_id=f.id) for f in stored)
        db.add(ActivityLog(group_id=group_id, actor_id=user.id, action="project_submitted", detail=f"version {p.version}"))
        notify(db, [db.get(Class, g.class_id).teacher_id], "project_submitted",
               f"{g.name} submitted {p.project_title} (version {p.version})", f"/teacher/submissions/{p.id}")
        db.commit()
    except IntegrityError:  # two leaders-clicks raced for the same version number
        db.rollback()
        for f in stored:
            storage.delete(f.storage_key)
        raise conflict("A version was just submitted; reload and try again")
    except BaseException:
        db.rollback()
        for f in stored:
            storage.delete(f.storage_key)
        raise
    return out(db, p)


@router.get("", response_model=list[ProjectSubmissionOut])
def list_versions(group_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    my_membership(db, group_id, user)  # every member can follow the project's progress
    q = select(ProjectSubmission).where(ProjectSubmission.group_id == group_id).order_by(ProjectSubmission.version.desc())
    return out_many(db, list(db.scalars(q)))


@router.get("/{submission_id}/files/{link_id}/download")
def download(group_id: int, submission_id: int, link_id: int, db: Session = Depends(get_db),
             user: User = Depends(student)):
    my_membership(db, group_id, user)
    link = db.get(ProjectSubmissionFile, link_id)
    p = db.get(ProjectSubmission, submission_id)
    if not link or not p or p.group_id != group_id or link.submission_id != p.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return send(db.get(StoredFile, link.file_id))
