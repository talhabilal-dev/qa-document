from datetime import datetime

from pydantic import BaseModel


class FileStats(BaseModel):
    total: int
    succeeded: int
    partial: int
    failed: int
    in_progress: int


class PageStats(BaseModel):
    total: int
    text: int
    ocr: int
    failed: int


class ChatStats(BaseModel):
    calls: int
    input_tokens: int
    output_tokens: int
    total_tokens: int
    avg_seconds: float | None


class RecentDocument(BaseModel):
    id: int
    original_name: str
    status: str
    created_at: datetime


class RecentChat(BaseModel):
    id: int
    model: str
    total_tokens: int
    finish_reason: str | None
    created_at: datetime


class UsageStats(BaseModel):
    files: FileStats
    pages: PageStats
    chat: ChatStats
    recent_documents: list[RecentDocument]
    recent_chats: list[RecentChat]
