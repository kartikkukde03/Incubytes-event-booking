from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User


def test_register_user_success(client):
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "strongpassword123",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert data["name"] == "Alice"
    assert data["email"] == "alice@example.com"
    assert data["role"] == "user"
    assert "password" not in data
    assert "hashed_password" not in data


def test_register_hashes_password_and_persists_user(client, db_session: Session):
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "strongpassword123",
    }

    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201

    user = db_session.execute(
        select(User).where(User.email == "alice@example.com")
    ).scalar_one_or_none()

    assert user is not None
    assert user.name == "Alice"
    assert user.role == "user"
    assert user.hashed_password != "strongpassword123"


def test_register_duplicate_email_returns_conflict(client):
    payload = {
        "name": "Alice",
        "email": "alice@example.com",
        "password": "strongpassword123",
    }

    first_response = client.post("/api/auth/register", json=payload)
    assert first_response.status_code == 201

    duplicate_response = client.post("/api/auth/register", json=payload)
    assert duplicate_response.status_code == 409
    assert "already registered" in duplicate_response.json()["detail"].lower()


def test_register_ignores_role_escalation_in_payload(client):
    payload = {
        "name": "Eve",
        "email": "eve@example.com",
        "password": "strongpassword123",
        "role": "admin",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_register_invalid_email_returns_422(client):
    payload = {
        "name": "Bob",
        "email": "not-an-email",
        "password": "strongpassword123",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 422


def test_register_short_password_returns_422(client):
    payload = {
        "name": "Bob",
        "email": "bob@example.com",
        "password": "123",
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 422
