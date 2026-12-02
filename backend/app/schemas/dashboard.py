from pydantic import BaseModel

from app.schemas.contribution import UTC
from app.schemas.notification import AnnouncementOut
from app.schemas.project_submission import ProjectSubmissionOut


class DeadlineItem(BaseModel):
    task_id: int
    group_id: int
    title: str
    group_name: str
    status: str
    deadline: UTC


class ActivityItem(BaseModel):
    action: str
    group_id: int
    group_name: str
    task_title: str | None
    actor_name: str
    created_at: UTC


class StudentDashboard(BaseModel):
    groups_count: int
    classes_count: int
    pending_tasks: int
    upcoming_deadlines: list[DeadlineItem]
    recent_announcements: list[AnnouncementOut]
    recent_activity: list[ActivityItem]


class StudentClass(BaseModel):
    class_id: int
    name: str
    academic_year: str
    year_level: str
    section: str | None
    teacher_name: str
    group_id: int
    group_name: str


class GroupProgress(BaseModel):
    group_id: int
    group_name: str
    class_id: int
    class_name: str
    project_title: str
    member_count: int
    tasks_total: int
    tasks_done: int  # approved or finalized
    latest_version: int | None
    latest_status: str | None
    latest_grade: float | None


class TeacherDashboard(BaseModel):
    classes_count: int
    groups_count: int
    pending_enrollments: int
    pending_evaluations: int
    recent_submissions: list[ProjectSubmissionOut]
    recent_announcements: list[AnnouncementOut]
    group_progress: list[GroupProgress]
