from datetime import date, datetime, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Booking, Event, PromoCode, User, Venue
from app.security import create_access_token, hash_password


def _create_user_with_headers(
    db_session: Session,
    email: str = "user@example.com",
    role: str = "user",
) -> tuple[User, dict[str, str]]:
    user = User(
        name="Aman Sharma",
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
    ticket_code: str = "DDJ-0032",
    title: str = "Diljit Dosanjh",
    days_offset: int = 7,
    ticket_price_inr: int = 3499,
    total_tickets: int = 10,
    booked_tickets: int = 0,
    status: str = "ACTIVE",
) -> Event:
    venue = db_session.execute(
        select(Venue).where(Venue.name == "DY Patil Stadium")
    ).scalar_one_or_none()
    if venue is None:
        venue = Venue(name="DY Patil Stadium", city="Mumbai", venue_type="Open-Air Stadium")
        db_session.add(venue)
        db_session.flush()

    event = Event(
        ticket_code=ticket_code,
        title=title,
        subtitle="India Tour",
        category="Concert",
        venue_id=venue.id,
        event_date=date.today() + timedelta(days=days_offset),
        event_time="08:00 PM",
        ticket_price_inr=ticket_price_inr,
        total_tickets=total_tickets,
        booked_tickets=booked_tickets,
        is_featured=True,
        banner_tag="HEADLINER",
        status=status,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def _seed_promo(
    db_session: Session,
    *,
    code: str = "STAGE10",
    discount_percent: int = 10,
    max_discount_inr: int = 500,
    is_active: bool = True,
) -> PromoCode:
    promo = PromoCode(
        code=code,
        discount_percent=discount_percent,
        max_discount_inr=max_discount_inr,
        is_active=is_active,
    )
    db_session.add(promo)
    db_session.commit()
    db_session.refresh(promo)
    return promo


def test_validate_promo_code_endpoint(client, db_session: Session):
    _, headers = _create_user_with_headers(db_session)
    _seed_promo(db_session, code="STAGE10", discount_percent=10, max_discount_inr=500)
    _seed_promo(db_session, code="OLD50", discount_percent=50, max_discount_inr=1000, is_active=False)

    res = client.get("/api/promo-codes/stage10", headers=headers)
    assert res.status_code == 200
    assert res.json() == {
        "code": "STAGE10",
        "discount_percent": 10,
        "max_discount_inr": 500,
        "is_active": True,
    }

    assert client.get("/api/promo-codes/OLD50", headers=headers).status_code == 404
    assert client.get("/api/promo-codes/MISSING", headers=headers).status_code == 404


def test_book_tickets_with_promo_and_zero_fee_calculates_exact_inr_totals(
    client,
    db_session: Session,
):
    user, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, ticket_price_inr=2000, total_tickets=10, booked_tickets=0)
    _seed_promo(db_session, code="STAGE10", discount_percent=10, max_discount_inr=500)

    # 3 * 2000 = 6000 subtotal; 10% = 600 capped at max 500 discount; 0 fee; total = 5500
    response = client.post(
        "/api/bookings",
        json={"event_id": event.id, "quantity": 3, "promo_code": "stage10"},
        headers=headers,
    )

    assert response.status_code == 201
    data = response.json()
    assert data["booking_ref"].startswith("SP-IND-")
    assert data["user_id"] == user.id
    assert data["event_id"] == event.id
    assert data["quantity"] == 3
    assert data["unit_price_inr"] == 2000
    assert data["promo_code_applied"] == "STAGE10"
    assert data["discount_inr"] == 500
    assert data["convenience_fee_inr"] == 0
    assert data["total_paid_inr"] == 5500
    assert data["available_tickets"] == 7
    assert data["status"] == "CONFIRMED"

    db_session.refresh(event)
    assert event.booked_tickets == 3
    assert event.available_tickets == 7


def test_book_tickets_via_event_route_supports_more_than_ten_and_exact_total(
    client,
    db_session: Session,
):
    _, headers = _create_user_with_headers(db_session, email="bulk@example.com")
    event = _seed_event(db_session, ticket_code="BLK-12", ticket_price_inr=500, total_tickets=20)

    res = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 12},
        headers=headers,
    )
    assert res.status_code == 201
    data = res.json()
    assert data["quantity"] == 12
    assert data["convenience_fee_inr"] == 0
    assert data["total_paid_inr"] == 6000
    assert data["available_tickets"] == 8

    for bad_qty in (0, -1, 1.5, True):
        bad = client.post(
            f"/api/events/{event.id}/book",
            json={"tickets": bad_qty},
            headers=headers,
        )
        assert bad.status_code == 422


def test_book_tickets_marks_sold_out_when_last_ticket_booked_and_blocks_oversell(
    client,
    db_session: Session,
):
    _, headers = _create_user_with_headers(db_session)
    event = _seed_event(db_session, ticket_price_inr=1000, total_tickets=5, booked_tickets=2)

    # Exceeds remaining 3 tickets
    over = client.post(
        "/api/bookings",
        json={"event_id": event.id, "quantity": 4},
        headers=headers,
    )
    assert over.status_code == 400
    assert "not enough tickets" in over.json()["detail"].lower()

    # Book exact remaining 3 tickets
    ok = client.post(
        "/api/bookings",
        json={"event_id": event.id, "quantity": 3},
        headers=headers,
    )
    assert ok.status_code == 201
    assert ok.json()["available_tickets"] == 0

    db_session.refresh(event)
    assert event.booked_tickets == 5
    assert event.status == "SOLD_OUT"


