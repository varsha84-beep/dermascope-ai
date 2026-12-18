"""Secure private upload validation, EXIF stripping, and storage management."""

from __future__ import annotations

import base64
import io
import os
import re
from pathlib import Path
from typing import Iterable, Tuple

import cv2
import numpy as np
from PIL import Image, ImageOps
from werkzeug.datastructures import FileStorage

from backend.config import (
    ALLOWED_EXTENSIONS,
    ALLOWED_PIL_FORMATS,
    MAX_UPLOAD_BYTES,
    PRIVATE_STORAGE_DIR,
    ensure_directories,
)


SAFE_FILENAME_RE = re.compile(r"^[a-f0-9\-]{8,64}_(orig|prep|gradcam)\.png$")


class UploadValidationError(ValueError):
    """Raised when an uploaded image fails security, format, or size checks."""


def validate_and_decode_upload(file_storage: FileStorage) -> np.ndarray:
    """Validate uploaded image bytes, strip EXIF/metadata, and return BGR OpenCV array."""
    if file_storage is None or not file_storage.filename:
        raise UploadValidationError("No image file was provided.")

    ext = Path(file_storage.filename).suffix.lower()
    if ext and ext not in ALLOWED_EXTENSIONS:
        raise UploadValidationError(
            f"Unsupported file extension '{ext}'. Allowed formats: JPEG, PNG, WEBP."
        )

    raw_bytes = file_storage.read(MAX_UPLOAD_BYTES + 1)
    if not raw_bytes:
        raise UploadValidationError("Uploaded file is empty.")
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise UploadValidationError(
            f"File exceeds maximum allowed size of {MAX_UPLOAD_BYTES // (1024 * 1024)} MB."
        )

    # Verify image signature and integrity with Pillow
    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            if img.format not in ALLOWED_PIL_FORMATS:
                raise UploadValidationError(
                    f"Unsupported image format '{img.format}'. Allowed: JPEG, PNG, WEBP."
                )
            img.verify()

        # Re-open after verify(), apply EXIF orientation, and convert to clean RGB
        # which strips all EXIF GPS, device, and personal metadata.
        with Image.open(io.BytesIO(raw_bytes)) as img:
            oriented = ImageOps.exif_transpose(img)
            rgb_clean = oriented.convert("RGB")
            rgb_np = np.array(rgb_clean, dtype=np.uint8)
    except UploadValidationError:
        raise
    except Exception as exc:
        raise UploadValidationError("Uploaded file is corrupted or not a valid image.") from exc

    bgr = cv2.cvtColor(rgb_np, cv2.COLOR_RGB2BGR)
    return bgr


def encode_rgb_to_png_bytes(rgb_array: np.ndarray) -> bytes:
    bgr = cv2.cvtColor(rgb_array, cv2.COLOR_RGB2BGR)
    ok, buf = cv2.imencode(".png", bgr)
    if not ok:
        raise RuntimeError("Failed to encode image to PNG.")
    return buf.tobytes()


def encode_bgr_to_png_bytes(bgr_array: np.ndarray) -> bytes:
    ok, buf = cv2.imencode(".png", bgr_array)
    if not ok:
        raise RuntimeError("Failed to encode image to PNG.")
    return buf.tobytes()


def bytes_to_data_url(png_bytes: bytes) -> str:
    b64 = base64.b64encode(png_bytes).decode("ascii")
    return f"data:image/png;base64,{b64}"


def save_private_png(png_bytes: bytes, filename: str) -> str:
    """Save a stripped PNG into private non-webroot storage with restricted permissions."""
    ensure_directories()
    if not SAFE_FILENAME_RE.match(filename):
        raise ValueError("Invalid internal storage filename.")

    dest = (PRIVATE_STORAGE_DIR / filename).resolve()
    if dest.parent != PRIVATE_STORAGE_DIR.resolve():
        raise ValueError("Path traversal blocked.")

    with open(dest, "wb") as f:
        f.write(png_bytes)
    try:
        os.chmod(dest, 0o600)
    except OSError:
        pass
    return filename


def resolve_private_png(filename: str) -> Path:
    if not SAFE_FILENAME_RE.match(filename):
        raise FileNotFoundError("Invalid image identifier.")
    candidate = (PRIVATE_STORAGE_DIR / filename).resolve()
    if candidate.parent != PRIVATE_STORAGE_DIR.resolve() or not candidate.is_file():
        raise FileNotFoundError("Requested image not found.")
    return candidate


def delete_private_files(filenames: Iterable[str]) -> None:
    for name in filenames:
        if not name or not SAFE_FILENAME_RE.match(name):
            continue
        candidate = (PRIVATE_STORAGE_DIR / name).resolve()
        if candidate.parent == PRIVATE_STORAGE_DIR.resolve() and candidate.is_file():
            try:
                candidate.unlink()
            except OSError:
                pass
