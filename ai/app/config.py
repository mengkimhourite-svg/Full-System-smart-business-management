from pydantic_settings import BaseSettings
from dotenv import load_dotenv

load_dotenv()


class Settings(BaseSettings):
    service_host: str = "0.0.0.0"
    service_port: int = 8001

    db_host: str = "127.0.0.1"
    db_port: int = 3308
    db_name: str = "smart_business"
    db_user: str = "root"
    db_password: str = ""

    openai_api_key: str = ""
    openai_model: str = "gpt-4o-mini"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()
