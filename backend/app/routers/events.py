from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import Booking, Event, User
from app.schemas import AddSeatsRequest, EventCreate, EventResponse

router = APIRouter(prefix="/api/events", tags=["events"])


def _ensure_utc(value: datetime) -> datetime:
    """Attach UTC timezone if a datetime is naive."""
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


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
    """Create a new event (Admin only) while enforcing unique event_code."""
    existing = db.execute(
        select(Event).where(Event.event_code == payload.event_code)
    ).scalar_one_or_none()

    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists",
        )

    event = Event(**payload.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


@router.get("/search", response_model=list[EventResponse])
def search_events(
    name: str | None = Query(default=None),
    venue: str | None = Query(default=None),
    category: str | None = Query(default=None),
    start_date: datetime | None = Query(default=None),
    end_date: datetime | None = Query(default=None),
    min_price: float | None = Query(default=None, ge=0),
    max_price: float | None = Query(default=None, ge=0),
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[Event]:
    """Search upcoming events by name, venue, category, date range, or price range."""
    now = datetime.now(timezone.utc)
    query = select(Event).where(Event.event_datetime > now)

    if name and name.strip():
        query = query.where(Event.name.ilike(f"%{name.strip()}%"))
    if venue and venue.strip():
        query = query.where(Event.venue.ilike(f"%{venue.strip()}%"))
    if category and category.strip():
        query = query.where(func.lower(Event.category) == category.strip().lower())
    if start_date is not None:
        query = query.where(Event.event_datetime >= _ensure_utc(start_date))
    if end_date is not None:
        query = query.where(Event.event_datetime <= _ensure_utc(end_date))
    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)
    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)

    return list(db.execute(query.order_by(Event.event_datetime.asc())).scalars().all())


@router.get("", response_model=list[EventResponse])
def list_upcoming_events(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[Event]:
    """Return all upcoming events ordered soonest-first (protected)."""
    now = datetime.now(timezone.utc)
    return list(
        db.execute(
            select(Event)
            .where(Event.event_datetime > now)
            .order_by(Event.event_datetime.asc())
        )
        .scalars()
        .all()
    )


def _get_event_or_404(db: Session, event_id: int) -> Event:
    """Fetch an event by ID or raise 404 Not Found."""
    event = db.execute(
        select(Event).where(Event.id == event_id)
    ).scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )
    return event


@router.put("/{event_id}", response_model=EventResponse)
def update_event(
    event_id: int,
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    """Update an event's details (Admin only) while enforcing unique event_code."""
    event = _get_event_or_404(db, event_id)

    conflicting = db.execute(
        select(Event).where(
            Event.event_code == payload.event_code,
            Event.id != event_id,
        )
    ).scalar_one_or_none()
    if conflicting is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Event code already exists",
        )

    for field, value in payload.model_dump().items():
        setattr(event, field, value)

    db.commit()
    db.refresh(event)
    return event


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
    """Increase available seats on an event (Admin only)."""
    event = _get_event_or_404(db, event_id)
    event.seats_available += payload.seats
    db.commit()
    db.refresh(event)
    return event
