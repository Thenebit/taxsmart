"""Secure file upload service."""
import os, uuid, mimetypes
from pathlib import Path
from fastapi import UploadFile, HTTPException
from app.core.config import settings
import structlog

logger = structlog.get_logger()

# Allowed MIME types
SAFE_MIME_TYPES = {
    "application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-excel", "text/csv", "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "video/mp4", "video/webm", "text/plain",
}

# File signatures (magic bytes) for extra security
MAGIC_BYTES = {
    b'%PDF': 'application/pdf',
    b'\xff\xd8\xff': 'image/jpeg',
    b'\x89PNG': 'image/png',
    b'GIF8': 'image/gif',
    b'PK\x03\x04': 'application/zip',  # xlsx, docx are zip-based
}

def detect_mime(content: bytes) -> str:
    """Detect MIME type from file header bytes."""
    for magic, mime in MAGIC_BYTES.items():
        if content[:len(magic)] == magic:
            return mime
    return 'application/octet-stream'


async def save_upload(file: UploadFile, subfolder: str = "uploads") -> str:
    """Securely save an uploaded file with validation."""
    content = await file.read()

    # Size check
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(400, f"File too large. Max {settings.MAX_UPLOAD_SIZE_MB}MB")

    # Extension check
    original_name = os.path.basename(file.filename or "upload")
    ext = Path(original_name).suffix.lower()
    if ext not in settings.ALLOWED_FILE_EXTENSIONS:
        raise HTTPException(400, f"File extension not allowed: {ext}")

    # MIME check via content-type header (basic validation)
    content_type = file.content_type or mimetypes.guess_type(original_name)[0] or ""
    # For zip-based formats (xlsx, docx), check extension since they share magic bytes
    if ext in ['.xlsx', '.xls', '.docx', '.doc']:
        pass  # Allow these office formats
    elif content_type and content_type not in SAFE_MIME_TYPES:
        # Try detecting from magic bytes
        detected = detect_mime(content)
        if detected not in SAFE_MIME_TYPES and detected == 'application/octet-stream':
            raise HTTPException(400, f"File type not allowed")

    # Generate secure filename
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    save_dir = Path(settings.UPLOAD_DIR) / subfolder
    save_dir.mkdir(parents=True, exist_ok=True)

    save_path = save_dir / safe_filename
    with open(save_path, "wb") as f:
        f.write(content)

    logger.info("file_uploaded", filename=safe_filename, size=len(content))
    return str(Path(subfolder) / safe_filename)


async def delete_upload(relative_path: str):
    """Safely delete an uploaded file."""
    if not relative_path:
        return
    full_path = Path(settings.UPLOAD_DIR) / relative_path
    try:
        full_path.resolve().relative_to(Path(settings.UPLOAD_DIR).resolve())
    except ValueError:
        raise HTTPException(400, "Invalid file path")
    if full_path.exists():
        full_path.unlink()
        logger.info("file_deleted", path=relative_path)
