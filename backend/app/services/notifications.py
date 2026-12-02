from collections.abc import Iterable

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.group import GroupMember
from app.models.notification import Notification


def notify(db: Session, user_ids: Iterable[int | None], kind: str, message: str, link: str | None = None):
    """Queue notifications in the caller's transaction, so they exist if and only if the action committed."""
    for uid in {u for u in user_ids if u}:
        db.add(Notification(user_id=uid, kind=kind, message=message[:500], link=link))


def group_leader_id(db: Session, group_id: int) -> int | None:
    return db.scalar(select(GroupMember.user_id).where(GroupMember.group_id == group_id, GroupMember.role == "leader"))


def group_member_ids(db: Session, group_id: int) -> list[int]:
    return list(db.scalars(select(GroupMember.user_id).where(GroupMember.group_id == group_id)))
