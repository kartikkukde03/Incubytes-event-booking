from collections import Counter
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import case, func, or_, select, update
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import Booking, Event, User, Venue
from app.schemas import (
    AddSeatsRequest,
    EventCreate,
    EventResponse,
    EventsFeedResponse,
)

router = APIRouter(prefix="/api/events", tags=["events"])


def _get_event_or_404(db: Session, event_id: int) -> Event:
    event = (
        db.execute(
            select(Event)
            .options(joinedload(Event.venue))
            .where(Event.id == event_id)
        )
        .scalars()
        .first()
    )
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    return event


def _get_venue_or_404(db: Session, venue_id: int) -> Venue:
    venue = db.execute(select(Venue).where(Venue.id == venue_id)).scalar_one_or_none()
    if venue is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Venue not found",
        )
    return venue


def _build_events_feed(
    *,
    db: Session,
    search: str | None = None,
    name: str | None = None,
    venue_id: int | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    min_price: int | None = None,
    max_price: int | None = None,
    sort: str | None = None,
) -> EventsFeedResponse:
    """Query upcoming events with search/filter criteria, category counts, and featured headliner."""
    today = date.today()
    base_upcoming = list(
        db.execute(
            select(Event)
            .options(joinedload(Event.venue))
            .where(Event.event_date >= today, Event.status != "CANCELLED")
            .order_by(Event.event_date.asc(), Event.id.asc())
        )
        .scalars()
        .all()
    )

    counts = Counter(event.category for event in base_upcoming)
    category_counts: dict[str, int] = {"All": len(base_upcoming)}
    for cat_name, cat_count in sorted(counts.items()):
        category_counts[cat_name] = cat_count

    featured_event = next(
        (
            event
            for event in base_upcoming
            if event.is_featured and event.status == "ACTIVE"
        ),
        None,
    )

    query = (
        select(Event)
        .join(Event.venue)
        .options(joinedload(Event.venue))
        .where(Event.event_date >= today, Event.status != "CANCELLED")
    )

    effective_search = (search or name or "").strip()
    if effective_search:
        term = f"%{effective_search}%"
        query = query.where(
            or_(
                Event.title.ilike(term),
                Event.subtitle.ilike(term),
                Event.ticket_code.ilike(term),
                Venue.name.ilike(term),
                Venue.city.ilike(term),
            )
        )

    if venue_id is not None:
        query = query.where(Event.venue_id == venue_id)

    if venue and venue.strip():
        venue_term = f"%{venue.strip()}%"
        query = query.where(or_(Venue.name.ilike(venue_term), Venue.city.ilike(venue_term)))

    if category and category.strip() and category.strip().lower() != "all":
        query = query.where(func.lower(Event.category) == category.strip().lower())

    if start_date is not None:
        query = query.where(Event.event_date >= start_date)

    if end_date is not None:
        query = query.where(Event.event_date <= end_date)

    if min_price is not None:
        query = query.where(Event.ticket_price_inr >= min_price)

    if max_price is not None:
        query = query.where(Event.ticket_price_inr <= max_price)

    if sort == "price-asc":
        query = query.order_by(Event.ticket_price_inr.asc(), Event.event_date.asc())
    elif sort == "price-desc":
        query = query.order_by(Event.ticket_price_inr.desc(), Event.event_date.asc())
    elif sort == "tickets-asc":
        query = query.order_by(
            (Event.total_tickets - Event.booked_tickets).asc(),
            Event.event_date.asc(),
        )
    elif sort == "featured":
        query = query.order_by(Event.is_featured.desc(), Event.event_date.asc())
    else:
        query = query.order_by(Event.event_date.asc(), Event.id.asc())

    filtered_events = list(db.execute(query).scalars().all())
    return EventsFeedResponse(
        events=[EventResponse.model_validate(e) for e in filtered_events],
        category_counts=category_counts,
        featured_event=(
            EventResponse.model_validate(featured_event)
            if featured_event is not None
            else None
        ),
    )


@router.get("", response_model=EventsFeedResponse)
def list_events(
    search: str | None = Query(default=None),
    name: str | None = Query(default=None),
    venue_id: int | None = Query(default=None, ge=1),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    sort: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> EventsFeedResponse:
    """List upcoming events with nested venue, category counts, and featured headliner."""
    return _build_events_feed(
        db=db,
        search=search,
        name=name,
        venue_id=venue_id,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        sort=sort,
    )


@router.get("/search", response_model=EventsFeedResponse)
def search_events(
    search: str | None = Query(default=None),
    name: str | None = Query(default=None),
    venue_id: int | None = Query(default=None, ge=1),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    sort: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> EventsFeedResponse:
    """Search upcoming events by name, venue, category, date range, and price range."""
    return _build_events_feed(
        db=db,
        search=search,
        name=name,
        venue_id=venue_id,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        sort=sort,
    )


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_event(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    """Create a new event (Admin only)."""
    _get_venue_or_404(db, payload.venue_id)

    existing = db.execute(
        select(Event).where(Event.ticket_code == payload.ticket_code)
    ).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ticket code already exists",
        )

    if payload.is_featured:
        db.execute(update(Event).where(Event.is_featured.is_(True)).values(is_featured=False))

    initial_status = "SOLD_OUT" if payload.total_tickets == 0 else "ACTIVE"
    event = Event(
        **payload.model_dump(),
        booked_tickets=0,
        status=initial_status,
    )
    db.add(event)
    db.commit()
    return _get_event_or_404(db, event.id)


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    """Update an event's details (Admin only) while preserving booked_tickets."""
    event = _get_event_or_404(db, event_id)
    _get_venue_or_404(db, payload.venue_id)

    conflicting = db.execute(
        select(Event).where(
            Event.ticket_code == payload.ticket_code,
            Event.id != event_id,
        )
    ).scalar_one_or_none()
    if conflicting is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ticket code already exists",
        )

    if payload.total_tickets < event.booked_tickets:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Total tickets cannot be less than already booked ({event.booked_tickets})",
        )

    if payload.is_featured:
        db.execute(
            update(Event)
            .where(Event.id != event_id, Event.is_featured.is_(True))
            .values(is_featured=False)
        )

    for field, value in payload.model_dump().items():
        setattr(event, field, value)

    if event.status != "CANCELLED":
        event.status = "SOLD_OUT" if event.booked_tickets >= event.total_tickets else "ACTIVE"

    db.commit()
    return _get_event_or_404(db, event.id)


@router.delete("/{event_id}")
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> dict[str, str]:
    """Delete an event by ID (Admin only) if it has no existing bookings."""
    event = _get_event_or_404(db, event_id)
    has_booking = db.execute(
        select(Booking.id).where(Booking.event_id == event_id).limit(1)
    ).scalar_one_or_none()
    if has_booking is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete an event with existing bookings",
        )

    db.delete(event)
    db.commit()
    return {"message": "Event deleted"}


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: int,
    payload: AddSeatsRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    """Increase total ticket capacity for an event (Admin only)."""
    _get_event_or_404(db, event_id)
    db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(
            total_tickets=Event.total_tickets + payload.seats,
            status=case(
                (Event.status == "SOLD_OUT", "ACTIVE"),
                else_=Event.status,
            ),
        )
    )
    db.commit()
    return _get_event_or_404(db, event_id)
