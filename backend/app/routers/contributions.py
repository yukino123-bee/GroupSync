from collections import defaultdict

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.group import Group, GroupMember
from app.models.task import ActivityLog, Task, TaskSubmission
from app.models.user import User
from app.routers.classes import own_class
from app.routers.groups import my_membership
from app.schemas.contribution import MemberContribution, RevisionRecord, Summary, TaskRecord, TimelineEvent

router = APIRouter(prefix="/api", tags=["contributions"])


def build(db: Session, group_id: int, only_user_id: int | None = None) -> list[MemberContribution]:
    """Facts only (who did what, when). No scores: judging quality is the teacher's job."""
    members = db.execute(select(GroupMember, User.full_name).join(User, User.id == GroupMember.user_id)
                         .where(GroupMember.group_id == group_id).order_by(GroupMember.id)).all()
    names = {gm.user_id: n for gm, n in members}
    roles = {gm.user_id: gm.role for gm, _ in members}
    tasks = {t.id: t for t in db.scalars(select(Task).where(Task.group_id == group_id))}  # includes deleted
    logs = list(db.scalars(select(ActivityLog).where(ActivityLog.group_id == group_id).order_by(ActivityLog.id)))
    subs = defaultdict(list)
    for s in db.scalars(select(TaskSubmission).where(TaskSubmission.task_id.in_(tasks)).order_by(TaskSubmission.revision_number)):
        subs[(s.task_id, s.submitted_by)].append(s)
    historical_ids = ({l.actor_id for l in logs} | {l.subject_id for l in logs if l.subject_id is not None}
                      | {t.created_by for t in tasks.values()} | {t.assignee_id for t in tasks.values()}
                      | {uid for _, uid in subs})
    for former in db.scalars(select(User).where(User.id.in_(historical_ids - names.keys())).order_by(User.id)):
        names[former.id] = former.full_name

    out = []
    for uid, name in names.items():
        if only_user_id and uid != only_user_id:
            continue
        assigned_at, approved_at, finalized_at = {}, {}, {}
        for l in logs:
            if l.subject_id != uid or l.task_id is None:
                continue
            if l.action in ("task_assigned", "task_reassigned"):
                assigned_at.setdefault(l.task_id, l.created_at)
            elif l.action == "task_approved":
                approved_at[l.task_id] = l.created_at
            elif l.action == "task_finalized":
                finalized_at[l.task_id] = l.created_at
        records = []
        for tid, at in assigned_at.items():
            t = tasks[tid]
            revs = [RevisionRecord(revision_number=s.revision_number, submitted_at=s.submitted_at, decision=s.decision,
                                   feedback=s.feedback, reviewed_at=s.reviewed_at) for s in subs[(tid, uid)]]
            records.append(TaskRecord(task_id=tid, title=t.title, deleted=t.deleted_at is not None, status=t.status,
                                      created_by_name=names[t.created_by], assigned_at=at,
                                      reassigned_away=t.assignee_id != uid, revisions=revs,
                                      approved_at=approved_at.get(tid), finalized_at=finalized_at.get(tid)))
        mine = [l for l in logs if l.subject_id == uid or l.actor_id == uid]
        timeline = [TimelineEvent(action=l.action, task_title=tasks[l.task_id].title if l.task_id else None,
                                  detail=l.detail, actor_name=names[l.actor_id], created_at=l.created_at)
                    for l in reversed(mine)][:200]
        summary = Summary(
            tasks_assigned=len(records), submissions=sum(len(r.revisions) for r in records),
            revisions_requested=sum(1 for l in logs if l.subject_id == uid and l.action == "revision_requested"),
            approved=len(approved_at), finalized=len(finalized_at),
            tasks_created=sum(1 for l in logs if l.actor_id == uid and l.action == "task_created"))
        out.append(MemberContribution(user_id=uid, full_name=name, role=roles.get(uid, "former_member"), summary=summary,
                                      tasks=records, timeline=timeline))
    return out


@router.get("/groups/{group_id}/contributions", response_model=list[MemberContribution])
def group_contributions(group_id: int, db: Session = Depends(get_db), user: User = Depends(require_role("student"))):
    m = my_membership(db, group_id, user)
    # the leader sees everyone; a member only ever sees their own record
    return build(db, group_id, None if m.role == "leader" else user.id)


@router.get("/classes/{class_id}/groups/{group_id}/contributions", response_model=list[MemberContribution])
def class_group_contributions(class_id: int, group_id: int, db: Session = Depends(get_db),
                              teacher: User = Depends(require_role("teacher"))):
    c = own_class(db, class_id, teacher)
    g = db.get(Group, group_id)
    if not g or g.class_id != c.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found in this class")
    return build(db, group_id)
