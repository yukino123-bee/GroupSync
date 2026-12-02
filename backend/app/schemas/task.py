from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field, field_serializer, field_validator


class TaskIn(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    assignee_id: int
    priority: Literal["low", "medium", "high"] = "medium"
    deadline: datetime | None = None

    @field_validator("description")
    @classmethod
    def blank_to_none(cls, v):
        return v.strip() or None if v else None

    @field_validator("deadline")
    @classmethod
    def to_naive_utc(cls, v):
        if v and v.tzinfo:
            return v.astimezone(timezone.utc).replace(tzinfo=None)
        return v


class TaskOut(BaseModel):
    id: int
    group_id: int
    group_name: str
    title: str
    description: str | None
    assignee_id: int
    assignee_name: str
    created_by_name: str
    priority: str
    status: str
    deadline: datetime | None
    assigned_at: datetime
    created_at: datetime

    # stored as naive UTC; the Z lets the browser show it in the user's own timezone
    @field_serializer("deadline", "assigned_at", "created_at")
    def with_z(self, v):
        return v.isoformat() + "Z" if v else None


class AttachmentOut(BaseModel):
    id: int
    file_name: str
    file_size: int


class SubmissionOut(BaseModel):
    id: int
    revision_number: int
    file_name: str
    file_size: int
    notes: str | None
    submitted_by_name: str
    submitted_at: datetime
    decision: str | None
    feedback: str | None
    reviewed_by_name: str | None
    reviewed_at: datetime | None

    @field_serializer("submitted_at", "reviewed_at")
    def with_z(self, v):
        return v.isoformat() + "Z" if v else None


class ReviewIn(BaseModel):
    action: Literal["start", "request_revision", "approve"]
    feedback: str | None = Field(default=None, max_length=4000)

    @field_validator("feedback")
    @classmethod
    def blank_to_none(cls, v):
        return v.strip() or None if v else None
