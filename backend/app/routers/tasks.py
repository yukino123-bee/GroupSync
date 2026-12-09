from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.group import Group, GroupMember
from app.models.task import ActivityLog, Task
from app.models.user import User
from app.routers.groups import leader_membership, my_membership
from app.schemas.task import TaskIn, TaskOut
from app.services.notifications import notify

router = APIRouter(prefix="/api", tags=["tasks"])
student = require_role("student")


def log(db: Session, task: Task, actor: User, action: str, subject_id: int | None = None, detail: str | None = None):
    db.add(ActivityLog(group_id=task.group_id, task_id=task.id, actor_id=actor.id,
                       subject_id=subject_id, action=action, detail=detail))


def tasks_out(db: Session, tasks: list[Task]) -> list[TaskOut]:
    if not tasks:
        return []
    user_ids = {t.assignee_id for t in tasks} | {t.created_by for t in tasks}
    group_ids = {t.group_id for t in tasks}
    names = {u.id: u.full_name for u in db.scalars(select(User).where(User.id.in_(user_ids)))}
    groups = {g.id: g.name for g in db.scalars(select(Group).where(Group.id.in_(group_ids)))}
    return [
        TaskOut(**{k: getattr(t, k) for k in ("id", "group_id", "title", "description", "assignee_id",
                                              "priority", "status", "deadline", "assigned_at", "created_at")},
                group_name=groups[t.group_id],
                assignee_name=names[t.assignee_id], created_by_name=names[t.created_by])
        for t in tasks
    ]


def to_out(db: Session, t: Task) -> TaskOut:
    return tasks_out(db, [t])[0]


def check_assignee(db: Session, group_id: int, user_id: int):
    if not db.scalar(select(GroupMember.id).where(GroupMember.group_id == group_id, GroupMember.user_id == user_id)):
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Assignee must be a member of the group")


def get_task(db: Session, group_id: int, task_id: int) -> Task:
    t = db.get(Task, task_id)
    if not t or t.group_id != group_id or t.deleted_at:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return t


@router.post("/groups/{group_id}/tasks", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
def create_task(group_id: int, data: TaskIn, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    check_assignee(db, group_id, data.assignee_id)
    t = Task(**data.model_dump(), group_id=group_id, created_by=user.id)
    db.add(t)
    db.flush()
    log(db, t, user, "task_created", t.assignee_id, t.title)
    log(db, t, user, "task_assigned", t.assignee_id)
    notify(db, [t.assignee_id], "task_assigned", f"New task assigned: {t.title}", f"/student/groups/{group_id}")
    db.commit()
    return to_out(db, t)


@router.get("/groups/{group_id}/tasks", response_model=list[TaskOut])
def list_tasks(group_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    m = my_membership(db, group_id, user)
    q = select(Task).where(Task.group_id == group_id, Task.deleted_at.is_(None))
    if m.role != "leader":  # members only ever see their own tasks
        q = q.where(Task.assignee_id == user.id)
    return tasks_out(db, list(db.scalars(q.order_by(Task.deadline.is_(None), Task.deadline, Task.id))))


@router.get("/groups/{group_id}/tasks/{task_id}", response_model=TaskOut)
def read_task(group_id: int, task_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    m = my_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    if m.role != "leader" and t.assignee_id != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Task not found")
    return to_out(db, t)


@router.put("/groups/{group_id}/tasks/{task_id}", response_model=TaskOut)
def update_task(group_id: int, task_id: int, data: TaskIn, db: Session = Depends(get_db),
                user: User = Depends(student)):
    leader_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    check_assignee(db, group_id, data.assignee_id)
    if data.assignee_id != t.assignee_id:
        log(db, t, user, "task_reassigned", data.assignee_id, f"from user {t.assignee_id}")
        t.assigned_at = datetime.now(timezone.utc).replace(tzinfo=None)
        notify(db, [data.assignee_id], "task_assigned", f"New task assigned: {data.title}", f"/student/groups/{group_id}")
    for k, v in data.model_dump().items():
        setattr(t, k, v)
    log(db, t, user, "task_edited", t.assignee_id)
    db.commit()
    return to_out(db, t)


@router.delete("/groups/{group_id}/tasks/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(group_id: int, task_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    t = get_task(db, group_id, task_id)
    t.deleted_at = datetime.now(timezone.utc).replace(tzinfo=None)
    log(db, t, user, "task_deleted", t.assignee_id, t.title)
    db.commit()


@router.get("/tasks/mine", response_model=list[TaskOut])
def my_tasks(db: Session = Depends(get_db), user: User = Depends(student)):
    mine = select(GroupMember.group_id).where(GroupMember.user_id == user.id)
    q = select(Task).where(Task.assignee_id == user.id, Task.group_id.in_(mine), Task.deleted_at.is_(None))
    return tasks_out(db, list(db.scalars(q.order_by(Task.deadline.is_(None), Task.deadline, Task.id))))
