from fastapi import APIRouter, Depends, Request, Response
from sqlalchemy.orm import Session

from document_qa.db import get_db
from document_qa.rate_limit import limiter
from document_qa.schemas.usage import UsageStats
from document_qa.services.usage import usage_stats

router = APIRouter(prefix="/usage", tags=["usage"])


@router.get("", response_model=UsageStats)
@limiter.limit("60/minute")
def get_usage(
    request: Request,
    response: Response,
    session: Session = Depends(get_db),
) -> UsageStats:
    return usage_stats(session)
