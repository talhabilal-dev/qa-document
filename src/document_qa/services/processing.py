import hashlib
import logging
from pathlib import Path

import pdfplumber
from pdfplumber.page import Page as PdfPage
from sqlalchemy import select

from document_qa.db import SessionLocal
from document_qa.models.document_embeddings import DocumentEmbedding
from document_qa.models.document_pages import DocumentPage, PageStatus, TextType
from document_qa.models.documents import Document, DocumentStatus
from document_qa.utils import create_embedding, ocr_image, ocr_page

logger = logging.getLogger(__name__)


def page_hash(document_hash: str, page_number: int) -> str:
    return hashlib.sha256(f"{document_hash}:{page_number}".encode()).hexdigest()


def build_page(
    document: Document,
    page_number: int,
    status: str,
    text_type: str,
    text: str | None,
    error: str | None,
) -> DocumentPage:
    return DocumentPage(
        document_id=document.id,
        hash=page_hash(document.hash, page_number),
        page_number=page_number,
        status=status,
        text_type=text_type,
        extracted_text=text,
        error=error,
    )


def process_pdf_page(document: Document, page: PdfPage) -> DocumentPage:
    number = page.page_number
    try:
        text = page.extract_text() or ""
        text_type = TextType.SIMPLE.value
        if not text.strip():
            text = ocr_page(document.path, number)
            text_type = TextType.OCR.value
        return build_page(
            document, number, PageStatus.COMPLETED.value, text_type, text, None
        )
    except Exception as exc:
        return build_page(
            document,
            number,
            PageStatus.FAILED.value,
            TextType.SIMPLE.value,
            None,
            str(exc),
        )


def process_pdf(document: Document) -> list[DocumentPage]:
    with pdfplumber.open(document.path) as pdf:
        return [process_pdf_page(document, page) for page in pdf.pages]


def process_image(document: Document) -> DocumentPage:
    try:
        text = ocr_image(document.path)
        return build_page(
            document, 1, PageStatus.COMPLETED.value, TextType.OCR.value, text, None
        )
    except Exception as exc:
        return build_page(
            document, 1, PageStatus.FAILED.value, TextType.OCR.value, None, str(exc)
        )


def build_pages(document: Document) -> list[DocumentPage]:
    if Path(document.path).suffix.lower() == ".pdf":
        return process_pdf(document)
    return [process_image(document)]


def final_status(pages: list[DocumentPage]) -> str:
    failed = sum(page.status == PageStatus.FAILED.value for page in pages)
    if failed == 0:
        return DocumentStatus.COMPLETED.value
    if failed == len(pages):
        return DocumentStatus.FAILED.value
    return DocumentStatus.PARTIAL_COMPLETED.value


def process_document(document_id: int) -> None:
    with SessionLocal() as session:
        document = session.get(Document, document_id)
        if document is None:
            return
        document.status = DocumentStatus.PROCESSING.value
        session.commit()
        try:
            pages = build_pages(document)
        except Exception:
            document.status = DocumentStatus.FAILED.value
            session.commit()
            return
        session.add_all(pages)
        document.status = final_status(pages)
        session.commit()


def embed_document(document_id: int) -> None:
    with SessionLocal() as session:
        pages = session.scalars(
            select(DocumentPage)
            .where(
                DocumentPage.document_id == document_id,
                DocumentPage.status == PageStatus.COMPLETED.value,
            )
            .order_by(DocumentPage.page_number)
        ).all()
        if not pages:
            return
        embedded = set(
            session.scalars(
                select(DocumentEmbedding.page_id).where(
                    DocumentEmbedding.page_id.in_([page.id for page in pages])
                )
            )
        )
        for page in pages:
            if not page.extracted_text or not page.extracted_text.strip():
                continue
            if page.id in embedded:
                continue
            try:
                vector = create_embedding(page.extracted_text)
            except Exception:
                logger.exception("Embedding failed for page %s", page.id)
                continue
            session.add(DocumentEmbedding(page_id=page.id, embedding=vector))
            session.commit()
