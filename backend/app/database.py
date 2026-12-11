from collections.abc import Generator
import os

from dotenv import load_dotenv
from sqlalchemy import Engine, create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

# Load environment variables from backend/.env if the file exists.
# Does not overwrite variables already set in the environment (safe for tests/CI).
load_dotenv()


class Base(DeclarativeBase):
    """Base class that all SQLAlchemy ORM models will inherit from."""


# Cache engines by URL so production reuses one connection pool per database URL.
_engines: dict[str, Engine] = {}


def normalize_database_url(database_url: str) -> str:
    """Validate DATABASE_URL and convert postgres:// to postgresql:// for SQLAlchemy."""
    cleaned = database_url.strip()
    if not cleaned:
        raise ValueError("DATABASE_URL environment variable is not set")

    if cleaned.startswith("postgres://"):
        return "postgresql://" + cleaned.removeprefix("postgres://")

    return cleaned


def get_database_url() -> str:
    """Read and normalize DATABASE_URL from environment variables."""
    return normalize_database_url(os.getenv("DATABASE_URL", ""))


def create_db_engine(database_url: str) -> Engine:
    """Create a SQLAlchemy Engine configured for PostgreSQL (Supabase) or SQLite."""
    normalized_url = normalize_database_url(database_url)

    if normalized_url.startswith("sqlite"):
        return create_engine(
            normalized_url,
            connect_args={"check_same_thread": False},
        )

    return create_engine(
        normalized_url,
        pool_pre_ping=True,
    )


def get_engine() -> Engine:
    """Return a cached SQLAlchemy Engine for the configured DATABASE_URL."""
    url = get_database_url()
    if url not in _engines:
        _engines[url] = create_db_engine(url)
    return _engines[url]


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that provides a database session per request and closes it."""
    session_factory = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=get_engine(),
    )
    db = session_factory()
    try:
        yield db
    finally:
        db.close()
