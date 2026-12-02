from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_role
from app.models.assignment import Assignment
from app.models.class_model import Class
from app.models.group import Group, GroupMember
from app.models.user import User
from app.routers.classes import own_class
from app.schemas.assignment import AssignmentIn, AssignmentOut
from app.services.notifications import notify

router = APIRouter(prefix="/api/assignments", tags=["assignments"])


def out_many(db: Session, items: list[Assignment]) -> list[AssignmentOut]:
    if not items:
        return []
    class_ids = {a.class_id for a in items}
    group_ids = {a.group_id for a in items if a.group_id is not None}
    teacher_ids = {a.teacher_id for a in items}
    classes = {c.id: c.name for c in db.scalars(select(Class).where(Class.id.in_(class_ids)))}
    groups = {g.id: g.name for g in db.scalars(select(Group).where(Group.id.in_(group_ids)))} if group_ids else {}
    teachers = {u.id: u.full_name for u in db.scalars(select(User).where(User.id.in_(teacher_ids)))}
    return [
        AssignmentOut(
            id=a.id,
            type="group" if a.group_id else "class",
            title=a.title,
            instructions=a.instructions,
            due_date=a.due_date,
            class_id=a.class_id,
            class_name=classes[a.class_id],
            group_id=a.group_id,
            group_name=groups.get(a.group_id) if a.group_id else None,
            teacher_name=teachers[a.teacher_id],
            created_at=a.created_at,
        )
        for a in items
    ]


@router.post("", response_model=AssignmentOut, status_code=status.HTTP_201_CREATED)
def create_assignment(
    data: AssignmentIn,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_role("teacher")),
):
    if data.type == "class":
        c = own_class(db, data.class_id, teacher)
        group_ids = list(db.scalars(select(Group.id).where(Group.class_id == c.id)))
        a = Assignment(
            teacher_id=teacher.id,
            class_id=c.id,
            group_id=None,
            title=data.title,
            instructions=data.instructions,
            due_date=data.due_date,
        )
    else:
        g = db.get(Group, data.group_id)
        if not g or not g.class_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")
        c = own_class(db, g.class_id, teacher)
        group_ids = [g.id]
        a = Assignment(
            teacher_id=teacher.id,
            class_id=c.id,
            group_id=g.id,
            title=data.title,
            instructions=data.instructions,
            due_date=data.due_date,
        )
    db.add(a)
    if group_ids:
        recipients = db.scalars(select(GroupMember.user_id).where(GroupMember.group_id.in_(group_ids)))
        notify(
            db,
            recipients,
            "assignment_posted",
            f"New assignment in {c.name}: {a.title}",
            f"/student/groups/{group_ids[0]}" if len(group_ids) == 1 else "/student/assignments",
        )
    db.commit()
    return out_many(db, [a])[0]


@router.get("", response_model=list[AssignmentOut])
def list_assignments(
    class_id: int | None = None,
    group_id: int | None = None,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    q = select(Assignment)
    if user.role == "teacher":
        q = q.where(Assignment.teacher_id == user.id)
        if group_id:
            q = q.where(Assignment.group_id == group_id)
    else:
        mine = select(GroupMember.group_id).where(GroupMember.user_id == user.id)
        if group_id:
            g = db.get(Group, group_id) if db.scalar(mine.where(GroupMember.group_id == group_id)) else None
            if not g:
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")
            if g.class_id:
                q = q.where(or_(
                    Assignment.group_id == g.id,
                    (Assignment.group_id.is_(None)) & (Assignment.class_id == g.class_id),
                ))
            else:
                q = q.where(Assignment.group_id == g.id)
        else:
            my_classes = select(GroupMember.class_id).where(
                GroupMember.user_id == user.id,
                GroupMember.class_id.is_not(None),
            )
            q = q.where(or_(
                Assignment.group_id.in_(mine),
                (Assignment.group_id.is_(None)) & Assignment.class_id.in_(my_classes),
            ))
    if class_id:
        q = q.where(Assignment.class_id == class_id)
    items = list(db.scalars(q.order_by(Assignment.created_at.desc(), Assignment.id.desc())))
    return out_many(db, items)


@router.delete("/{assignment_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_assignment(
    assignment_id: int,
    db: Session = Depends(get_db),
    teacher: User = Depends(require_role("teacher")),
):
    a = db.get(Assignment, assignment_id)
    if not a or a.teacher_id != teacher.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Assignment not found")
    db.delete(a)
    db.commit()
