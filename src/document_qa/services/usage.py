from sqlalchemy import func, select
from sqlalchemy.orm import Session

from document_qa.models.chat_usage import ChatUsage
from document_qa.models.document_pages import DocumentPage
from document_qa.models.documents import Document, DocumentStatus
from document_qa.schemas.usage import (
    ChatStats,
    FileStats,
    PageStats,
    RecentChat,
    RecentDocument,
    UsageStats,
)

RECENT_LIMIT = 8


def file_stats(session: Session) -> FileStats:
    counts = dict(
        session.execute(
            select(Document.status, func.count()).group_by(Document.status)
        ).all()
    )
    succeeded = counts.get(DocumentStatus.COMPLETED.value, 0)
    partial = counts.get(DocumentStatus.PARTIAL_COMPLETED.value, 0)
    failed = counts.get(DocumentStatus.FAILED.value, 0)
    in_progress = counts.get(DocumentStatus.PENDING.value, 0) + counts.get(
        DocumentStatus.PROCESSING.value, 0
    )
    return FileStats(
        total=succeeded + partial + failed + in_progress,
        succeeded=succeeded,
        partial=partial,
        failed=failed,
        in_progress=in_progress,
    )


def page_stats(session: Session) -> PageStats:
    total = session.scalar(select(func.count()).select_from(DocumentPage)) or 0
    failed = (
        session.scalar(
            select(func.count())
            .select_from(DocumentPage)
            .where(DocumentPage.status == "failed")
        )
        or 0
    )
    ocr = (
        session.scalar(
            select(func.count())
            .select_from(DocumentPage)
            .where(DocumentPage.text_type == "ocr")
        )
        or 0
    )
    return PageStats(total=total, text=total - ocr, ocr=ocr, failed=failed)


def chat_stats(session: Session) -> ChatStats:
    row = session.execute(
        select(
            func.count(),
            func.coalesce(func.sum(ChatUsage.input_tokens), 0),
            func.coalesce(func.sum(ChatUsage.output_tokens), 0),
            func.coalesce(func.sum(ChatUsage.total_tokens), 0),
            func.avg(ChatUsage.total_time),
        ).select_from(ChatUsage)
    ).one()
    return ChatStats(
        calls=row[0],
        input_tokens=row[1],
        output_tokens=row[2],
        total_tokens=row[3],
        avg_seconds=round(row[4], 3) if row[4] is not None else None,
    )


def recent_documents(session: Session) -> list[RecentDocument]:
    rows = session.scalars(
        select(Document).order_by(Document.id.desc()).limit(RECENT_LIMIT)
    ).all()
    return [
        RecentDocument(
            id=document.id,
            original_name=document.original_name,
            status=document.status,
            created_at=document.created_at,
        )
        for document in rows
    ]


def recent_chats(session: Session) -> list[RecentChat]:
    rows = session.scalars(
        select(ChatUsage).order_by(ChatUsage.id.desc()).limit(RECENT_LIMIT)
    ).all()
    return [
        RecentChat(
            id=usage.id,
            model=usage.model,
            total_tokens=usage.total_tokens,
            finish_reason=usage.finish_reason,
            created_at=usage.created_at,
        )
        for usage in rows
    ]


def usage_stats(session: Session) -> UsageStats:
    return UsageStats(
        files=file_stats(session),
        pages=page_stats(session),
        chat=chat_stats(session),
        recent_documents=recent_documents(session),
        recent_chats=recent_chats(session),
    )
