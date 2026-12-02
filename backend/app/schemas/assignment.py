from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.schemas.contribution import UTC


class AssignmentIn(BaseModel):
    type: Literal["class", "group"]
    class_id: int | None = None
    group_id: int | None = None
    title: str = Field(min_length=2, max_length=200)
    instructions: str = Field(min_length=1, max_length=5000)
    due_date: datetime | None = None

    @field_validator("title", "instructions")
    @classmethod
    def not_blank(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Cannot be blank")
        return v

    @model_validator(mode="after")
    def target_present(self):
        if self.type == "class" and not self.class_id:
            raise ValueError("class_id is required for a class-wide assignment")
        if self.type == "group" and not self.group_id:
            raise ValueError("group_id is required for a group-specific assignment")
        if self.due_date and self.due_date.tzinfo is not None:
            self.due_date = self.due_date.replace(tzinfo=None)
        return self


class AssignmentOut(BaseModel):
    id: int
    type: Literal["class", "group"]
    title: str
    instructions: str
    due_date: UTC | None
    class_id: int
    class_name: str
    group_id: int | None
    group_name: str | None
    teacher_name: str
    created_at: UTC
