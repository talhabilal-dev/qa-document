from datetime import datetime

from pydantic import BaseModel

PREVIEW_LENGTH = 400


class DocumentPageDetail(BaseModel):
    id: int
    page_number: int
    status: str
    text_type: str
    char_count: int
    preview: str
    error: str | None
    embedded: bool
    created_at: datetime
    updated_at: datetime


class DocumentSummary(BaseModel):
    id: int
    original_name: str
    assigned_name: str
    status: str
    size_bytes: int
    page_count: int
    completed_pages: int
    failed_pages: int
    embedded_pages: int
    created_at: datetime
    updated_at: datetime


class DocumentDetail(DocumentSummary):
    mime_type: str
    extension: str
    hash: str
    pages: list[DocumentPageDetail]
