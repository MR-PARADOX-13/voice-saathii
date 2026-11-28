"""Application settings read from environment variables, all with safe defaults."""
import os
from dataclasses import dataclass


@dataclass(frozen=True)
class Settings:
    port: int
    database_url: str
    demo_mode: bool
    cors_origins: list[str]
    default_language: str


def _as_bool(value: str) -> bool:
    return value.strip().lower() in ("1", "true", "yes", "on")


def load_settings() -> Settings:
    origins_raw = os.environ.get("CORS_ORIGINS", "*")
    origins = [o.strip() for o in origins_raw.split(",") if o.strip()]
    return Settings(
        port=int(os.environ.get("PORT", "3000")),
        database_url=os.environ.get(
            "DATABASE_URL",
            "postgresql://voicesaathi:voicesaathi@db:5432/voicesaathi",
        ),
        demo_mode=_as_bool(os.environ.get("DEMO_MODE", "true")),
        cors_origins=origins or ["*"],
        default_language=os.environ.get("DEFAULT_LANGUAGE", "hinglish"),
    )


settings = load_settings()
