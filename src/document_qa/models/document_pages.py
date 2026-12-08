import enum
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from document_qa.db import Base


class PageStatus(enum.StrEnum):
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class TextType(enum.StrEnum):
    OCR = "ocr"
    SIMPLE = "simple"


class DocumentPage(Base):
    __tablename__ = "document_pages"
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'processing', 'completed', 'failed')",
            name="ck_document_pages_status",
        ),
        CheckConstraint(
            "text_type IN ('ocr', 'simple')",
            name="ck_document_pages_text_type",
        ),
        UniqueConstraint(
            "document_id", "page_number", name="uq_document_pages_document_page"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    document_id: Mapped[int] = mapped_column(
        ForeignKey("documents.id", ondelete="CASCADE")
    )
    hash: Mapped[str] = mapped_column(String(64), unique=True)
    page_number: Mapped[int] = mapped_column(Integer)
    status: Mapped[str] = mapped_column(
        String(32),
        default=PageStatus.PENDING.value,
        server_default=PageStatus.PENDING.value,
    )
    text_type: Mapped[str] = mapped_column(
        String(16),
        default=TextType.SIMPLE.value,
        server_default=TextType.SIMPLE.value,
    )
    extracted_text: Mapped[str | None] = mapped_column(Text)
    error: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )
