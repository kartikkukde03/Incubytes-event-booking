from datetime import datetime, timedelta, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Booking, Event, User
from app.security import create_access_token, hash_password


def _create_user_with_headers(
    db_session: Session,
    email: str = "user@example.com",
    role: str = "user",
) -> tuple[User, dict[str, str]]:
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
    return user, {"Authorization": f"Bearer {token}"}


def _seed_event(
    db_session: Session,
    *,
    event_code: str = "EVT-BK1",
    name: str = "Live Concert",
    days_offset: int = 5,
    ticket_price: float = 450.0,
    seats_available: int = 10,
) -> Event:
    event = Event(
        event_code=event_code,
        name=name,
        venue="City Arena",
        category="concert",
        event_datetime=datetime.now(timezone.utc) + timedelta(days=days_offset),
        ticket_price=ticket_price,
        seats_available=seats_available,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_book_tickets_success_decrements_seats_and_stores_booking(
    client,
    db_session: Session,
):
    user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, ticket_price=450.0, seats_available=10)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=headers,
    )

    assert response.status_code == 201
    data = response.json()
    assert isinstance(data["id"], int)
    assert data["user_id"] == user.id
    assert data["event_id"] == event.id
    assert data["tickets"] == 3
    assert data["total_price"] == 1350.0
    assert data["status"] == "confirmed"
    assert "booked_at" in data

    db_session.refresh(event)
    assert event.seats_available == 7

    booking = db_session.execute(
        select(Booking).where(Booking.id == data["id"])
    ).scalar_one_or_none()
    assert booking is not None
    assert booking.total_price == 1350.0
    assert booking.status == "confirmed"


def test_book_tickets_preserves_price_snapshot_if_event_price_changes_later(
    client,
    db_session: Session,
):
    _user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, event_code="EVT-SNAP", ticket_price=500.0, seats_available=10)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers=headers,
    )
    assert response.status_code == 201
    booking_id = response.json()["id"]

    # Admin raises ticket price after booking was made
    event.ticket_price = 900.0
    db_session.commit()

    booking = db_session.execute(
        select(Booking).where(Booking.id == booking_id)
    ).scalar_one()
    assert booking.total_price == 1000.0


def test_book_tickets_requires_authentication(client, db_session: Session):
    event = _seed_event(db_session, event_code="EVT-AUTH")

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
    )

    assert response.status_code == 401


def test_book_tickets_nonexistent_event_returns_404(client, db_session: Session):
    _user, headers = _create_user_with_headers(db_session)

    response = client.post(
        "/api/events/99999/book",
        json={"tickets": 2},
        headers=headers,
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Event not found"


def test_book_tickets_rejects_past_event_without_changing_seats(
    client,
    db_session: Session,
):
    _user, headers = _create_user_with_headers(db_session)
    past_event = _seed_event(
        db_session,
        event_code="EVT-PAST",
        days_offset=-1,
        seats_available=20,
    )

    response = client.post(
        f"/api/events/{past_event.id}/book",
        json={"tickets": 2},
        headers=headers,
    )

    assert response.status_code == 400
    assert "past" in response.json()["detail"].lower()
    db_session.refresh(past_event)
    assert past_event.seats_available == 20


def test_book_tickets_rejects_more_than_available_seats_without_changing_seats(
    client,
    db_session: Session,
):
    _user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, event_code="EVT-FULL", seats_available=3)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 4},
        headers=headers,
    )

    assert response.status_code == 400
    assert "seats" in response.json()["detail"].lower()
    db_session.refresh(event)
    assert event.seats_available == 3


def test_book_tickets_rejects_invalid_ticket_counts_without_changing_seats(
    client,
    db_session: Session,
):
    _user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, event_code="EVT-INV", seats_available=10)

    for invalid_value in (0, -2, 1.5, 2.0, True):
        response = client.post(
            f"/api/events/{event.id}/book",
            json={"tickets": invalid_value},
            headers=headers,
        )
        assert response.status_code == 422

    db_session.refresh(event)
    assert event.seats_available == 10


# --- GET /api/bookings/me ---


