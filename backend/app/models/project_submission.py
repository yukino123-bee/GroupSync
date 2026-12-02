from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, String, Text, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ProjectSubmission(Base):
    """One row per final-project version. Never overwritten; only `status` moves (Phase 10 evaluation)."""
    __tablename__ = "project_submissions"
    __table_args__ = (
        UniqueConstraint("group_id", "version", name="uq_project_group_version"),
        CheckConstraint("status IN ('pending_evaluation','approved','needs_revision')", name="ck_project_status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    group_id: Mapped[int] = mapped_column(ForeignKey("groups.id"), index=True)
    class_id: Mapped[int] = mapped_column(ForeignKey("classes.id"), index=True)  # class at submission time
    version: Mapped[int] = mapped_column()
    project_title: Mapped[str] = mapped_column(String(200))
    project_description: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20), default="pending_evaluation")
    submitted_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    submitted_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class ProjectSubmissionFile(Base):
    __tablename__ = "project_submission_files"

    id: Mapped[int] = mapped_column(primary_key=True)
    submission_id: Mapped[int] = mapped_column(ForeignKey("project_submissions.id"), index=True)
    file_id: Mapped[int] = mapped_column(ForeignKey("stored_files.id"))
