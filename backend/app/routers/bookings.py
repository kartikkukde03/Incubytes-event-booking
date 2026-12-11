from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, Event, User
from app.schemas import BookingCreate, BookingResponse

router = APIRouter(prefix="/api", tags=["bookings"])


def _ensure_utc(value: datetime) -> datetime:
    """Attach UTC timezone if a datetime loaded from DB is naive."""
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event(
    event_id: int,
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    """Book tickets for an upcoming event while atomically updating available seats."""
    event = db.execute(
        select(Event).where(Event.id == event_id)
    ).scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    if _ensure_utc(event.event_datetime) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book tickets for a past event",
        )

    # Atomic conditional update prevents overselling seats under concurrent requests.
    result = db.execute(
        update(Event)
        .where(Event.id == event_id, Event.seats_available >= payload.tickets)
        .values(seats_available=Event.seats_available - payload.tickets)
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Not enough seats available ({event.seats_available} remaining)",
        )

    total_price = round(event.ticket_price * payload.tickets, 2)
    booking = Booking(
        user_id=current_user.id,
        event_id=event.id,
        tickets=payload.tickets,
        total_price=total_price,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking
