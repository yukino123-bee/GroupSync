
from fastapi import APIRouter, Depends
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.class_model import Class
from app.models.enrollment import EnrollmentRequest
from app.models.evaluation import Evaluation
from app.models.group import Group, GroupMember
from app.models.project_submission import ProjectSubmission
from app.models.task import ActivityLog, Task
from app.models.user import User
from app.routers.announcements import list_announcements
from app.routers.project_submissions import out_many as submissions_out
from app.schemas.dashboard import (ActivityItem, DeadlineItem, GroupProgress, StudentClass, StudentDashboard,
                                   TeacherDashboard)
from app.schemas.project_submission import ProjectSubmissionOut

router = APIRouter(prefix="/api", tags=["dashboard"])
student = require_role("student")
teacher_only = require_role("teacher")
OPEN = ("pending", "revision_required")  # statuses where the assignee still owes work


@router.get("/student/dashboard", response_model=StudentDashboard)
def student_dashboard(db: Session = Depends(get_db), user: User = Depends(student)):
    memberships = db.execute(select(GroupMember.group_id, GroupMember.class_id, GroupMember.role)
                             .where(GroupMember.user_id == user.id)).all()
    group_ids = [m.group_id for m in memberships]
    led = [m.group_id for m in memberships if m.role == "leader"]
    open_tasks = select(Task).where(Task.assignee_id == user.id, Task.group_id.in_(group_ids),
                                    Task.deleted_at.is_(None), Task.status.in_(OPEN))
    pending = db.scalar(select(func.count()).select_from(open_tasks.subquery()))
    deadlines = db.execute(select(Task, Group.name).join(Group, Group.id == Task.group_id)
                           .where(Task.assignee_id == user.id, Task.group_id.in_(group_ids),
                                  Task.deleted_at.is_(None), Task.status.in_(OPEN),
                                  Task.deadline.is_not(None))
                           .order_by(Task.deadline).limit(5)).all()
    # members only see activity that involves them; leaders see their whole group
    logs = db.execute(select(ActivityLog, Group.name, User.full_name)
                      .join(Group, Group.id == ActivityLog.group_id).join(User, User.id == ActivityLog.actor_id)
                      .where(ActivityLog.group_id.in_(group_ids),
                             or_(ActivityLog.group_id.in_(led), ActivityLog.actor_id == user.id,
                                 ActivityLog.subject_id == user.id))
                      .order_by(ActivityLog.id.desc()).limit(8)).all()
    titles = {t.id: t.title for t in db.scalars(select(Task).where(Task.id.in_([l.task_id for l, _, _ in logs if l.task_id])))}
    return StudentDashboard(
        groups_count=len(group_ids), classes_count=len({m.class_id for m in memberships if m.class_id}),
        pending_tasks=pending,
        upcoming_deadlines=[DeadlineItem(task_id=t.id, group_id=t.group_id, title=t.title, group_name=g, status=t.status,
                                         deadline=t.deadline) for t, g in deadlines],
        recent_announcements=list_announcements(class_id=None, group_id=None, db=db, user=user)[:5],
        recent_activity=[ActivityItem(action=l.action, group_id=l.group_id, group_name=g, actor_name=a,
                                      task_title=titles.get(l.task_id), created_at=l.created_at) for l, g, a in logs])


@router.get("/student/classes", response_model=list[StudentClass])
def student_classes(db: Session = Depends(get_db), user: User = Depends(student)):
    rows = db.execute(select(Class, Group, User.full_name).join(Group, Group.class_id == Class.id)
                      .join(GroupMember, GroupMember.group_id == Group.id).join(User, User.id == Class.teacher_id)
                      .where(GroupMember.user_id == user.id).order_by(Class.name))
    return [StudentClass(class_id=c.id, name=c.name, academic_year=c.academic_year, year_level=c.year_level,
                         section=c.section, teacher_name=t, group_id=g.id, group_name=g.name) for c, g, t in rows]


