from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Event, User, Venue
from app.security import create_access_token, hash_password


def _make_auth_header(db_session: Session, email: str, role: str) -> dict[str, str]:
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


def _future_date(days: int = 7) -> date:
    return date.today() + timedelta(days=days)


def _seed_venue(
    db_session: Session,
    *,
    name: str = "DY Patil Stadium",
    city: str = "Mumbai",
    venue_type: str = "Open-Air Stadium",
) -> Venue:
    venue = Venue(name=name, city=city, venue_type=venue_type)
    db_session.add(venue)
    db_session.commit()
    db_session.refresh(venue)
    return venue


def _seed_event(
    db_session: Session,
    *,
    venue: Venue,
    ticket_code: str,
    title: str,
    subtitle: str = "Live Tour",
    category: str = "Concert",
    days_offset: int = 7,
    ticket_price_inr: int = 1999,
    total_tickets: int = 100,
    booked_tickets: int = 0,
    is_featured: bool = False,
    status: str = "ACTIVE",
) -> Event:
    event = Event(
        ticket_code=ticket_code,
        title=title,
        subtitle=subtitle,
        category=category,
        venue_id=venue.id,
        event_date=_future_date(days_offset),
        event_time="08:00 PM",
        ticket_price_inr=ticket_price_inr,
        total_tickets=total_tickets,
        booked_tickets=booked_tickets,
        is_featured=is_featured,
        banner_tag="LIVE // BOX OFFICE",
        status=status,
    )
    db_session.add(event)
    db_session.commit()
    db_session.refresh(event)
    return event


def test_list_venues_returns_venues_sorted_and_requires_auth(client, db_session: Session):
    assert client.get("/api/venues").status_code == 401

    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    _seed_venue(db_session, name="NCPA Tata Theatre", city="Mumbai", venue_type="Auditorium")
    _seed_venue(db_session, name="DY Patil Stadium", city="Mumbai", venue_type="Stadium")

    res = client.get("/api/venues", headers=user_headers)
    assert res.status_code == 200
    names = [v["name"] for v in res.json()]
    assert names == ["DY Patil Stadium", "NCPA Tata Theatre"]


def test_list_events_returns_feed_with_counts_featured_and_filters(
    client,
    db_session: Session,
):
    user_headers = _make_auth_header(db_session, "user@example.com", "user")
    stadium = _seed_venue(db_session, name="DY Patil Stadium", city="Mumbai")
    theatre = _seed_venue(db_session, name="NCPA Tata Theatre", city="Mumbai")

    _seed_event(
        db_session,
        venue=stadium,
        ticket_code="DDJ-0032",
        title="Diljit Dosanjh",
        category="Concert",
        days_offset=5,
        ticket_price_inr=3499,
        total_tickets=120,
        booked_tickets=84,
        is_featured=True,
    )
    _seed_event(
        db_session,
        venue=theatre,
        ticket_code="ZK-0209",
        title="Zakir Khan Live",
        category="Comedy",
        days_offset=10,
        ticket_price_inr=1299,
        total_tickets=100,
        booked_tickets=89,
    )
    _seed_event(
        db_session,
        venue=theatre,
        ticket_code="OLD-001",
        title="Past Play",
        category="Theatre",
        days_offset=-2,
    )

    res = client.get("/api/events", headers=user_headers)
    assert res.status_code == 200
    body = res.json()
    assert [e["ticket_code"] for e in body["events"]] == ["DDJ-0032", "ZK-0209"]
    assert body["events"][0]["available_tickets"] == 36
    assert body["events"][0]["venue"]["name"] == "DY Patil Stadium"
    assert body["category_counts"] == {"All": 2, "Concert": 1, "Comedy": 1}
    assert body["featured_event"]["ticket_code"] == "DDJ-0032"

    # Search + category + max_price + venue_id + sort
    filtered = client.get(
        "/api/events",
        params={"category": "Comedy", "venue_id": theatre.id, "max_price": 1500},
        headers=user_headers,
    )
    assert filtered.status_code == 200
    f_body = filtered.json()
    assert [e["ticket_code"] for e in f_body["events"]] == ["ZK-0209"]
    # Category counts remain full-catalogue counts for filter pills
    assert f_body["category_counts"] == {"All": 2, "Concert": 1, "Comedy": 1}

    by_search = client.get("/api/events", params={"search": "diljit"}, headers=user_headers)
    assert [e["ticket_code"] for e in by_search.json()["events"]] == ["DDJ-0032"]

    by_price = client.get("/api/events", params={"sort": "price-asc"}, headers=user_headers)
    assert [e["ticket_code"] for e in by_price.json()["events"]] == ["ZK-0209", "DDJ-0032"]


