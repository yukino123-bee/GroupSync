from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.dependencies.auth import require_role
from app.models.class_model import Class
from app.models.user import User
from app.schemas.class_schema import ClassCreate, ClassOut, ClassUpdate
from app.utils.codes import new_code

router = APIRouter(prefix="/api/classes", tags=["classes"])

def out(c: Class, teacher: User) -> ClassOut:
    return ClassOut(**{k: getattr(c, k) for k in ClassOut.model_fields if k != "teacher_name"},
                    teacher_name=teacher.full_name)


def own_class(db: Session, class_id: int, teacher: User) -> Class:
    c = db.get(Class, class_id)
    if not c or c.teacher_id != teacher.id:  # 404 for others' classes, don't leak existence
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Class not found")
    return c


@router.post("", response_model=ClassOut, status_code=status.HTTP_201_CREATED)
def create_class(data: ClassCreate, db: Session = Depends(get_db),
                 teacher: User = Depends(require_role("teacher"))):
    for _ in range(5):
        c = Class(**data.model_dump(), teacher_id=teacher.id, class_code=new_code())
        db.add(c)
        try:
            db.commit()  # unique index catches a code collision
            return out(c, teacher)
        except IntegrityError:
            db.rollback()
    raise HTTPException(status.HTTP_500_INTERNAL_SERVER_ERROR, "Could not generate a class code")


@router.get("", response_model=list[ClassOut])
def list_classes(include_archived: bool = False, db: Session = Depends(get_db),
                 teacher: User = Depends(require_role("teacher"))):
    q = select(Class).where(Class.teacher_id == teacher.id).order_by(Class.created_at.desc(), Class.id.desc())
    if not include_archived:
        q = q.where(Class.archived_at.is_(None))
    return [out(c, teacher) for c in db.scalars(q)]


@router.get("/{class_id}", response_model=ClassOut)
def get_class(class_id: int, db: Session = Depends(get_db),
              teacher: User = Depends(require_role("teacher"))):
    return out(own_class(db, class_id, teacher), teacher)


@router.put("/{class_id}", response_model=ClassOut)
def update_class(class_id: int, data: ClassUpdate, db: Session = Depends(get_db),
                 teacher: User = Depends(require_role("teacher"))):
    c = own_class(db, class_id, teacher)
    for k, v in data.model_dump().items():
        setattr(c, k, v)
    db.commit()
    return out(c, teacher)


@router.post("/{class_id}/archive", response_model=ClassOut)
def archive_class(class_id: int, db: Session = Depends(get_db),
                  teacher: User = Depends(require_role("teacher"))):
    c = own_class(db, class_id, teacher)
    c.archived_at = c.archived_at or datetime.now(timezone.utc).replace(tzinfo=None)
    db.commit()
    return out(c, teacher)
