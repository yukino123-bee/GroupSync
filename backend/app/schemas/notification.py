from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator

from app.schemas.contribution import UTC


class AnnouncementIn(BaseModel):
    type: Literal["class", "group"]
    class_id: int | None = None
    group_id: int | None = None
    title: str = Field(min_length=2, max_length=200)
    message: str = Field(min_length=1, max_length=4000)

    @field_validator("title", "message")
    @classmethod
    def strip(cls, v):
        if not v.strip():
            raise ValueError("Must not be blank")
        return v.strip()

    @model_validator(mode="after")
    def target_matches_type(self):
        if self.type == "class" and not self.class_id:
            raise ValueError("class_id is required for a class-wide announcement")
        if self.type == "group" and not self.group_id:
            raise ValueError("group_id is required for a group announcement")
        return self


class AnnouncementOut(BaseModel):
    id: int
    type: str
    title: str
    message: str
    class_id: int
    class_name: str
    group_id: int | None
    group_name: str | None
    teacher_name: str
    created_at: UTC


class NotificationOut(BaseModel):
    id: int
    kind: str
    message: str
    link: str | None
    read: bool
    created_at: UTC
