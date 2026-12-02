from datetime import datetime

from pydantic import BaseModel, Field, field_validator


class GroupBase(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    project_title: str = Field(min_length=2, max_length=200)
    project_description: str | None = Field(default=None, max_length=4000)
    subject: str | None = Field(default=None, max_length=120)

    @field_validator("project_description", "subject")
    @classmethod
    def blank_to_none(cls, v):
        return v.strip() or None if v else None


class GroupOut(GroupBase):
    id: int
    group_code: str
    class_id: int | None
    my_role: str
    member_count: int


class MemberOut(BaseModel):
    user_id: int
    full_name: str
    role: str
    joined_at: datetime


class GroupDetail(GroupOut):
    members: list[MemberOut]
    class_name: str | None = None
    pending_enrollment: str | None = None  # name of the class a request is waiting on


class GroupPreview(BaseModel):
    """What a student sees before sending a join request."""
    id: int
    name: str
    project_title: str
    leader_name: str
    member_count: int


class JoinIn(BaseModel):
    group_code: str = Field(min_length=1, max_length=20)


class JoinRequestOut(BaseModel):
    id: int
    group_id: int
    user_id: int
    full_name: str
    status: str
    created_at: datetime
