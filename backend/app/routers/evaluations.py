
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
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
from app.routers.classes import own_class
from app.routers.groups import conflict
from app.routers.project_submissions import out, out_many
from app.routers.submissions import send
from app.schemas.project_submission import EvaluationIn, ProjectSubmissionOut
from app.services.notifications import group_leader_id, group_member_ids, notify

router = APIRouter(prefix="/api/project-submissions", tags=["evaluations"])
teacher_only = require_role("teacher")


def owned(db: Session, submission_id: int, teacher: User) -> ProjectSubmission:
    p = db.get(ProjectSubmission, submission_id)
    if not p:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Submission not found")
    own_class(db, p.class_id, teacher)  # 404 for another teacher's class
    return p


@router.get("", response_model=list[ProjectSubmissionOut])
def list_submissions(status_filter: str | None = Query(None, alias="status"), group_id: int | None = None,
                     class_id: int | None = None, db: Session = Depends(get_db),
                     teacher: User = Depends(teacher_only)):
    mine = select(Class.id).where(Class.teacher_id == teacher.id)
    q = select(ProjectSubmission).where(ProjectSubmission.class_id.in_(mine))
    if status_filter:
        q = q.where(ProjectSubmission.status == status_filter)
    if group_id:
        q = q.where(ProjectSubmission.group_id == group_id)
    if class_id:
        q = q.where(ProjectSubmission.class_id == class_id)
    return out_many(db, list(db.scalars(q.order_by(ProjectSubmission.submitted_at.desc(), ProjectSubmission.id.desc()))))


@router.get("/{submission_id}", response_model=ProjectSubmissionOut)
def read_submission(submission_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    return out(db, owned(db, submission_id, teacher))


@router.get("/{submission_id}/files/{link_id}/download")
def download(submission_id: int, link_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    p = owned(db, submission_id, teacher)
    link = db.get(ProjectSubmissionFile, link_id)
    if not link or link.submission_id != p.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "File not found")
    return send(db.get(StoredFile, link.file_id))


@router.post("/{submission_id}/evaluation", response_model=ProjectSubmissionOut, status_code=status.HTTP_201_CREATED)
def evaluate(submission_id: int, data: EvaluationIn, db: Session = Depends(get_db),
             teacher: User = Depends(teacher_only)):
    p = owned(db, submission_id, teacher)
    if p.status != "pending_evaluation":
        raise conflict("This version was already evaluated")
    db.add(Evaluation(submission_id=p.id, grade=data.grade, feedback=data.feedback, status=data.decision,
                      evaluated_by=teacher.id))
    p.status = data.decision
    db.add(ActivityLog(group_id=p.group_id, actor_id=teacher.id, action="project_evaluated",
                       detail=f"version {p.version}: {data.decision}"))
    g = db.get(Group, p.group_id)
    link = f"/student/groups/{g.id}"
    leader = group_leader_id(db, g.id)
    if data.decision == "needs_revision":
        notify(db, [leader], "revision_requested_by_teacher", f"Your teacher requests a revision of {g.name} (version {p.version})", link)
        others = [u for u in group_member_ids(db, g.id) if u != leader]
    else:
        others = group_member_ids(db, g.id)
    notify(db, others, "project_evaluated",
           f"{g.name} was evaluated: {data.grade:g}/100", link)
    try:
        db.commit()  # unique(submission_id) stops two simultaneous evaluations
    except IntegrityError:
        db.rollback()
        raise conflict("This version was already evaluated")
    return out(db, p)
