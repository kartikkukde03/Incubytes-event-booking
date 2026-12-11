from datetime import date
import os

from dotenv import load_dotenv
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.database import create_tables, get_engine
from app.models import Event, PromoCode, User, Venue
from app.schemas import normalize_and_validate_email, normalize_non_blank
from app.security import hash_password

load_dotenv()

INDIAN_VENUES = [
    {
        "name": "DY Patil Stadium",
        "city": "Mumbai",
        "venue_type": "Open-Air Stadium",
    },
    {
        "name": "NCPA Tata Theatre",
        "city": "Mumbai",
        "venue_type": "Performing Arts Auditorium",
    },
    {
        "name": "Jio World Convention Centre",
        "city": "Mumbai",
        "venue_type": "Exhibition & Summit Hall",
    },
    {
        "name": "Jawaharlal Nehru Indoor Stadium",
        "city": "New Delhi",
        "venue_type": "Multi-Purpose Arena",
    },
    {
        "name": "Suresh Bhat Auditorium",
        "city": "Nagpur",
        "venue_type": "Cultural Auditorium",
    },
]

INDIAN_EVENTS = [
    {
        "ticket_code": "DDJ-0032",
        "title": "Diljit Dosanjh",
        "subtitle": "Dil-Luminati India Tour",
        "category": "Concert",
        "venue_name": "DY Patil Stadium",
        "event_date": date(2026, 12, 18),
        "event_time": "08:00 PM",
        "ticket_price_inr": 3499,
        "total_tickets": 120,
        "booked_tickets": 84,
        "is_featured": True,
        "banner_tag": "HEADLINER // FILLING FAST",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "SM-0108",
        "title": "Seedhe Maut — Lunch Break Live",
        "subtitle": "National Underground Rap Tour",
        "category": "Concert",
        "venue_name": "Jawaharlal Nehru Indoor Stadium",
        "event_date": date(2026, 12, 20),
        "event_time": "07:30 PM",
        "ticket_price_inr": 1499,
        "total_tickets": 200,
        "booked_tickets": 142,
        "is_featured": False,
        "banner_tag": "NEW DELHI // HIGH DEMAND",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "AS-0412",
        "title": "Arijit Singh — Symphony Night",
        "subtitle": "Grand Philharmonic Acoustic Ensemble",
        "category": "Concert",
        "venue_name": "DY Patil Stadium",
        "event_date": date(2026, 12, 26),
        "event_time": "07:00 PM",
        "ticket_price_inr": 2999,
        "total_tickets": 150,
        "booked_tickets": 118,
        "is_featured": False,
        "banner_tag": "MUMBAI // ORCHESTRAL EDITION",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "ZK-0209",
        "title": "Zakir Khan — Tathastu Live",
        "subtitle": "Stand-Up Storytelling Special",
        "category": "Comedy",
        "venue_name": "NCPA Tata Theatre",
        "event_date": date(2026, 12, 27),
        "event_time": "08:00 PM",
        "ticket_price_inr": 1299,
        "total_tickets": 100,
        "booked_tickets": 89,
        "is_featured": False,
        "banner_tag": "FINAL FEW TICKETS",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "AI-2026",
        "title": "India AI & Systems Summit 2026",
        "subtitle": "Keynotes on Sovereign AI, Agents & Distributed Systems",
        "category": "Conference",
        "venue_name": "Jio World Convention Centre",
        "event_date": date(2027, 1, 9),
        "event_time": "09:30 AM",
        "ticket_price_inr": 1999,
        "total_tickets": 250,
        "booked_tickets": 175,
        "is_featured": False,
        "banner_tag": "TECH SUMMIT // MUMBAI",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "PKL-077",
        "title": "Pro Kabaddi: U Mumba vs Puneri Paltan",
        "subtitle": "Maharashtra Derby Prime-Time Clash",
        "category": "Sports",
        "venue_name": "Jawaharlal Nehru Indoor Stadium",
        "event_date": date(2027, 1, 14),
        "event_time": "08:00 PM",
        "ticket_price_inr": 799,
        "total_tickets": 300,
        "booked_tickets": 210,
        "is_featured": False,
        "banner_tag": "DERBY NIGHT // ARENA",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "MEA-019",
        "title": "Mughal-e-Azam: The Grand Musical",
        "subtitle": "Broadway-Scale Classical Stage Production",
        "category": "Theatre",
        "venue_name": "NCPA Tata Theatre",
        "event_date": date(2027, 1, 17),
        "event_time": "07:00 PM",
        "ticket_price_inr": 2499,
        "total_tickets": 90,
        "booked_tickets": 64,
        "is_featured": False,
        "banner_tag": "GALA REVIVAL // NCPA",
        "status": "ACTIVE",
    },
    {
        "ticket_code": "AJ-0515",
        "title": "Anuv Jain — Guldasta Acoustic",
        "subtitle": "Intimate Solo Indie Tour",
        "category": "Concert",
        "venue_name": "Suresh Bhat Auditorium",
        "event_date": date(2027, 1, 23),
        "event_time": "07:30 PM",
        "ticket_price_inr": 1799,
        "total_tickets": 110,
        "booked_tickets": 95,
        "is_featured": False,
        "banner_tag": "NAGPUR // ACOUSTIC SET",
        "status": "ACTIVE",
    },
]

PROMO_CODES = [
    {"code": "STAGE10", "discount_percent": 10, "max_discount_inr": 500, "is_active": True},
    {"code": "DESIVIBE", "discount_percent": 15, "max_discount_inr": 750, "is_active": True},
]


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


def seed_indian_catalog(db: Session) -> dict[str, int]:
    """Idempotently seed Indian venues, events, and promo codes."""
    venues_by_name: dict[str, Venue] = {}
    created_venues = 0
    for venue_data in INDIAN_VENUES:
        existing = db.execute(
            select(Venue).where(Venue.name == venue_data["name"])
        ).scalar_one_or_none()
        if existing is None:
            existing = Venue(**venue_data)
            db.add(existing)
            db.flush()
            created_venues += 1
        venues_by_name[existing.name] = existing

    created_events = 0
    for event_data in INDIAN_EVENTS:
        existing_event = db.execute(
            select(Event).where(Event.ticket_code == event_data["ticket_code"])
        ).scalar_one_or_none()
        if existing_event is None:
            venue = venues_by_name[event_data["venue_name"]]
            payload = {k: v for k, v in event_data.items() if k != "venue_name"}
            db.add(Event(venue_id=venue.id, **payload))
            created_events += 1

    created_promos = 0
    for promo_data in PROMO_CODES:
        existing_promo = db.execute(
            select(PromoCode).where(PromoCode.code == promo_data["code"])
        ).scalar_one_or_none()
        if existing_promo is None:
            db.add(PromoCode(**promo_data))
            created_promos += 1

    db.commit()
    return {
        "venues_created": created_venues,
        "events_created": created_events,
        "promos_created": created_promos,
    }


def main() -> None:
    create_tables()
    session_factory = sessionmaker(autocommit=False, autoflush=False, bind=get_engine())
    with session_factory() as db:
        summary = seed_indian_catalog(db)
        print(
            "Seeded Indian catalog: "
            f"{summary['venues_created']} venues, "
            f"{summary['events_created']} events, "
            f"{summary['promos_created']} promo codes"
        )
        if os.getenv("ADMIN_EMAIL", "").strip() and os.getenv("ADMIN_PASSWORD", "").strip():
            admin = seed_admin_from_env(db)
            print(f"Admin user ready: {admin.email} (id={admin.id})")


if __name__ == "__main__":
    main()
