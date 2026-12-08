from pydantic import BaseModel


class DocumentCreated(BaseModel):
    id: int
    original_name: str
    assigned_name: str
    mime_type: str
    extension: str
    size: int
    status: str
