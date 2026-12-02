from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.contribution import UTC
from app.schemas.task import AttachmentOut


class EvaluationOut(BaseModel):
    grade: float
    max_grade: int = 100
    feedback: str
    status: str
    evaluated_by_name: str
    evaluated_at: UTC


class EvaluationIn(BaseModel):
    grade: float = Field(ge=0, le=100)
    feedback: str = Field(min_length=1, max_length=4000)
    decision: Literal["approved", "needs_revision"]

    @field_validator("feedback")
    @classmethod
    def not_blank(cls, v):
        if not v.strip():
            raise ValueError("Feedback is required")
        return v.strip()


class ProjectSubmissionOut(BaseModel):
    id: int
    group_id: int
    class_id: int
    version: int
    project_title: str
    project_description: str | None
    notes: str | None
    status: str
    group_name: str
    class_name: str
    submitted_by_name: str
    submitted_at: UTC
    files: list[AttachmentOut]
    evaluation: EvaluationOut | None = None
