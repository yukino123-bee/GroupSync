from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, PlainSerializer

# stored as naive UTC; the Z lets the browser show it in the viewer's timezone
UTC = Annotated[datetime, PlainSerializer(lambda v: v.isoformat() + "Z", return_type=str)]


class RevisionRecord(BaseModel):
    revision_number: int
    submitted_at: UTC
    decision: str | None
    feedback: str | None
    reviewed_at: UTC | None


class TaskRecord(BaseModel):
    task_id: int
    title: str
    deleted: bool
    status: str
    created_by_name: str
    assigned_at: UTC
    reassigned_away: bool  # the task now belongs to someone else
    revisions: list[RevisionRecord]
    approved_at: UTC | None
    finalized_at: UTC | None


class Summary(BaseModel):
    tasks_assigned: int
    submissions: int
    revisions_requested: int
    approved: int
    finalized: int
    tasks_created: int


class TimelineEvent(BaseModel):
    action: str
    task_title: str | None
    detail: str | None
    actor_name: str
    created_at: UTC


class MemberContribution(BaseModel):
    user_id: int
    full_name: str
    role: str
    summary: Summary
    tasks: list[TaskRecord]
    timeline: list[TimelineEvent]