@router.get("/student/submissions", response_model=list[ProjectSubmissionOut])
def student_submissions(db: Session = Depends(get_db), user: User = Depends(student)):
    mine = select(GroupMember.group_id).where(GroupMember.user_id == user.id)
    q = select(ProjectSubmission).where(ProjectSubmission.group_id.in_(mine))
    return submissions_out(db, list(db.scalars(q.order_by(ProjectSubmission.submitted_at.desc()))))


def progress(db: Session, teacher: User) -> list[GroupProgress]:
    rows = db.execute(select(Group, Class).join(Class, Class.id == Group.class_id)
                      .where(Class.teacher_id == teacher.id).order_by(Class.name, Group.name)).all()
    ids = [g.id for g, _ in rows]
    if not ids:
        return []
    counts = {(gid, st): n for gid, st, n in db.execute(
        select(Task.group_id, Task.status, func.count()).where(Task.group_id.in_(ids), Task.deleted_at.is_(None))
        .group_by(Task.group_id, Task.status))}
    members = dict(db.execute(select(GroupMember.group_id, func.count()).where(GroupMember.group_id.in_(ids))
                              .group_by(GroupMember.group_id)).all())
    latest_by_group: dict[int, ProjectSubmission] = {}
    for ps in db.scalars(select(ProjectSubmission).join(Group, Group.id == ProjectSubmission.group_id)
                         .where(ProjectSubmission.group_id.in_(ids), ProjectSubmission.class_id == Group.class_id)
                         .order_by(ProjectSubmission.version.desc())):
        latest_by_group.setdefault(ps.group_id, ps)
    latest_ids = [ps.id for ps in latest_by_group.values()]
    grades = dict(db.execute(select(Evaluation.submission_id, Evaluation.grade)
                             .where(Evaluation.submission_id.in_(latest_ids))).all()) if latest_ids else {}
    out = []
    for g, c in rows:
        latest = latest_by_group.get(g.id)
        grade = grades.get(latest.id) if latest else None
        total = sum(n for (gid, _), n in counts.items() if gid == g.id)
        out.append(GroupProgress(
            group_id=g.id, group_name=g.name, class_id=c.id, class_name=c.name, project_title=g.project_title,
            member_count=members.get(g.id, 0), tasks_total=total,
            tasks_done=counts.get((g.id, "approved"), 0) + counts.get((g.id, "finalized"), 0),
            latest_version=latest.version if latest else None, latest_status=latest.status if latest else None,
            latest_grade=float(grade) if grade is not None else None))
    return out


@router.get("/teacher/groups", response_model=list[GroupProgress])
def teacher_groups(db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    return progress(db, teacher)


@router.get("/teacher/dashboard", response_model=TeacherDashboard)
def teacher_dashboard(db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    mine = select(Class.id).where(Class.teacher_id == teacher.id)
    groups = progress(db, teacher)
    recent = list(db.scalars(select(ProjectSubmission).where(ProjectSubmission.class_id.in_(mine))
                             .order_by(ProjectSubmission.submitted_at.desc(), ProjectSubmission.id.desc()).limit(5)))
    return TeacherDashboard(
        classes_count=db.scalar(select(func.count()).select_from(Class)
                                .where(Class.teacher_id == teacher.id, Class.archived_at.is_(None))),
        groups_count=len(groups),
        pending_enrollments=db.scalar(select(func.count()).select_from(EnrollmentRequest)
                                      .where(EnrollmentRequest.class_id.in_(mine), EnrollmentRequest.status == "pending")),
        pending_evaluations=db.scalar(select(func.count()).select_from(ProjectSubmission)
                                      .where(ProjectSubmission.class_id.in_(mine),
                                             ProjectSubmission.status == "pending_evaluation")),
        recent_submissions=submissions_out(db, recent),
        recent_announcements=list_announcements(class_id=None, group_id=None, db=db, user=teacher)[:5],
        group_progress=groups[:5])