def test_search_events_supports_name_venue_category_date_range_and_price_range(
    client,
    db_session: Session,
):
    user_headers = _make_auth_header(db_session, "search@example.com", "user")
    stadium = _seed_venue(db_session, name="DY Patil Stadium", city="Mumbai")
    hall = _seed_venue(db_session, name="Jio World Convention Centre", city="Bengaluru")

    _seed_event(
        db_session,
        venue=stadium,
        ticket_code="CON-1",
        title="Indie Rock Live",
        category="Concert",
        days_offset=3,
        ticket_price_inr=900,
    )
    _seed_event(
        db_session,
        venue=stadium,
        ticket_code="CON-2",
        title="Symphony Gala",
        category="Concert",
        days_offset=10,
        ticket_price_inr=2500,
    )
    _seed_event(
        db_session,
        venue=hall,
        ticket_code="CONF-1",
        title="AI Systems Summit",
        category="Conference",
        days_offset=20,
        ticket_price_inr=1800,
    )

    # /api/events/search endpoint with date range + price range
    res = client.get(
        "/api/events/search",
        params={
            "start_date": _future_date(5).isoformat(),
            "end_date": _future_date(15).isoformat(),
            "min_price": 2000,
            "max_price": 3000,
        },
        headers=user_headers,
    )
    assert res.status_code == 200
    assert [e["ticket_code"] for e in res.json()["events"]] == ["CON-2"]

    # name + venue text + category filters on /api/events/search
    by_name_venue = client.get(
        "/api/events/search",
        params={"name": "summit", "venue": "Bengaluru", "category": "Conference"},
        headers=user_headers,
    )
    assert by_name_venue.status_code == 200
    assert [e["ticket_code"] for e in by_name_venue.json()["events"]] == ["CONF-1"]


def test_create_event_requires_admin_and_validates_duplicates_and_venue(
    client,
    db_session: Session,
):
    user_headers = _make_auth_header(db_session, "host@example.com", "user")
    admin_headers = _make_auth_header(db_session, "adminhost@example.com", "admin")
    venue = _seed_venue(db_session, name="Suresh Bhat Auditorium", city="Nagpur")

    payload = {
        "ticket_code": "aj-0515",
        "title": "Anuv Jain — Guldasta Acoustic",
        "subtitle": "Intimate Solo Indie Tour",
        "category": "Concert",
        "venue_id": venue.id,
        "event_date": _future_date(12).isoformat(),
        "event_time": "07:30 PM",
        "ticket_price_inr": 1799,
        "total_tickets": 110,
        "is_featured": True,
        "banner_tag": "NAGPUR // ACOUSTIC SET",
    }

    forbidden = client.post("/api/events", json=payload, headers=user_headers)
    assert forbidden.status_code == 403

    res = client.post("/api/events", json=payload, headers=admin_headers)
    assert res.status_code == 201
    created = res.json()
    assert created["ticket_code"] == "AJ-0515"
    assert created["booked_tickets"] == 0
    assert created["available_tickets"] == 110
    assert created["venue"]["city"] == "Nagpur"
    assert created["status"] == "ACTIVE"

    dup = client.post("/api/events", json=payload, headers=admin_headers)
    assert dup.status_code == 409

    bad_venue = client.post(
        "/api/events",
        json={**payload, "ticket_code": "AJ-0516", "venue_id": 99999},
        headers=admin_headers,
    )
    assert bad_venue.status_code == 404


def test_admin_update_add_seats_and_delete_event(client, db_session: Session):
    admin_headers = _make_auth_header(db_session, "admin@example.com", "admin")
    user_headers = _make_auth_header(db_session, "buyer@example.com", "user")
    venue = _seed_venue(db_session)
    event = _seed_event(
        db_session,
        venue=venue,
        ticket_code="EVT-100",
        title="Original Title",
        total_tickets=10,
        booked_tickets=10,
        status="SOLD_OUT",
    )

    # Add seats reactivates SOLD_OUT event
    add_res = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 15},
        headers=admin_headers,
    )
    assert add_res.status_code == 200
    assert add_res.json()["total_tickets"] == 25
    assert add_res.json()["available_tickets"] == 15
    assert add_res.json()["status"] == "ACTIVE"

    # Standard user cannot update or delete
    assert (
        client.delete(f"/api/events/{event.id}", headers=user_headers).status_code == 403
    )

    # Update event
    upd_res = client.put(
        f"/api/events/{event.id}",
        json={
            "ticket_code": "EVT-100",
            "title": "Updated Title",
            "subtitle": "Updated Subtitle",
            "category": "Theatre",
            "venue_id": venue.id,
            "event_date": _future_date(20).isoformat(),
            "event_time": "06:30 PM",
            "ticket_price_inr": 2500,
            "total_tickets": 30,
            "is_featured": False,
            "banner_tag": "GALA",
        },
        headers=admin_headers,
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["title"] == "Updated Title"

    # Booking prevents delete (409)
    book_res = client.post(
        "/api/bookings",
        json={"event_id": event.id, "quantity": 2},
        headers=user_headers,
    )
    assert book_res.status_code == 201
    assert client.delete(f"/api/events/{event.id}", headers=admin_headers).status_code == 409

    # Fresh event without bookings deletes cleanly
    clean_event = _seed_event(db_session, venue=venue, ticket_code="EVT-DEL", title="Clean")
    del_res = client.delete(f"/api/events/{clean_event.id}", headers=admin_headers)
    assert del_res.status_code == 200
    assert (
        db_session.execute(select(Event).where(Event.id == clean_event.id)).scalar_one_or_none()
        is None
    )
