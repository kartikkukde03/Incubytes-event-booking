import logging

from sqlalchemy import inspect, text
import pytest

from app.database import (
    create_db_engine,
    create_tables,
    get_database_url,
    get_db,
    normalize_database_url,
    verify_database_connection,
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


def test_verify_database_connection_logs_success(tmp_path, monkeypatch, caplog):
    db_file = tmp_path / "verify_ok.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")

    with caplog.at_level(logging.INFO):
        verify_database_connection()

    assert any("database connection successful" in rec.message.lower() for rec in caplog.records)


def test_verify_database_connection_logs_error_and_raises_on_failure(
    tmp_path,
    monkeypatch,
    caplog,
):
    missing_dir = tmp_path / "does_not_exist" / "bad.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{missing_dir}")

    with caplog.at_level(logging.ERROR):
        with pytest.raises(Exception):
            verify_database_connection()

    assert any("database connection failed" in rec.message.lower() for rec in caplog.records)


def test_create_tables_migrates_legacy_v1_events_schema_to_v2(tmp_path, monkeypatch):
    db_file = tmp_path / "legacy_v1.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")
    engine = create_db_engine(f"sqlite:///{db_file}")
    with engine.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE users (id INTEGER PRIMARY KEY, name VARCHAR(100), email VARCHAR(255), hashed_password VARCHAR(255), role VARCHAR(20), created_at DATETIME)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE events (id INTEGER PRIMARY KEY, event_code VARCHAR(50), name VARCHAR(200), venue VARCHAR(200), category VARCHAR(50), event_datetime DATETIME, ticket_price FLOAT, seats_available INTEGER, created_at DATETIME)"
            )
        )
        conn.execute(
            text(
                "CREATE TABLE bookings (id INTEGER PRIMARY KEY, user_id INTEGER, event_id INTEGER, tickets INTEGER, total_price FLOAT, booked_at DATETIME, status VARCHAR(20))"
            )
        )
    engine.dispose()

    create_tables()

    new_engine = create_db_engine(f"sqlite:///{db_file}")
    inspector = inspect(new_engine)
    table_names = set(inspector.get_table_names())
    assert {"users", "venues", "events", "bookings", "promo_codes"}.issubset(table_names)
    event_cols = {col["name"] for col in inspector.get_columns("events")}
    assert {"ticket_code", "venue_id", "ticket_price_inr", "total_tickets", "booked_tickets"}.issubset(event_cols)
    new_engine.dispose()
