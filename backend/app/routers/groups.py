from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.class_model import Class
from app.models.enrollment import EnrollmentRequest
from app.models.group import Group, GroupMember, JoinRequest
from app.models.user import User
from app.schemas.group import (GroupBase, GroupDetail, GroupOut, GroupPreview, JoinIn,
                               JoinRequestOut, MemberOut)
from app.services.notifications import group_leader_id, notify
from app.utils.codes import new_code

router = APIRouter(prefix="/api/groups", tags=["groups"])
student = require_role("student")


def now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def conflict(msg):
    return HTTPException(status.HTTP_409_CONFLICT, msg)


def count_members(db: Session, group_id: int) -> int:
    return db.scalar(select(func.count()).select_from(GroupMember).where(GroupMember.group_id == group_id))


def group_out(db: Session, g: Group, role: str) -> GroupOut:
    return GroupOut(**{k: getattr(g, k) for k in GroupBase.model_fields}, id=g.id, group_code=g.group_code,
                    class_id=g.class_id, my_role=role, member_count=count_members(db, g.id))


def my_membership(db: Session, group_id: int, user: User) -> GroupMember:
    m = db.scalar(select(GroupMember).where(GroupMember.group_id == group_id, GroupMember.user_id == user.id))
    if not m:  # 404, not 403: don't reveal that private groups exist
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found")
    return m


def leader_membership(db: Session, group_id: int, user: User) -> GroupMember:
    m = my_membership(db, group_id, user)
    if m.role != "leader":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only the group leader can do this")
    return m


def commit_or_409(db: Session, msg: str):
    try:
        db.commit()
    except IntegrityError:  # unique constraints are the source of truth under races
        db.rollback()
        raise conflict(msg)


@router.post("", response_model=GroupOut, status_code=status.HTTP_201_CREATED)
def create_group(data: GroupBase, db: Session = Depends(get_db), user: User = Depends(student)):
    for _ in range(5):
        g = Group(**data.model_dump(), group_code=new_code())
        db.add(g)
        try:
            db.flush()
        except IntegrityError:  # code collision
            db.rollback()
            continue
        db.add(GroupMember(group_id=g.id, user_id=user.id, role="leader"))
        db.commit()
        return group_out(db, g, "leader")
    raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Could not generate a group ID")


@router.get("", response_model=list[GroupOut])
def my_groups(db: Session = Depends(get_db), user: User = Depends(student)):
    rows = db.execute(select(Group, GroupMember.role).join(GroupMember).where(GroupMember.user_id == user.id)
                      .order_by(Group.created_at.desc(), Group.id.desc()))
    return [group_out(db, g, role) for g, role in rows]


@router.get("/lookup/{group_code}", response_model=GroupPreview)
def lookup(group_code: str, db: Session = Depends(get_db), user: User = Depends(student)):
    g = db.scalar(select(Group).where(Group.group_code == group_code.strip().upper()))
    if not g:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No group with that ID")
    leader = db.scalar(select(User).join(GroupMember, GroupMember.user_id == User.id)
                       .where(GroupMember.group_id == g.id, GroupMember.role == "leader"))
    return GroupPreview(id=g.id, name=g.name, project_title=g.project_title,
                        leader_name=leader.full_name, member_count=count_members(db, g.id))


@router.post("/join", response_model=JoinRequestOut, status_code=status.HTTP_201_CREATED)
def request_join(data: JoinIn, db: Session = Depends(get_db), user: User = Depends(student)):
    g = db.scalar(select(Group).where(Group.group_code == data.group_code.strip().upper()))
    if not g:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No group with that ID")
    if db.scalar(select(GroupMember.id).where(GroupMember.group_id == g.id, GroupMember.user_id == user.id)):
        raise conflict("You are already in this group")
    if g.class_id and db.scalar(select(GroupMember.id).where(GroupMember.user_id == user.id,
                                                             GroupMember.class_id == g.class_id)):
        raise conflict("You already belong to another group in this group's class")
    req = db.scalar(select(JoinRequest).where(JoinRequest.group_id == g.id, JoinRequest.user_id == user.id))
    if req and req.status == "pending":
        raise conflict("You already have a pending request for this group")
    if req:  # re-request after a rejection (or after leaving) reuses the row
        req.status, req.decided_at, req.created_at = "pending", None, now()
    else:
        req = JoinRequest(group_id=g.id, user_id=user.id)
        db.add(req)
    notify(db, [group_leader_id(db, g.id)], "join_request", f"{user.full_name} wants to join {g.name}", f"/student/groups/{g.id}")
    commit_or_409(db, "You already have a pending request for this group")
    return JoinRequestOut(id=req.id, group_id=g.id, user_id=user.id, full_name=user.full_name,
                          status=req.status, created_at=req.created_at)


