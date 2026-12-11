import logging

from fastapi.testclient import TestClient
from sqlalchemy import inspect

from app.database import get_engine
from app.main import app

client = TestClient(app)


def test_health_check_returns_healthy():
    # Act: send a GET request to the /health endpoint
    response = client.get("/health")

    # Assert: expect HTTP 200 OK and {"status": "healthy"}
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_app_startup_logs_database_connection_and_creates_tables(tmp_path, monkeypatch, caplog):
    db_file = tmp_path / "startup.db"
    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file}")

    with caplog.at_level(logging.INFO):
        with TestClient(app) as startup_client:
            response = startup_client.get("/health")
            assert response.status_code == 200

    assert any("database connection successful" in rec.message.lower() for rec in caplog.records)
    table_names = inspect(get_engine()).get_table_names()
    assert "users" in table_names
    assert "events" in table_names
    get_engine().dispose()


def test_cors_allows_frontend_origin():
    response = client.options(
        "/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"
