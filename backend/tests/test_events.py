from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Booking, Event, User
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


# --- GET /api/events/search ---


def test_search_events_requires_authentication(client):
    response = client.get("/api/events/search", params={"name": "Tech"})

    assert response.status_code == 401


def test_search_events_by_name_and_venue_case_insensitive(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(
        db_session,
        event_code="EVT-S1",
        name="Indie Rock Night",
        venue="Mumbai Arena",
        category="concert",
        days_offset=5,
        ticket_price=900.0,
    )
    _seed_event(
        db_session,
        event_code="EVT-S2",
        name="Python Conference",
        venue="Bengaluru Tech Park",
        category="conference",
        days_offset=8,
        ticket_price=1500.0,
    )

    by_name = client.get("/api/events/search", params={"name": "rock"}, headers=user_headers)
    assert by_name.status_code == 200
    assert [e["event_code"] for e in by_name.json()] == ["EVT-S1"]

    by_venue = client.get("/api/events/search", params={"venue": "bengaluru"}, headers=user_headers)
    assert by_venue.status_code == 200
    assert [e["event_code"] for e in by_venue.json()] == ["EVT-S2"]


def test_search_events_by_category(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(db_session, event_code="EVT-C1", name="Derby Match", category="sports", days_offset=4)
    _seed_event(db_session, event_code="EVT-C2", name="Hamlet", category="theatre", days_offset=6)

    response = client.get("/api/events/search", params={"category": "SPORTS"}, headers=user_headers)

    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["EVT-C1"]


def test_search_events_by_date_range(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(db_session, event_code="EVT-D1", name="Soon Event", days_offset=2)
    _seed_event(db_session, event_code="EVT-D2", name="Mid Event", days_offset=10)
    _seed_event(db_session, event_code="EVT-D3", name="Far Event", days_offset=30)

    now = datetime.now(timezone.utc)
    start_date = (now + timedelta(days=5)).isoformat()
    end_date = (now + timedelta(days=15)).isoformat()

    response = client.get(
        "/api/events/search",
        params={"start_date": start_date, "end_date": end_date},
        headers=user_headers,
    )

    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["EVT-D2"]


def test_search_events_by_price_range_and_combined_filters(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(
        db_session,
        event_code="EVT-P1",
        name="Budget Jazz",
        category="concert",
        ticket_price=300.0,
        days_offset=3,
    )
    _seed_event(
        db_session,
        event_code="EVT-P2",
        name="VIP Concert",
        category="concert",
        ticket_price=2500.0,
        days_offset=4,
    )
    _seed_event(
        db_session,
        event_code="EVT-P3",
        name="Mid Theatre",
        category="theatre",
        ticket_price=700.0,
        days_offset=5,
    )

    response = client.get(
        "/api/events/search",
        params={"category": "concert", "min_price": 200, "max_price": 1000},
        headers=user_headers,
    )

    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["EVT-P1"]


def test_search_events_excludes_past_events(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_event(db_session, event_code="EVT-OLD", name="Jazz Past", category="concert", days_offset=-3)
    _seed_event(db_session, event_code="EVT-NEW", name="Jazz Future", category="concert", days_offset=3)

    response = client.get("/api/events/search", params={"name": "Jazz"}, headers=user_headers)

    assert response.status_code == 200
    assert [e["event_code"] for e in response.json()] == ["EVT-NEW"]


# --- PUT /api/events/{id} ---


def test_update_event_as_admin_succeeds(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    event = _seed_event(db_session, event_code="EVT-U1", name="Old Name", ticket_price=400.0)
    new_time = _future_iso(14)

    response = client.put(
        f"/api/events/{event.id}",
        json={
            "event_code": "EVT-U1-NEW",
            "name": "Updated Name",
            "venue": "New Venue",
            "category": "theatre",
            "event_datetime": new_time,
            "ticket_price": 650.0,
            "seats_available": 200,
        },
        headers=admin_headers,
    )

    assert response.status_code == 200
    data = response.json()
    assert data["id"] == event.id
    assert data["event_code"] == "EVT-U1-NEW"
    assert data["name"] == "Updated Name"
    assert data["venue"] == "New Venue"
    assert data["category"] == "theatre"
    assert data["ticket_price"] == 650.0
    assert data["seats_available"] == 200


def test_update_event_keeping_own_event_code_succeeds(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    event = _seed_event(db_session, event_code="EVT-SAME", name="Original")

    response = client.put(
        f"/api/events/{event.id}",
        json={
            "event_code": "EVT-SAME",
            "name": "Renamed Event",
            "venue": event.venue,
            "category": event.category,
            "event_datetime": _future_iso(10),
            "ticket_price": 550.0,
            "seats_available": 90,
        },
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Renamed Event"
    assert response.json()["event_code"] == "EVT-SAME"


def test_update_event_rejects_duplicate_event_code(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    _seed_event(db_session, event_code="EVT-FIRST", name="First")
    second = _seed_event(db_session, event_code="EVT-SECOND", name="Second")

    response = client.put(
        f"/api/events/{second.id}",
        json={
            "event_code": "evt-first",
            "name": "Second Updated",
            "venue": second.venue,
            "category": second.category,
            "event_datetime": _future_iso(10),
            "ticket_price": 500.0,
            "seats_available": 100,
        },
        headers=admin_headers,
    )

    assert response.status_code == 409
    assert "event code" in response.json()["detail"].lower()


def test_update_event_forbidden_for_standard_user(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    event = _seed_event(db_session, event_code="EVT-U2", name="Protected Event")

    response = client.put(
        f"/api/events/{event.id}",
        json={
            "event_code": "EVT-U2",
            "name": "Hacked",
            "venue": event.venue,
            "category": event.category,
            "event_datetime": _future_iso(10),
            "ticket_price": 1.0,
            "seats_available": 1,
        },
        headers=user_headers,
    )

    assert response.status_code == 403


def test_update_event_requires_authentication(client, db_session: Session):
    event = _seed_event(db_session, event_code="EVT-U3", name="Protected Event")

    response = client.put(
        f"/api/events/{event.id}",
        json={
            "event_code": "EVT-U3",
            "name": "Unauth",
            "venue": event.venue,
            "category": event.category,
            "event_datetime": _future_iso(10),
            "ticket_price": 100.0,
            "seats_available": 10,
        },
    )

    assert response.status_code == 401


def test_update_nonexistent_event_returns_404(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")

    response = client.put(
        "/api/events/99999",
        json={
            "event_code": "EVT-404",
            "name": "Missing",
            "venue": "Nowhere",
            "category": "concert",
            "event_datetime": _future_iso(10),
            "ticket_price": 100.0,
            "seats_available": 10,
        },
        headers=admin_headers,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


# --- DELETE /api/events/{id} ---


def test_delete_event_as_admin_succeeds(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    event = _seed_event(db_session, event_code="EVT-DEL", name="To Delete")

    response = client.delete(f"/api/events/{event.id}", headers=admin_headers)

    assert response.status_code == 200
    deleted = db_session.execute(
        select(Event).where(Event.id == event.id)
    ).scalar_one_or_none()
    assert deleted is None


def test_delete_event_forbidden_for_standard_user(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    event = _seed_event(db_session, event_code="EVT-DEL2", name="Protected")

    response = client.delete(f"/api/events/{event.id}", headers=user_headers)

    assert response.status_code == 403


def test_delete_event_requires_authentication(client, db_session: Session):
    event = _seed_event(db_session, event_code="EVT-DEL3", name="Protected")

    response = client.delete(f"/api/events/{event.id}")

    assert response.status_code == 401


def test_delete_nonexistent_event_returns_404(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")

    response = client.delete("/api/events/99999", headers=admin_headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_delete_event_with_existing_bookings_returns_conflict(
    client,
    db_session: Session,
):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    user_headers = _make_auth_header(db_session, "buyer@example.com", "user")
    event = _seed_event(db_session, event_code="EVT-BOOKED", name="Booked Concert")

    book_res = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers=user_headers,
    )
    assert book_res.status_code == 201

    response = client.delete(f"/api/events/{event.id}", headers=admin_headers)

    assert response.status_code == 409
    assert "bookings" in response.json()["detail"].lower()
    still_exists = db_session.execute(
        select(Event).where(Event.id == event.id)
    ).scalar_one_or_none()
    assert still_exists is not None


# --- POST /api/events/{id}/add-seats ---


def test_add_seats_as_admin_succeeds(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    event = _seed_event(
        db_session,
        event_code="EVT-SEAT1",
        name="Concert",
        seats_available=100,
    )

    response = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 50},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["seats_available"] == 150
    db_session.refresh(event)
    assert event.seats_available == 150


def test_add_seats_requires_authentication(client, db_session: Session):
    event = _seed_event(db_session, event_code="EVT-SEAT2", name="Concert", seats_available=50)

    response = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 25},
    )

    assert response.status_code == 401


def test_add_seats_forbidden_for_standard_user(client, db_session: Session):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    event = _seed_event(db_session, event_code="EVT-SEAT3", name="Concert", seats_available=50)

    response = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 25},
        headers=user_headers,
    )

    assert response.status_code == 403
    db_session.refresh(event)
    assert event.seats_available == 50


def test_add_seats_nonexistent_event_returns_404(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")

    response = client.post(
        "/api/events/99999/add-seats",
        json={"seats": 25},
        headers=admin_headers,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_add_seats_rejects_invalid_seat_counts(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    event = _seed_event(db_session, event_code="EVT-SEAT4", name="Concert", seats_available=50)

    for invalid_value in (0, -10, 2.5, True):
        response = client.post(
            f"/api/events/{event.id}/add-seats",
            json={"seats": invalid_value},
            headers=admin_headers,
        )
        assert response.status_code == 422

    db_session.refresh(event)
    assert event.seats_available == 50
