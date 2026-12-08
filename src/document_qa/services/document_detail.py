from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from document_qa.models.document_embeddings import DocumentEmbedding
from document_qa.models.document_pages import DocumentPage, PageStatus
from document_qa.models.documents import Document
from document_qa.schemas.document_detail import (
    PREVIEW_LENGTH,
    DocumentDetail,
    DocumentPageDetail,
    DocumentSummary,
)

MIME_TYPES = {
    "pdf": "application/pdf",
    "png": "image/png",
    "jpg": "image/jpeg",
    "jpeg": "image/jpeg",
    "webp": "image/webp",
}


def file_size(path: str) -> int:
    return Path(path).stat().st_size if Path(path).is_file() else 0


def extension_of(document: Document) -> str:
    return Path(document.assigned_name).suffix.lstrip(".").lower()


def page_counts(session: Session, document_id: int) -> tuple[int, int, int, int]:
    rows = session.execute(
        select(DocumentPage.status, func.count())
        .where(DocumentPage.document_id == document_id)
        .group_by(DocumentPage.status)
    ).all()
    counts = dict(rows)
    total = sum(counts.values())
    completed = counts.get(PageStatus.COMPLETED.value, 0)
    failed = counts.get(PageStatus.FAILED.value, 0)
    embedded = (
        session.scalar(
            select(func.count())
            .select_from(DocumentEmbedding)
            .join(DocumentPage, DocumentEmbedding.page_id == DocumentPage.id)
            .where(DocumentPage.document_id == document_id)
        )
        or 0
    )
    return total, completed, failed, embedded


def to_summary(session: Session, document: Document) -> DocumentSummary:
    total, completed, failed, embedded = page_counts(session, document.id)
    return DocumentSummary(
        id=document.id,
        original_name=document.original_name,
        assigned_name=document.assigned_name,
        status=document.status,
        size_bytes=file_size(document.path),
        page_count=total,
        completed_pages=completed,
        failed_pages=failed,
        embedded_pages=embedded,
        created_at=document.created_at,
        updated_at=document.updated_at,
    )


def to_page_detail(page: DocumentPage, embedded_ids: set[int]) -> DocumentPageDetail:
    text = page.extracted_text or ""
    return DocumentPageDetail(
        id=page.id,
        page_number=page.page_number,
        status=page.status,
        text_type=page.text_type,
        char_count=len(text),
        preview=text[:PREVIEW_LENGTH],
        error=page.error,
        embedded=page.id in embedded_ids,
        created_at=page.created_at,
        updated_at=page.updated_at,
    )


def document_detail(session: Session, document: Document) -> DocumentDetail:
    summary = to_summary(session, document)
    pages = session.scalars(
        select(DocumentPage)
        .where(DocumentPage.document_id == document.id)
        .order_by(DocumentPage.page_number)
    ).all()
    embedded_ids = set(
        session.scalars(
            select(DocumentEmbedding.page_id).where(
                DocumentEmbedding.page_id.in_([page.id for page in pages])
            )
        )
    )
    extension = extension_of(document)
    return DocumentDetail(
        **summary.model_dump(),
        mime_type=MIME_TYPES.get(extension, "application/octet-stream"),
        extension=extension,
        hash=document.hash,
        pages=[to_page_detail(page, embedded_ids) for page in pages],
    )


def document_summaries(session: Session) -> list[DocumentSummary]:
    documents = session.scalars(select(Document).order_by(Document.id.desc())).all()
    return [to_summary(session, document) for document in documents]
