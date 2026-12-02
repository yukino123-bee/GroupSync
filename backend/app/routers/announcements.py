from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import get_current_user, require_role
from app.models.class_model import Class
from app.models.group import Group, GroupMember
from app.models.notification import Announcement
from app.models.user import User
from app.routers.classes import own_class
from app.schemas.notification import AnnouncementIn, AnnouncementOut
from app.services.notifications import notify

router = APIRouter(prefix="/api/announcements", tags=["announcements"])


def to_out(db: Session, a: Announcement) -> AnnouncementOut:
    g = db.get(Group, a.group_id) if a.group_id else None
    return AnnouncementOut(id=a.id, type="group" if a.group_id else "class", title=a.title, message=a.message,
                           class_id=a.class_id, class_name=db.get(Class, a.class_id).name, group_id=a.group_id,
                           group_name=g.name if g else None, teacher_name=db.get(User, a.teacher_id).full_name,
                           created_at=a.created_at)


@router.post("", response_model=AnnouncementOut, status_code=status.HTTP_201_CREATED)
def publish(data: AnnouncementIn, db: Session = Depends(get_db), teacher: User = Depends(require_role("teacher"))):
    if data.type == "class":
        c = own_class(db, data.class_id, teacher)
        group_ids = list(db.scalars(select(Group.id).where(Group.class_id == c.id)))
        a = Announcement(teacher_id=teacher.id, class_id=c.id, title=data.title, message=data.message)
    else:
        g = db.get(Group, data.group_id)
        if not g or not g.class_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")
        c = own_class(db, g.class_id, teacher)  # the group must be enrolled in one of the teacher's classes
        group_ids = [g.id]
        a = Announcement(teacher_id=teacher.id, class_id=c.id, group_id=g.id, title=data.title, message=data.message)
    db.add(a)
    recipients = db.scalars(select(GroupMember.user_id).where(GroupMember.group_id.in_(group_ids)))
    notify(db, recipients, "announcement", f"New announcement in {c.name}: {a.title}",
           f"/student/groups/{group_ids[0]}" if len(group_ids) == 1 else "/student")
    db.commit()
    return to_out(db, a)


@router.get("", response_model=list[AnnouncementOut])
def list_announcements(class_id: int | None = None, group_id: int | None = None, db: Session = Depends(get_db),
                       user: User = Depends(get_current_user)):
    q = select(Announcement)
    if user.role == "teacher":
        q = q.where(Announcement.teacher_id == user.id)
    else:
        mine = select(GroupMember.group_id).where(GroupMember.user_id == user.id)
        if group_id:  # one group's workspace: its class-wide posts plus posts addressed to it
            g = db.get(Group, group_id) if db.scalar(mine.where(GroupMember.group_id == group_id)) else None
            if not g:
                raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")
            q = q.where(or_(Announcement.group_id == g.id,
                            (Announcement.group_id.is_(None)) & (Announcement.class_id == g.class_id)))
        else:
            my_classes = select(GroupMember.class_id).where(GroupMember.user_id == user.id, GroupMember.class_id.is_not(None))
            q = q.where(or_(Announcement.group_id.in_(mine),
                            (Announcement.group_id.is_(None)) & Announcement.class_id.in_(my_classes)))
    if class_id:
        q = q.where(Announcement.class_id == class_id)
    return [to_out(db, a) for a in db.scalars(q.order_by(Announcement.created_at.desc(), Announcement.id.desc()))]