@router.get("/{group_id}", response_model=GroupDetail)
def get_group(group_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    m = my_membership(db, group_id, user)
    g = db.get(Group, group_id)
    rows = db.execute(select(GroupMember, User.full_name).join(User, User.id == GroupMember.user_id)
                      .where(GroupMember.group_id == group_id).order_by(GroupMember.joined_at, GroupMember.id))
    members = [MemberOut(user_id=gm.user_id, full_name=name, role=gm.role, joined_at=gm.joined_at)
               for gm, name in rows]
    class_name = db.scalar(select(Class.name).where(Class.id == g.class_id)) if g.class_id else None
    pending = db.scalar(select(Class.name).join(EnrollmentRequest, EnrollmentRequest.class_id == Class.id)
                        .where(EnrollmentRequest.group_id == g.id, EnrollmentRequest.status == "pending"))
    return GroupDetail(**group_out(db, g, m.role).model_dump(), members=members,
                       class_name=class_name, pending_enrollment=pending)


@router.put("/{group_id}", response_model=GroupOut)
def update_group(group_id: int, data: GroupBase, db: Session = Depends(get_db), user: User = Depends(student)):
    m = leader_membership(db, group_id, user)
    g = db.get(Group, group_id)
    for k, v in data.model_dump().items():
        setattr(g, k, v)
    db.commit()
    return group_out(db, g, m.role)


@router.get("/{group_id}/requests", response_model=list[JoinRequestOut])
def pending_requests(group_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    rows = db.execute(select(JoinRequest, User.full_name).join(User, User.id == JoinRequest.user_id)
                      .where(JoinRequest.group_id == group_id, JoinRequest.status == "pending")
                      .order_by(JoinRequest.created_at))
    return [JoinRequestOut(id=r.id, group_id=group_id, user_id=r.user_id, full_name=n,
                           status=r.status, created_at=r.created_at) for r, n in rows]


def decide(db: Session, group_id: int, request_id: int, user: User, approve: bool) -> JoinRequestOut:
    leader_membership(db, group_id, user)
    req = db.get(JoinRequest, request_id)
    if not req or req.group_id != group_id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Request not found")
    if req.status != "pending":
        raise conflict("This request was already decided")
    g = db.get(Group, group_id)
    req.status, req.decided_at = ("approved" if approve else "rejected"), now()
    if approve:
        db.add(GroupMember(group_id=group_id, user_id=req.user_id, class_id=g.class_id, role="member"))
    commit_or_409(db, "This student is already in a group for this class")
    name = db.get(User, req.user_id).full_name
    return JoinRequestOut(id=req.id, group_id=group_id, user_id=req.user_id, full_name=name,
                          status=req.status, created_at=req.created_at)


@router.post("/{group_id}/requests/{request_id}/approve", response_model=JoinRequestOut)
def approve(group_id: int, request_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    return decide(db, group_id, request_id, user, True)


@router.post("/{group_id}/requests/{request_id}/reject", response_model=JoinRequestOut)
def reject(group_id: int, request_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    return decide(db, group_id, request_id, user, False)


def drop_member(db: Session, m: GroupMember):
    # forget the approved request so the student can ask to join again later
    req = db.scalar(select(JoinRequest).where(JoinRequest.group_id == m.group_id, JoinRequest.user_id == m.user_id))
    if req:
        req.status = "rejected"
    db.delete(m)
    db.commit()


@router.delete("/{group_id}/members/{user_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_member(group_id: int, user_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    m = db.scalar(select(GroupMember).where(GroupMember.group_id == group_id, GroupMember.user_id == user_id))
    if not m:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Member not found")
    if m.role == "leader":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The leader cannot be removed")
    drop_member(db, m)


@router.post("/{group_id}/leave", status_code=status.HTTP_204_NO_CONTENT)
def leave(group_id: int, db: Session = Depends(get_db), user: User = Depends(student)):
    m = my_membership(db, group_id, user)
    if m.role == "leader":
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "The leader cannot leave the group")
    drop_member(db, m)