def test_my_bookings_returns_only_current_users_bookings_with_event_details(
    client,
    db_session: Session,
):
    _alice, alice_headers = _create_user_with_headers(db_session, email="alice@example.com")
    _bob, bob_headers = _create_user_with_headers(db_session, email="bob@example.com")

    event_one = _seed_event(db_session, event_code="EVT-M1", name="Tech Conf", ticket_price=300.0)
    event_two = _seed_event(db_session, event_code="EVT-M2", name="Jazz Night", ticket_price=700.0)

    first = client.post(f"/api/events/{event_one.id}/book", json={"tickets": 2}, headers=alice_headers)
    second = client.post(f"/api/events/{event_two.id}/book", json={"tickets": 1}, headers=alice_headers)
    bob_booking = client.post(f"/api/events/{event_one.id}/book", json={"tickets": 3}, headers=bob_headers)
    assert first.status_code == 201
    assert second.status_code == 201
    assert bob_booking.status_code == 201

    response = client.get("/api/bookings/me", headers=alice_headers)

    assert response.status_code == 200
    bookings = response.json()
    assert len(bookings) == 2
    # Ordered newest-first
    assert [b["id"] for b in bookings] == [second.json()["id"], first.json()["id"]]
    assert bookings[0]["total_price"] == 700.0
    assert bookings[0]["event"]["event_code"] == "EVT-M2"
    assert bookings[0]["event"]["name"] == "Jazz Night"
    assert bookings[1]["event"]["event_code"] == "EVT-M1"


def test_my_bookings_returns_empty_list_when_user_has_none(client, db_session: Session):
    _user, headers = _create_user_with_headers(db_session, email="empty@example.com")

    response = client.get("/api/bookings/me", headers=headers)

    assert response.status_code == 200
    assert response.json() == []


def test_my_bookings_requires_authentication(client):
    response = client.get("/api/bookings/me")

    assert response.status_code == 401


# --- POST /api/bookings/{id}/cancel ---


def test_cancel_booking_success_marks_cancelled_and_restores_seats(
    client,
    db_session: Session,
):
    _user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, event_code="EVT-C1", seats_available=10)

    book_res = client.post(f"/api/events/{event.id}/book", json={"tickets": 3}, headers=headers)
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    cancel_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)

    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "cancelled"

    db_session.refresh(event)
    assert event.seats_available == 10

    booking = db_session.execute(
        select(Booking).where(Booking.id == booking_id)
    ).scalar_one()
    assert booking.status == "cancelled"


def test_cancel_booking_requires_authentication(client):
    response = client.post("/api/bookings/1/cancel")

    assert response.status_code == 401


def test_cancel_booking_nonexistent_returns_404(client, db_session: Session):
    _user, headers = _create_user_with_headers(db_session)

    response = client.post("/api/bookings/99999/cancel", headers=headers)

    assert response.status_code == 404
    assert response.json()["detail"] == "Booking not found"


def test_cancel_booking_forbidden_for_other_user_even_admin(
    client,
    db_session: Session,
):
    _alice, alice_headers = _create_user_with_headers(db_session, email="alice@example.com")
    _bob, bob_headers = _create_user_with_headers(db_session, email="bob@example.com")
    _admin, admin_headers = _create_user_with_headers(
        db_session,
        email="admin@example.com",
        role="admin",
    )
    event = _seed_event(db_session, event_code="EVT-C2", seats_available=10)

    book_res = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers=alice_headers,
    )
    booking_id = book_res.json()["id"]

    bob_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=bob_headers)
    admin_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=admin_headers)

    assert bob_res.status_code == 403
    assert admin_res.status_code == 403
    db_session.refresh(event)
    assert event.seats_available == 7


def test_cancel_booking_twice_is_rejected_without_double_restoring_seats(
    client,
    db_session: Session,
):
    _user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, event_code="EVT-C3", seats_available=10)

    book_res = client.post(f"/api/events/{event.id}/book", json={"tickets": 3}, headers=headers)
    booking_id = book_res.json()["id"]

    first_cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)
    assert first_cancel.status_code == 200

    second_cancel = client.post(f"/api/bookings/{booking_id}/cancel", headers=headers)
    assert second_cancel.status_code == 400
    assert "already cancelled" in second_cancel.json()["detail"].lower()

    db_session.refresh(event)
    assert event.seats_available == 10


def test_cancel_booking_after_event_started_is_rejected(client, db_session: Session):
    user, headers = _create_user_with_headers(db_session)
    past_event = _seed_event(
        db_session,
        event_code="EVT-C4",
        days_offset=-1,
        seats_available=5,
    )
    booking = Booking(
        user_id=user.id,
        event_id=past_event.id,
        tickets=2,
        total_price=900.0,
        status="confirmed",
    )
    db_session.add(booking)
    db_session.commit()
    db_session.refresh(booking)

    response = client.post(f"/api/bookings/{booking.id}/cancel", headers=headers)

    assert response.status_code == 400
    assert "started" in response.json()["detail"].lower()
    db_session.refresh(booking)
    db_session.refresh(past_event)
    assert booking.status == "confirmed"
    assert past_event.seats_available == 5
