from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: SecretStr
    groq_api_key: SecretStr
    openai_api_key: SecretStr
    app_host: str = "127.0.0.1"
    app_port: int = 8000


settings = Settings()
