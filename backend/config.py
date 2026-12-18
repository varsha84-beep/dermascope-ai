"""Configuration for DermaScope AI backend, private storage, and upload security."""

from __future__ import annotations

import os
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent.parent
IS_VERCEL = bool(os.environ.get("VERCEL") or os.environ.get("VERCEL_ENV"))

if IS_VERCEL:
    _RUNTIME_ROOT = Path("/tmp/dermascope")
    DATABASE_DIR = _RUNTIME_ROOT / "database"
    PRIVATE_STORAGE_DIR = _RUNTIME_ROOT / "private_uploads"
else:
    DATABASE_DIR = BASE_DIR / "database"
    # Non-public directory; never exposed as static web assets
    PRIVATE_STORAGE_DIR = BASE_DIR / "storage" / "private_uploads"

DATABASE_PATH = DATABASE_DIR / "dermascope.db"

MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB strict limit
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}


def ensure_directories() -> None:
    DATABASE_DIR.mkdir(parents=True, exist_ok=True)
    PRIVATE_STORAGE_DIR.mkdir(parents=True, exist_ok=True)
    try:
        os.chmod(PRIVATE_STORAGE_DIR, 0o700)
    except OSError:
        pass
