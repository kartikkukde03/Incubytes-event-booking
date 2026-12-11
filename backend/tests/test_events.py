from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Event, User
from app.security import create_access_token, hash_password


def _make_auth_header(db_session: Session, email: str, role: str) -> dict[str, str]:
    """Create a user with the given role and return a Bearer Authorization header."""
    user = User(
        name="Test User",
        email=email,
        hashed_password=hash_password("strongpassword123"),
        role=role,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)
    token = create_access_token({"sub": str(user.id), "email": user.email, "role": user.role})
    return {"Authorization": f"Bearer {token}"}


def _future_iso(days: int = 7) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def _seed_event(
    db_session: Session,
    *,
    event_code: str,
    name: str,
    venue: str = "Main Hall",
    category: str = "conference",
    days_offset: int = 7,
    ticket_price: float = 500.0,
    seats_available: int = 100,
) -> Event:
    event = Event(
        event_code=event_code,
        name=name,
        venue=venue,
        category=category,
        event_datetime=datetime.now(timezone.utc) + timedelta(days=days_offset),
        ticket_price=ticket_price,
        seats_available=seats_available,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_create_event_as_admin_succeeds(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    payload = {
        "event_code": "EVT-101",
        "name": "Tech Summit 2027",
        "venue": "Bengaluru Convention Center",
        "category": "conference",
        "event_datetime": _future_iso(10),
        "ticket_price": 499.0,
        "seats_available": 150,
    }

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert data["event_code"] == "EVT-101"
    assert data["name"] == "Tech Summit 2027"
    assert data["venue"] == "Bengaluru Convention Center"
    assert data["category"] == "conference"
    assert data["ticket_price"] == 499.0
    assert data["seats_available"] == 150

    saved_event = db_session.execute(
        select(Event).where(Event.event_code == "EVT-101")
    ).scalar_one_or_none()
    assert saved_event is not None


def test_create_event_requires_authentication(client):
    payload = {
        "event_code": "EVT-102",
        "name": "Rock Concert",
        "venue": "City Arena",
        "category": "concert",
        "event_datetime": _future_iso(5),
        "ticket_price": 1200.0,
        "seats_available": 300,
    }

    response = client.post("/api/events", json=payload)

    assert response.status_code == 401


def test_create_event_forbidden_for_standard_user(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    payload = {
        "event_code": "EVT-103",
        "name": "Jazz Night",
        "venue": "Blue Note",
        "category": "concert",
        "event_datetime": _future_iso(5),
        "ticket_price": 800.0,
        "seats_available": 100,
    }

    response = client.post("/api/events", json=payload, headers=user_headers)

    assert response.status_code == 403


def test_create_event_rejects_duplicate_event_code(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    first_payload = {
        "event_code": "EVT-200",
        "name": "First Event",
        "venue": "Main Hall",
        "category": "conference",
        "event_datetime": _future_iso(5),
        "ticket_price": 250.0,
        "seats_available": 50,
    }
    duplicate_payload = {
        "event_code": " evt-200 ",
        "name": "Second Event",
        "venue": "Other Hall",
        "category": "sports",
        "event_datetime": _future_iso(8),
        "ticket_price": 300.0,
        "seats_available": 75,
    }

    first_response = client.post("/api/events", json=first_payload, headers=admin_headers)
    assert first_response.status_code == 201

    duplicate_response = client.post("/api/events", json=duplicate_payload, headers=admin_headers)
    assert duplicate_response.status_code == 409
    assert "event code" in duplicate_response.json()["detail"].lower()


def test_create_event_rejects_negative_price_or_seats(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    payload = {
        "event_code": "EVT-300",
        "name": "Invalid Event",
        "venue": "Stadium",
        "category": "sports",
        "event_datetime": _future_iso(5),
        "ticket_price": -10.0,
        "seats_available": -5,
    }

    response = client.post("/api/events", json=payload, headers=admin_headers)

    assert response.status_code == 422


def test_create_event_rejects_missing_required_fields(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")

    response = client.post(
        "/api/events",
        json={"event_code": "EVT-400", "name": "Incomplete"},
        headers=admin_headers,
    )

    assert response.status_code == 422


def test_list_upcoming_events_returns_only_future_events_ordered(
    client,
    db_session: Session,
):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(db_session, event_code="EVT-PAST", name="Past Expo", days_offset=-2)
    _seed_event(db_session, event_code="EVT-LATER", name="Later Concert", days_offset=10)
    _seed_event(db_session, event_code="EVT-SOON", name="Soon Conference", days_offset=2)

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    events = response.json()
    assert [e["event_code"] for e in events] == ["EVT-SOON", "EVT-LATER"]


def test_list_events_requires_authentication(client):
    response = client.get("/api/events")

    assert response.status_code == 401


def test_list_events_returns_empty_list_when_none_upcoming(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(db_session, event_code="EVT-OLD", name="Old Show", days_offset=-1)

    response = client.get("/api/events", headers=user_headers)

    assert response.status_code == 200
    assert response.json() == []


def test_list_events_accessible_by_admin(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    _seed_event(db_session, event_code="EVT-UP", name="Upcoming Play", days_offset=3)

    response = client.get("/api/events", headers=admin_headers)

    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["EVT-UP"]
