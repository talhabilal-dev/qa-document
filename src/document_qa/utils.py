from pathlib import Path

import pdfplumber
import pytesseract
from langchain_core.messages import AIMessage
from langchain_groq import ChatGroq
from langchain_openai import OpenAIEmbeddings
from PIL import Image

from document_qa.config import settings

EMBEDDING_MODEL = "text-embedding-3-small"
GROQ_MODEL = "openai/gpt-oss-120b"
OCR_RESOLUTION = 300


def create_embedding(text: str) -> list[float]:
    embeddings = OpenAIEmbeddings(
        model=EMBEDDING_MODEL,
        api_key=settings.openai_api_key,
    )
    return embeddings.embed_query(text)


def chat(prompt: str) -> AIMessage:
    llm = ChatGroq(model=GROQ_MODEL, api_key=settings.groq_api_key)
    return llm.invoke(prompt)


def extract_pdf_text(path: str | Path) -> str:
    with pdfplumber.open(path) as pdf:
        texts = (page.extract_text() or "" for page in pdf.pages)
        return "\n".join(texts)


def ocr_page(path: str | Path, page_number: int) -> str:
    with pdfplumber.open(path) as pdf:
        image = pdf.pages[page_number - 1].to_image(
            resolution=OCR_RESOLUTION
        ).original
    return pytesseract.image_to_string(image)


def ocr_image(path: str | Path) -> str:
    with Image.open(path) as image:
        return pytesseract.image_to_string(image)
