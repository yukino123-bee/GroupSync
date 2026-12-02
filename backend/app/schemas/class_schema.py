from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class ClassBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    academic_year: str = Field(min_length=4, max_length=20)
    year_level: str = Field(min_length=1, max_length=40)
    section: str | None = Field(default=None, max_length=40)
    description: str | None = Field(default=None, max_length=2000)

    @field_validator("section", "description")
    @classmethod
    def blank_to_none(cls, v):
        return v.strip() or None if v else None


class ClassCreate(ClassBase):
    pass


class ClassUpdate(ClassBase):
    pass


class ClassOut(ClassBase):
    id: int
    class_code: str
    teacher_id: int
    teacher_name: str
    archived_at: datetime | None
    created_at: datetime
