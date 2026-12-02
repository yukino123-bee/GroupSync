from contextlib import asynccontextmanager
from pathlib import Path

from alembic import command
from alembic.config import Config
from fastapi import Depends, FastAPI, HTTPException, Request, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.routers import announcements, assignments, auth, classes, contributions, dashboard, enrollments, evaluations, groups, notifications, project_submissions, submissions, tasks


@asynccontextmanager
async def lifespan(_app: FastAPI):
    if settings.ENVIRONMENT.lower() != "test":
        alembic_ini = Path(__file__).resolve().parent.parent / "alembic.ini"
        if alembic_ini.exists():
            command.upgrade(Config(str(alembic_ini)), "head")
    yield


app = FastAPI(
    title="GroupSync API",
    lifespan=lifespan,
    docs_url="/docs" if settings.DOCS_ENABLED else None,
    redoc_url="/redoc" if settings.DOCS_ENABLED else None,
    openapi_url="/openapi.json" if settings.DOCS_ENABLED else None,
)

origins = [o.strip().rstrip("/") for o in settings.FRONTEND_URL.split(",") if o.strip()]
allow_all = "*" in origins
if not allow_all and "https://gsync-silk.vercel.app" not in origins:
    origins.append("https://gsync-silk.vercel.app")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all else origins,
    allow_credentials=not allow_all,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    if request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https":
        response.headers.setdefault("Strict-Transport-Security", "max-age=31536000; includeSubDomains")
    return response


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
    try:
        db.execute(text("SELECT 1"))
        return {"status": "ok"}
    except Exception:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Database unavailable")
