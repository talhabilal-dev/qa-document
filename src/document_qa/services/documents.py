import hashlib
from pathlib import Path
from uuid import uuid4

import filetype
from fastapi import UploadFile
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from document_qa.errors import (
    DocumentTooLargeError,
    DuplicateDocumentError,
    EmptyDocumentError,
    InvalidDocumentTypeError,
)
from document_qa.models.documents import Document, DocumentStatus

MAX_SIZE = 10 * 1024 * 1024
HEADER_SIZE = 8192
CHUNK_SIZE = 1024 * 1024
UPLOAD_DIR = Path("uploads")
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
}


def validate_size(size: int) -> None:
    if size == 0:
        raise EmptyDocumentError()
    if size >= MAX_SIZE:
        raise DocumentTooLargeError()


def validate_type(header: bytes) -> tuple[str, str]:
    kind = filetype.guess(header)
    if kind is None or kind.mime not in ALLOWED_MIME_TYPES:
        raise InvalidDocumentTypeError()
    return kind.mime, kind.extension


def read_header(upload: UploadFile) -> bytes:
    header = upload.file.read(HEADER_SIZE)
    upload.file.seek(0)
    return header


def validate_document(upload: UploadFile) -> tuple[str, str, int]:
    size = upload.size or 0
    validate_size(size)
    mime_type, extension = validate_type(read_header(upload))
    return mime_type, extension, size


def save_file(upload: UploadFile, destination: Path) -> str:
    hasher = hashlib.sha256()
    with destination.open("wb") as output:
        while chunk := upload.file.read(CHUNK_SIZE):
            hasher.update(chunk)
            output.write(chunk)
    upload.file.seek(0)
    return hasher.hexdigest()


def insert_document(
    session: Session,
    original_name: str,
    assigned_name: str,
    digest: str,
    path: str,
) -> Document:
    document = Document(
        original_name=original_name,
        assigned_name=assigned_name,
        hash=digest,
        path=path,
        status=DocumentStatus.PENDING.value,
    )
    session.add(document)
    try:
        session.commit()
    except IntegrityError:
        session.rollback()
        raise DuplicateDocumentError()
    session.refresh(document)
    return document


def create_document(
    upload: UploadFile, session: Session
) -> tuple[Document, str, str, int]:
    mime_type, extension, size = validate_document(upload)
    assigned_name = f"{uuid4().hex}.{extension}"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    destination = UPLOAD_DIR / assigned_name
    digest = save_file(upload, destination)
    try:
        document = insert_document(
            session, upload.filename or "", assigned_name, digest, str(destination)
        )
    except DuplicateDocumentError:
        destination.unlink(missing_ok=True)
        raise
    return document, mime_type, extension, size
