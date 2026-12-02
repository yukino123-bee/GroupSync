from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.routers import announcements, assignments, auth, classes, contributions, dashboard, enrollments, evaluations, groups, notifications, project_submissions, submissions, tasks

app = FastAPI(title="GroupSync API")

origins = [o.strip() for o in settings.FRONTEND_URL.split(",") if o.strip()]
allow_all = "*" in origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all else origins,
    allow_credentials=not allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(classes.router)
app.include_router(groups.router)
app.include_router(enrollments.router)
app.include_router(tasks.router)
app.include_router(submissions.router)
app.include_router(contributions.router)
app.include_router(project_submissions.router)
app.include_router(evaluations.router)
app.include_router(announcements.router)
app.include_router(assignments.router)
app.include_router(dashboard.router)
app.include_router(notifications.router)


@app.get("/api/health")
def health(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "ok"}
