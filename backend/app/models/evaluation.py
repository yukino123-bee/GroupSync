from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class Evaluation(Base):
    """One evaluation per project version; never edited, so grading history stays intact."""
    __tablename__ = "evaluations"
    __table_args__ = (
        CheckConstraint("status IN ('approved','needs_revision')", name="ck_evaluation_status"),
        CheckConstraint("grade >= 0 AND grade <= 100", name="ck_evaluation_grade"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    submission_id: Mapped[int] = mapped_column(ForeignKey("project_submissions.id"), unique=True)
    grade: Mapped[float] = mapped_column(Numeric(5, 2))  # out of 100
    feedback: Mapped[str] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(20))
    evaluated_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    evaluated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
