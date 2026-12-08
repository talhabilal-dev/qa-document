from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from slowapi.errors import RateLimitExceeded

from document_qa.api.chat import router as chat_router
from document_qa.api.documents import router as documents_router
from document_qa.api.usage import router as usage_router
from document_qa.db import Base, engine
from document_qa.models.chat_usage import ChatUsage
from document_qa.models.document_embeddings import DocumentEmbedding
from document_qa.models.document_pages import DocumentPage
from document_qa.models.documents import Document
from document_qa.rate_limit import limiter, rate_limit_handler

WEB_DIR = Path(__file__).resolve().parents[2] / "web" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    Base.metadata.create_all(
        bind=engine,
        tables=[
            Document.__table__,
            DocumentPage.__table__,
            DocumentEmbedding.__table__,
            ChatUsage.__table__,
        ],
    )
    yield
    engine.dispose()


app = FastAPI(lifespan=lifespan)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_handler)
app.include_router(documents_router)
app.include_router(chat_router)
app.include_router(usage_router)


app.mount("/assets", StaticFiles(directory=WEB_DIR / "assets"), name="assets")


@app.get("/{path:path}")
def spa(path: str) -> FileResponse:
    return FileResponse(WEB_DIR / "index.html")
