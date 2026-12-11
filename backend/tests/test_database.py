from sqlalchemy import text
import pytest

from app.database import (
    create_db_engine,
    get_database_url,
    get_db,
    normalize_database_url,
)


def test_normalize_database_url_converts_postgres_scheme():
    raw_url = "postgres://user:secret@db.example.supabase.co:5432/postgres"

    normalized = normalize_database_url(raw_url)

    assert normalized == "postgresql://user:secret@db.example.supabase.co:5432/postgres"


def test_normalize_database_url_keeps_postgresql_scheme():
    raw_url = "postgresql://user:secret@db.example.supabase.co:5432/postgres?sslmode=require"

    normalized = normalize_database_url(raw_url)

    assert normalized == raw_url


def test_get_database_url_raises_when_missing(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(ValueError, match="DATABASE_URL"):
        get_database_url()


def test_get_database_url_reads_and_normalizes_env(monkeypatch):
    monkeypatch.setenv(
        "DATABASE_URL",
        "postgres://user:secret@db.example.supabase.co:5432/postgres",
    )

    assert get_database_url() == (
        "postgresql://user:secret@db.example.supabase.co:5432/postgres"
    )


def test_create_db_engine_supports_postgresql_dialect():
    engine = create_db_engine(
        "postgresql://user:secret@db.example.supabase.co:5432/postgres?sslmode=require"
    )

    assert engine.dialect.name == "postgresql"
    engine.dispose()


def test_get_db_yields_working_session_and_closes(tmp_path, monkeypatch):
    db_file = tmp_path / "test.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")

    db_generator = get_db()
    session = next(db_generator)

    # Verify the session can execute a query against the database
    result = session.execute(text("SELECT 1")).scalar()
    assert result == 1

    # Closing the generator triggers the finally block (session.close())
    db_generator.close()
    session.get_bind().dispose()
