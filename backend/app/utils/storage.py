import os
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile, status

from app.core.config import settings

ALLOWED_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".ppt", ".pptx", ".xls", ".xlsx", ".txt", ".md", ".csv",
    ".png", ".jpg", ".jpeg", ".gif", ".zip", ".json", ".sql", ".py", ".js", ".java",
    ".c", ".cpp", ".html", ".css",
}


def _root() -> Path:
    root = Path(settings.UPLOAD_DIR)
    root.mkdir(parents=True, exist_ok=True)
    return root


def path_of(key: str) -> Path:
    return _root() / key


async def save_upload(file: UploadFile) -> tuple[str, str, int]:
    """Validate and store an upload under a random key. Returns (key, original_name, size)."""
    name = os.path.basename((file.filename or "").replace("\\", "/")).strip()
    if not name or Path(name).suffix.lower() not in ALLOWED_EXTENSIONS:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "This file type is not allowed")
    key, size, limit = uuid.uuid4().hex, 0, settings.MAX_UPLOAD_MB * 1024 * 1024
    dest = path_of(key)
    try:
        with open(dest, "wb") as out:
            while chunk := await file.read(1024 * 1024):
                size += len(chunk)
                if size > limit:
                    raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE,
                                        f"File is larger than {settings.MAX_UPLOAD_MB} MB")
                out.write(chunk)
        if size == 0:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "The file is empty")
    except BaseException:
        dest.unlink(missing_ok=True)
        raise
    return key, name[:255], size


def delete(key: str):
    path_of(key).unlink(missing_ok=True)
