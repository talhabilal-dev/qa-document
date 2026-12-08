from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    HTTPException,
    Request,
    Response,
    UploadFile,
    status,
)
from sqlalchemy.orm import Session

from document_qa.db import get_db
from document_qa.errors import (
    DocumentTooLargeError,
    DuplicateDocumentError,
    EmptyDocumentError,
    InvalidDocumentTypeError,
)
from document_qa.models.documents import Document
from document_qa.rate_limit import limiter
from document_qa.schemas.document_detail import DocumentDetail, DocumentSummary
from document_qa.schemas.documents import DocumentCreated
from document_qa.services.document_detail import document_detail, document_summaries
from document_qa.services.documents import create_document
from document_qa.services.processing import embed_document, process_document

router = APIRouter(
    prefix="/documents", tags=["documents"], max_body_size=15 * 1024 * 1024
)


@router.get("", response_model=list[DocumentSummary])
@limiter.limit("60/minute")
def list_documents(
    request: Request,
    response: Response,
    session: Session = Depends(get_db),
) -> list[DocumentSummary]:
    return document_summaries(session)


@router.get("/{document_id}", response_model=DocumentDetail)
@limiter.limit("60/minute")
def get_document(
    document_id: int,
    request: Request,
    response: Response,
    session: Session = Depends(get_db),
) -> DocumentDetail:
    document = session.get(Document, document_id)
    if document is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found",
        )
    return document_detail(session, document)


@router.post("", response_model=DocumentCreated, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def upload_document(
    file: UploadFile,
    background_tasks: BackgroundTasks,
    request: Request,
    response: Response,
    session: Session = Depends(get_db),
) -> DocumentCreated:
    try:
        document, mime_type, extension, size = create_document(file, session)
    except EmptyDocumentError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document is empty",
        )
    except DocumentTooLargeError:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="Document must be smaller than 10MB",
        )
    except InvalidDocumentTypeError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Document must be a PDF or a PNG, JPG, JPEG, WEBP image",
        )
    except DuplicateDocumentError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Document already exists",
        )

    background_tasks.add_task(process_document, document.id)
    background_tasks.add_task(embed_document, document.id)

    return DocumentCreated(
        id=document.id,
        original_name=document.original_name,
        assigned_name=document.assigned_name,
        mime_type=mime_type,
        extension=extension,
        size=size,
        status=document.status,
    )
