from collections.abc import Generator
from datetime import timedelta

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from jose import jwt as jose_jwt
import pytest
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import User
from app.security import JWT_ALGORITHM, create_access_token, hash_password


@pytest.fixture()
def auth_client(db_session: Session) -> Generator[TestClient, None, None]:
    """Build a minimal FastAPI app with test routes wired to auth dependencies."""
    test_app = FastAPI()

    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    test_app.dependency_overrides[get_db] = override_get_db

    @test_app.get("/protected")
    def protected_route(current_user: User = Depends(get_current_user)):
        return {
            "id": current_user.id,
            "email": current_user.email,
            "role": current_user.role,
        }

    @test_app.get("/admin-only")
    def admin_route(admin_user: User = Depends(require_admin)):
        return {"message": "admin access granted", "admin_id": admin_user.id}

    with TestClient(test_app) as test_client:
        yield test_client


def create_test_user(
    db_session: Session,
    email: str = "user@example.com",
    role: str = "user",
) -> User:
    user = User(
        name="Test User",
        email=email,
        hashed_password=hash_password("strongpassword123"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_protected_route_allows_valid_jwt(auth_client: TestClient, db_session: Session):
    user = create_test_user(db_session, email="alice@example.com", role="user")
    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})

    response = auth_client.get(
        "/protected",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "id": user.id,
        "email": "alice@example.com",
        "role": "user",
    }


def test_protected_route_rejects_missing_token(auth_client: TestClient):
    response = auth_client.get("/protected")

    assert response.status_code == 401


def test_protected_route_rejects_malformed_token(auth_client: TestClient):
    response = auth_client.get(
        "/protected",
        headers={"Authorization": "Bearer not-a-valid-jwt"},
    )

    assert response.status_code == 401


def test_protected_route_rejects_wrong_signature_token(
    auth_client: TestClient,
    db_session: Session,
):
    user = create_test_user(db_session, email="alice@example.com")
    forged_token = jose_jwt.encode(
        {"sub": str(user.id), "role": "user"},
        "completely-wrong-secret-key",
        algorithm=JWT_ALGORITHM,
    )

    response = auth_client.get(
        "/protected",
        headers={"Authorization": f"Bearer {forged_token}"},
    )

    assert response.status_code == 401


def test_protected_route_rejects_expired_token(
    auth_client: TestClient,
    db_session: Session,
):
    user = create_test_user(db_session, email="alice@example.com")
    expired_token = create_access_token(
        {"sub": str(user.id), "email": user.email, "role": user.role},
        expires_delta=timedelta(minutes=-5),
    )

    response = auth_client.get(
        "/protected",
        headers={"Authorization": f"Bearer {expired_token}"},
    )

    assert response.status_code == 401


def test_protected_route_rejects_token_for_nonexistent_user(auth_client: TestClient):
    orphan_token = create_access_token({"sub": "999999", "role": "user"})

    response = auth_client.get(
        "/protected",
        headers={"Authorization": f"Bearer {orphan_token}"},
    )

    assert response.status_code == 401


def test_admin_route_rejects_standard_user_with_403(
    auth_client: TestClient,
    db_session: Session,
):
    user = create_test_user(db_session, email="regular@example.com", role="user")
    token = create_access_token({"sub": str(user.id), "role": "user"})

    response = auth_client.get(
        "/admin-only",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_admin_route_rejects_missing_token_with_401(auth_client: TestClient):
    response = auth_client.get("/admin-only")

    assert response.status_code == 401


def test_admin_route_allows_admin_user(auth_client: TestClient, db_session: Session):
    admin = create_test_user(db_session, email="admin@example.com", role="admin")
    token = create_access_token({"sub": str(admin.id), "role": "admin"})

    response = auth_client.get(
        "/admin-only",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json() == {
        "message": "admin access granted",
        "admin_id": admin.id,
    }
