import uvicorn

from document_qa.app import app
from document_qa.config import settings


def main() -> None:
    uvicorn.run(
        app,
        host=settings.app_host,
        port=settings.app_port,
        workers=1,
    )


if __name__ == "__main__":
    main()
