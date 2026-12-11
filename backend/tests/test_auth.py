from jose import jwt as jose_jwt
import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User
from app.security import JWT_ALGORITHM, get_jwt_secret_key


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


def test_register_password_exceeding_72_utf8_bytes_returns_422(client):
    payload = {
        "name": "Bob",
        "email": "bob@example.com",
        "password": "🔑" * 20,  # 20 characters, 80 UTF-8 bytes
    }

    response = client.post("/api/auth/register", json=payload)

    assert response.status_code == 422


def test_login_success_returns_jwt_token(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "strongpassword123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "alice@example.com",
            "password": "strongpassword123",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["token_type"] == "bearer"
    assert isinstance(data["access_token"], str)
    assert len(data["access_token"].split(".")) == 3
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["role"] == "user"
    assert "hashed_password" not in data["user"]

    claims = jose_jwt.decode(
        data["access_token"],
        get_jwt_secret_key(),
        algorithms=[JWT_ALGORITHM],
    )
    assert claims["sub"] == str(data["user"]["id"])
    assert claims["role"] == "user"
    assert "exp" in claims


def test_login_wrong_password_returns_401(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "strongpassword123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "alice@example.com",
            "password": "wrongpassword",
        },
    )

    assert response.status_code == 401
    assert "invalid" in response.json()["detail"].lower()


def test_login_nonexistent_email_returns_401(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "nobody@example.com",
            "password": "strongpassword123",
        },
    )

    assert response.status_code == 401
    assert "invalid" in response.json()["detail"].lower()


def test_login_email_is_case_insensitive_and_trimmed(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "strongpassword123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "  ALICE@Example.com  ",
            "password": "strongpassword123",
        },
    )

    assert response.status_code == 200
    assert "access_token" in response.json()


def test_login_missing_password_returns_422(client):
    response = client.post(
        "/api/auth/login",
        json={"email": "alice@example.com"},
    )

    assert response.status_code == 422


def test_login_overlong_password_returns_401(client):
    client.post(
        "/api/auth/register",
        json={
            "name": "Alice",
            "email": "alice@example.com",
            "password": "strongpassword123",
        },
    )

    response = client.post(
        "/api/auth/login",
        json={
            "email": "alice@example.com",
            "password": "x" * 80,
        },
    )

    assert response.status_code == 401


def test_get_jwt_secret_key_raises_when_missing(monkeypatch):
    monkeypatch.delenv("JWT_SECRET_KEY", raising=False)

    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        get_jwt_secret_key()


def test_get_jwt_secret_key_raises_when_blank(monkeypatch):
    monkeypatch.setenv("JWT_SECRET_KEY", "   ")

    with pytest.raises(ValueError, match="JWT_SECRET_KEY"):
        get_jwt_secret_key()


def test_get_jwt_secret_key_returns_configured_secret(monkeypatch):
    monkeypatch.setenv("JWT_SECRET_KEY", "test-only-secret-value")

    assert get_jwt_secret_key() == "test-only-secret-value"
