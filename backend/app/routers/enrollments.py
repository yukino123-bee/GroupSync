from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.class_model import Class
from app.models.enrollment import EnrollmentRequest
from app.models.group import Group, GroupMember
from app.models.user import User
from app.routers.classes import own_class
from app.routers.groups import conflict, leader_membership
from app.services.notifications import notify
from app.schemas.enrollment import ClassPreview, EnrolledGroup, EnrollIn, EnrollmentOut

router = APIRouter(prefix="/api", tags=["enrollments"])
student = require_role("student")
teacher_only = require_role("teacher")


def find_class(db: Session, code: str) -> Class:
    c = db.scalar(select(Class).where(Class.class_code == code.strip().upper()))
    if not c or c.archived_at:  # archived classes look like they don't exist to students
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No active class with that ID")
    return c


def req_out(r: EnrollmentRequest, g: Group, c: Class) -> EnrollmentOut:
    return EnrollmentOut(id=r.id, group_id=g.id, group_name=g.name, project_title=g.project_title,
                         class_id=c.id, class_name=c.name, status=r.status, created_at=r.created_at)


@router.get("/enrollments/lookup/{class_code}", response_model=ClassPreview)
def lookup_class(class_code: str, db: Session = Depends(get_db), user: User = Depends(student)):
    c = find_class(db, class_code)
    return ClassPreview(name=c.name, academic_year=c.academic_year, year_level=c.year_level,
                        section=c.section, teacher_name=db.get(User, c.teacher_id).full_name)


def members_in_class(db: Session, group_id: int, class_id: int) -> bool:
    """True if any member of this group already belongs to a different group in that class."""
    mine = select(GroupMember.user_id).where(GroupMember.group_id == group_id)
    return db.scalar(select(GroupMember.id).where(GroupMember.class_id == class_id,
                                                  GroupMember.user_id.in_(mine))) is not None


@router.post("/groups/{group_id}/enrollment", response_model=EnrollmentOut, status_code=status.HTTP_201_CREATED)
def request_enrollment(group_id: int, data: EnrollIn, db: Session = Depends(get_db), user: User = Depends(student)):
    leader_membership(db, group_id, user)
    g = db.get(Group, group_id)
    if g.class_id:
        raise conflict("This group is already enrolled in a class")
    c = find_class(db, data.class_code)
    if db.scalar(select(EnrollmentRequest.id).where(EnrollmentRequest.group_id == g.id,
                                                    EnrollmentRequest.status == "pending")):
        raise conflict("This group already has a pending enrollment request")
    if members_in_class(db, g.id, c.id):
        raise conflict("A member of this group already belongs to another group in that class")
    r = db.scalar(select(EnrollmentRequest).where(EnrollmentRequest.group_id == g.id,
                                                  EnrollmentRequest.class_id == c.id))
    if r:  # re-request after rejection or removal reuses the row
        r.status, r.decided_at, r.requested_by = "pending", None, user.id
    else:
        r = EnrollmentRequest(group_id=g.id, class_id=c.id, requested_by=user.id)
        db.add(r)
    notify(db, [c.teacher_id], "enrollment_request", f"{g.name} asked to enroll in {c.name}", f"/teacher/classes/{c.id}")
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise conflict("This group already has a pending enrollment request")
    db.refresh(r)
    return req_out(r, g, c)


@router.get("/classes/{class_id}/enrollment-requests", response_model=list[EnrollmentOut])
def pending_enrollments(class_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    c = own_class(db, class_id, teacher)
    rows = db.execute(select(EnrollmentRequest, Group).join(Group, Group.id == EnrollmentRequest.group_id)
                      .where(EnrollmentRequest.class_id == c.id, EnrollmentRequest.status == "pending")
                      .order_by(EnrollmentRequest.created_at))
    return [req_out(r, g, c) for r, g in rows]


def decide(db: Session, request_id: int, teacher: User, approve: bool) -> EnrollmentOut:
    r = db.get(EnrollmentRequest, request_id)
    c = own_class(db, r.class_id, teacher) if r else None  # 404 unless it's for the teacher's own class
    if not r:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Request not found")
    if r.status != "pending":
        raise conflict("This request was already decided")
    g = db.get(Group, r.group_id)
    r.status, r.decided_at = ("approved" if approve else "rejected"), datetime.now(timezone.utc).replace(tzinfo=None)
    if approve and c.archived_at:
        raise conflict("This class is archived")
    if approve and g.class_id:
        raise conflict("This group is already enrolled in a class")
    notify(db, [r.requested_by], "enrollment_decided",
           f"Enrollment of {g.name} in {c.name} was {'approved' if approve else 'rejected'}", f"/student/groups/{g.id}")
    try:
        if approve:
            g.class_id = c.id
            # uq_member_user_class rejects a member who is already in another group of this class
            db.execute(update(GroupMember).where(GroupMember.group_id == g.id).values(class_id=c.id))
        db.commit()
    except IntegrityError:
        db.rollback()
        raise conflict("A member of this group already belongs to another group in this class")
    return req_out(r, g, c)


@router.post("/enrollments/{request_id}/approve", response_model=EnrollmentOut)
def approve(request_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    return decide(db, request_id, teacher, True)


@router.post("/enrollments/{request_id}/reject", response_model=EnrollmentOut)
def reject(request_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    return decide(db, request_id, teacher, False)


@router.get("/classes/{class_id}/groups", response_model=list[EnrolledGroup])
def enrolled_groups(class_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    c = own_class(db, class_id, teacher)
    out = []
    for g in db.scalars(select(Group).where(Group.class_id == c.id).order_by(Group.name)):
        leader = db.scalar(select(User).join(GroupMember, GroupMember.user_id == User.id)
                           .where(GroupMember.group_id == g.id, GroupMember.role == "leader"))
        n = db.scalar(select(func.count()).select_from(GroupMember).where(GroupMember.group_id == g.id))
        out.append(EnrolledGroup(id=g.id, name=g.name, project_title=g.project_title,
                                 leader_name=leader.full_name, member_count=n))
    return out


@router.post("/classes/{class_id}/groups/{group_id}/remove", status_code=status.HTTP_204_NO_CONTENT)
def remove_group(class_id: int, group_id: int, db: Session = Depends(get_db), teacher: User = Depends(teacher_only)):
    c = own_class(db, class_id, teacher)
    g = db.get(Group, group_id)
    if not g or g.class_id != c.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Group not found in this class")
    # membership and project data stay; the group is simply free to enrol elsewhere
    g.class_id = None
    db.execute(update(GroupMember).where(GroupMember.group_id == g.id).values(class_id=None))
    db.commit()
