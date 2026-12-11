import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User
from app.security import hash_password, verify_password
from app.seed import ensure_admin_user, seed_admin_from_env


def test_ensure_admin_user_creates_new_admin(db_session: Session):
    admin = ensure_admin_user(
        db_session,
        name="Admin User",
        email="  Admin@Example.com ",
        password="adminpassword123",
    )

    assert admin.id is not None
    assert admin.name == "Admin User"
    assert admin.email == "admin@example.com"
    assert admin.role == "admin"
    assert verify_password("adminpassword123", admin.hashed_password)


def test_ensure_admin_user_is_idempotent_and_promotes_existing_user(
    db_session: Session,
):
    existing = User(
        name="Regular User",
        email="member@example.com",
        hashed_password=hash_password("strongpassword123"),
        role="user",
    )
    db_session.add(existing)
    db_session.commit()

    promoted = ensure_admin_user(
        db_session,
        name="Admin Member",
        email="member@example.com",
        password="newadminpassword123",
    )

    users = db_session.execute(
        select(User).where(User.email == "member@example.com")
    ).scalars().all()
    assert len(users) == 1
    assert promoted.id == existing.id
    assert promoted.role == "admin"


def test_seed_admin_from_env_raises_when_missing_credentials(
    db_session: Session,
    monkeypatch,
):
    monkeypatch.delenv("ADMIN_EMAIL", raising=False)
    monkeypatch.delenv("ADMIN_PASSWORD", raising=False)

    with pytest.raises(ValueError, match="ADMIN_EMAIL"):
        seed_admin_from_env(db_session)
