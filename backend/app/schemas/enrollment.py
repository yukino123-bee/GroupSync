from datetime import datetime

from pydantic import BaseModel, Field


class ClassPreview(BaseModel):
    """What a group leader sees before sending an enrollment request."""
    name: str
    academic_year: str
    year_level: str
    section: str | None
    teacher_name: str


class EnrollIn(BaseModel):
    class_code: str = Field(min_length=1, max_length=20)


class EnrollmentOut(BaseModel):
    id: int
    group_id: int
    group_name: str
    project_title: str
    class_id: int
    class_name: str
    status: str
    created_at: datetime


class EnrolledGroup(BaseModel):
    id: int
    name: str
    project_title: str
    leader_name: str
    member_count: int
