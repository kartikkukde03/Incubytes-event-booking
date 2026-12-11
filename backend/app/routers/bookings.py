from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, Event, User
from app.schemas import BookingCreate, BookingDetailResponse, BookingResponse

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


@router.get("/bookings/me", response_model=list[BookingDetailResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    """Return all bookings made by the currently logged-in user, newest first."""
    return list(
        db.execute(
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.user_id == current_user.id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        .scalars()
        .all()
    )


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    """Cancel a confirmed booking owned by the current user before the event starts."""
    booking = db.execute(
        select(Booking)
        .options(joinedload(Booking.event))
        .where(Booking.id == booking_id)
    ).scalar_one_or_none()
    if booking is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found",
        )

    if booking.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own bookings",
        )

    if booking.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled",
        )

    if _ensure_utc(booking.event.event_datetime) <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has started",
        )

    # Conditional update prevents double-restoring seats on concurrent cancel calls.
    updated = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == "confirmed")
        .values(status="cancelled")
    )
    if updated.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled",
        )

    db.execute(
        update(Event)
        .where(Event.id == booking.event_id)
        .values(seats_available=Event.seats_available + booking.tickets)
    )
    db.commit()
    db.refresh(booking)
    return booking
