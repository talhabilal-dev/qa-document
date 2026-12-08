from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from document_qa.db import get_db
from document_qa.rate_limit import limiter
from document_qa.schemas.chat import ChatRequest, ChatResponse
from document_qa.services.chat import answer_question

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("", response_model=ChatResponse)
@limiter.limit("20/minute")
def ask_question(
    payload: ChatRequest,
    request: Request,
    response: Response,
    session: Session = Depends(get_db),
) -> ChatResponse:
    return ChatResponse(answer=answer_question(session, payload.question))
