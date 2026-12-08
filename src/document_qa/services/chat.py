from langchain_core.messages import AIMessage
from sqlalchemy import select
from sqlalchemy.orm import Session

from document_qa.models.chat_usage import ChatUsage
from document_qa.models.document_embeddings import DocumentEmbedding
from document_qa.models.document_pages import DocumentPage
from document_qa.utils import chat, create_embedding

TOP_K = 5
NO_CONTEXT_ANSWER = "I don't know"

PROMPT = """Answer the question using only the following document excerpts.
If the excerpts do not contain the answer, reply exactly: I don't know

Excerpts:
{context}

Question: {question}
Answer:"""


def store_chat_usage(session: Session, message: AIMessage) -> ChatUsage:
    usage = message.usage_metadata or {}
    metadata = message.response_metadata or {}
    token_usage = metadata.get("token_usage") or {}
    input_details = usage.get("input_token_details") or {}
    output_details = usage.get("output_token_details") or {}

    record = ChatUsage(
        model=metadata.get("model_name") or "",
        input_tokens=usage.get("input_tokens") or 0,
        output_tokens=usage.get("output_tokens") or 0,
        total_tokens=usage.get("total_tokens") or 0,
        cached_tokens=input_details.get("cache_read"),
        reasoning_tokens=output_details.get("reasoning"),
        queue_time=token_usage.get("queue_time"),
        prompt_time=token_usage.get("prompt_time"),
        completion_time=token_usage.get("completion_time"),
        total_time=token_usage.get("total_time"),
        finish_reason=metadata.get("finish_reason"),
        service_tier=metadata.get("service_tier"),
        system_fingerprint=metadata.get("system_fingerprint"),
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


def find_pages(session: Session, question: str) -> list[DocumentPage]:
    vector = create_embedding(question)
    return list(
        session.scalars(
            select(DocumentPage)
            .join(DocumentEmbedding, DocumentEmbedding.page_id == DocumentPage.id)
            .order_by(DocumentEmbedding.embedding.cosine_distance(vector))
            .limit(TOP_K)
        )
    )


def build_context(pages: list[DocumentPage]) -> str:
    return "\n\n".join(page.extracted_text or "" for page in pages)


def answer_question(session: Session, question: str) -> str:
    pages = find_pages(session, question)
    context = build_context(pages)
    if not context.strip():
        return NO_CONTEXT_ANSWER
    message = chat(PROMPT.format(context=context, question=question))
    store_chat_usage(session, message)
    return str(message.text).strip()
