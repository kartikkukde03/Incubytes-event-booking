import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Event, PromoCode, User, Venue
from app.security import hash_password, verify_password
from app.seed import ensure_admin_user, seed_admin_from_env, seed_indian_catalog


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


def test_seed_indian_catalog_creates_venues_events_and_promos_idempotently(
    db_session: Session,
):
    seed_indian_catalog(db_session)
    # Run twice to guarantee idempotency
    seed_indian_catalog(db_session)

    venues = db_session.execute(select(Venue)).scalars().all()
    events = db_session.execute(select(Event)).scalars().all()
    promos = db_session.execute(select(PromoCode)).scalars().all()

    assert len(venues) == 5
    assert len(events) == 8
    assert len(promos) == 2

    diljit = db_session.execute(
        select(Event).where(Event.ticket_code == "DDJ-0032")
    ).scalar_one()
    assert diljit.title == "Diljit Dosanjh"
    assert diljit.ticket_price_inr == 3499
    assert diljit.total_tickets == 120
    assert diljit.booked_tickets == 84
    assert diljit.is_featured is True
    assert diljit.venue.name == "DY Patil Stadium"
    assert diljit.venue.city == "Mumbai"

    stage10 = db_session.execute(
        select(PromoCode).where(PromoCode.code == "STAGE10")
    ).scalar_one()
    assert stage10.discount_percent == 10
    assert stage10.max_discount_inr == 500
    assert stage10.is_active is True

    desivibe = db_session.execute(
        select(PromoCode).where(PromoCode.code == "DESIVIBE")
    ).scalar_one()
    assert desivibe.discount_percent == 15
    assert desivibe.max_discount_inr == 750