def test_book_tickets_validates_positive_integer_and_rejects_past_or_invalid_promo(
    client,
    db_session: Session,
):
    _, headers = _create_user_with_headers(db_session)
    future_event = _seed_event(db_session, ticket_code="FUT-1", total_tickets=50)
    past_event = _seed_event(db_session, ticket_code="PST-1", days_offset=-1, total_tickets=50)

    for bad_qty in (0, -1, 1.5, True):
        res = client.post(
            "/api/bookings",
            json={"event_id": future_event.id, "quantity": bad_qty},
            headers=headers,
        )
        assert res.status_code == 422

    bulk_res = client.post(
        "/api/bookings",
        json={"event_id": future_event.id, "quantity": 11},
        headers=headers,
    )
    assert bulk_res.status_code == 201
    assert bulk_res.json()["available_tickets"] == 39

    past_res = client.post(
        "/api/bookings",
        json={"event_id": past_event.id, "quantity": 2},
        headers=headers,
    )
    assert past_res.status_code == 400

    bad_promo = client.post(
        "/api/bookings",
        json={"event_id": future_event.id, "quantity": 2, "promo_code": "FAKE99"},
        headers=headers,
    )
    assert bad_promo.status_code == 400


def test_my_bookings_and_cancel_booking_restores_tickets_and_status(
    client,
    db_session: Session,
):
    _alice, alice_headers = _create_user_with_headers(db_session, email="alice@example.com")
    _bob, bob_headers = _create_user_with_headers(db_session, email="bob@example.com")
    event = _seed_event(db_session, ticket_price_inr=1000, total_tickets=4, booked_tickets=0)

    book_res = client.post(
        "/api/bookings",
        json={"event_id": event.id, "quantity": 4},
        headers=alice_headers,
    )
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    db_session.refresh(event)
    assert event.status == "SOLD_OUT"
    assert event.available_tickets == 0

    # My bookings includes nested event and venue
    me_res = client.get("/api/bookings/me", headers=alice_headers)
    assert me_res.status_code == 200
    me_list = me_res.json()
    assert len(me_list) == 1
    assert me_list[0]["event"]["ticket_code"] == "DDJ-0032"
    assert me_list[0]["event"]["venue"]["city"] == "Mumbai"

    # Bob cannot cancel Alice's booking
    assert client.post(f"/api/bookings/{booking_id}/cancel", headers=bob_headers).status_code == 403

    # Alice cancels via POST -> restores 4 tickets and reactivates SOLD_OUT -> ACTIVE
    cancel_res = client.post(f"/api/bookings/{booking_id}/cancel", headers=alice_headers)
    assert cancel_res.status_code == 200
    assert cancel_res.json()["status"] == "CANCELLED"
    assert cancel_res.json()["available_tickets"] == 4

    db_session.refresh(event)
    assert event.booked_tickets == 0
    assert event.status == "ACTIVE"

    # Double cancel rejected (both POST and PATCH)
    assert (
        client.post(f"/api/bookings/{booking_id}/cancel", headers=alice_headers).status_code == 400
    )
    assert (
        client.patch(f"/api/bookings/{booking_id}/cancel", headers=alice_headers).status_code == 400
    )

    booking = db_session.execute(select(Booking).where(Booking.id == booking_id)).scalar_one()
    assert booking.status == "CANCELLED"


def test_same_day_past_event_time_blocks_booking_and_cancellation(
    client,
    db_session: Session,
    monkeypatch,
):
    import app.routers.bookings as bookings_router

    _, headers = _create_user_with_headers(db_session, email="timecheck@example.com")
    # Same-day event at 08:00 PM (20:00)
    today_event = _seed_event(
        db_session,
        ticket_code="TIM-01",
        days_offset=0,
        total_tickets=10,
    )

    # At 19:00 local time (before 08:00 PM), booking succeeds
    monkeypatch.setattr(
        bookings_router,
        "current_local_datetime",
        lambda: datetime.combine(date.today(), datetime.min.time()).replace(hour=19, minute=0),
    )
    book_res = client.post(
        f"/api/events/{today_event.id}/book",
        json={"tickets": 2},
        headers=headers,
    )
    assert book_res.status_code == 201
    booking_id = book_res.json()["id"]

    # At 20:30 local time (after 08:00 PM start), both new bookings and cancellations fail
    monkeypatch.setattr(
        bookings_router,
        "current_local_datetime",
        lambda: datetime.combine(date.today(), datetime.min.time()).replace(hour=20, minute=30),
    )
    late_book = client.post(
        f"/api/events/{today_event.id}/book",
        json={"tickets": 1},
        headers=headers,
    )
    assert late_book.status_code == 400

    late_cancel = client.post(
        f"/api/bookings/{booking_id}/cancel",
        headers=headers,
    )
    assert late_cancel.status_code == 400
