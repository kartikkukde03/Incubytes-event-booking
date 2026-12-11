import os

from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.database import create_tables, get_engine
from app.models import User
from app.schemas import normalize_and_validate_email, normalize_non_blank
from app.security import hash_password

load_dotenv()


def ensure_admin_user(
    db: Session,
    *,
    name: str,
    email: str,
    password: str,
) -> User:
    """Create an admin user or promote/update an existing user with the same email."""
    clean_name = normalize_non_blank(name)
    clean_email = normalize_and_validate_email(email)
    if len(password) < 8:
        raise ValueError("Admin password must be at least 8 characters")

    user = db.execute(
        select(User).where(User.email == clean_email)
    ).scalar_one_or_none()

    if user is None:
        user = User(
            name=clean_name,
            email=clean_email,
            hashed_password=hash_password(password),
            role="admin",
        )
        db.add(user)
    else:
        user.name = clean_name
        user.hashed_password = hash_password(password)
        user.role = "admin"

    db.commit()
    db.refresh(user)
    return user


def seed_admin_from_env(db: Session) -> User:
    """Seed an admin account using ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_NAME."""
    email = os.getenv("ADMIN_EMAIL", "").strip()
    if not email:
        raise ValueError("ADMIN_EMAIL environment variable is not set")

    password = os.getenv("ADMIN_PASSWORD", "")
    if not password.strip():
        raise ValueError("ADMIN_PASSWORD environment variable is not set")

    name = os.getenv("ADMIN_NAME", "Admin")
    return ensure_admin_user(db, name=name, email=email, password=password)


def main() -> None:
    create_tables()
    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=get_engine())
    with session_factory() as db:
        admin = seed_admin_from_env(db)
        print(f"Admin user ready: {admin.email} (id={admin.id})")


if __name__ == "__main__":
    main()
