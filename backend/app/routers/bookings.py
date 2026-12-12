import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import case, select, update
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Booking, Event, PromoCode, User
from app.schemas import (
    BookingCreate,
    BookingDetailResponse,
    BookingResponse,
    EventBookRequest,
    PromoCodeResponse,
)
from app.time_utils import current_local_datetime, has_event_started

router = APIRouter(prefix="/api", tags=["bookings"])


def _generate_booking_ref(db: Session) -> str:
    """Generate a unique collector booking reference such as SP-IND-4821."""
    for _ in range(10):
        candidate = f"SP-IND-{secrets.randbelow(9000) + 1000}"
        exists = db.execute(
            select(Booking.id).where(Booking.booking_ref == candidate)
        ).scalar_one_or_none()
        if exists is None:
            return candidate
    return f"SP-IND-{secrets.token_hex(3).upper()}"


@router.get("/promo-codes/{code}", response_model=PromoCodeResponse)
def validate_promo_code(
    code: str,
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> PromoCode:
    """Validate an active promo code from the database."""
    normalized = code.strip().upper()
    promo = db.execute(
        select(PromoCode).where(
            PromoCode.code == normalized,
            PromoCode.is_active.is_(True),
        )
    ).scalar_one_or_none()
    if promo is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promo code is invalid or inactive",
        )
    return promo


def _execute_booking(
    db: Session,
    current_user: User,
    *,
    event_id: int,
    quantity: int,
    promo_code: str | None = None,
) -> BookingResponse:
    """Book event tickets (>= 1) using an atomic DB counter guard."""
    event = db.execute(select(Event).where(Event.id == event_id)).scalar_one_or_none()
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found",
        )

    if has_event_started(event.event_date, event.event_time, current_local_datetime()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book tickets for an event that has already started",
        )

    if event.status == "CANCELLED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This event has been cancelled",
        )

    promo_applied: str | None = None
    discount_inr = 0
    subtotal = event.ticket_price_inr * quantity

    if promo_code:
        promo = db.execute(
            select(PromoCode).where(
                PromoCode.code == promo_code,
                PromoCode.is_active.is_(True),
            )
        ).scalar_one_or_none()
        if promo is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or inactive promo code",
            )
        promo_applied = promo.code
        raw_discount = (subtotal * promo.discount_percent) // 100
        discount_inr = min(raw_discount, promo.max_discount_inr)

    # Atomic counter guard prevents overselling under concurrent requests.
    result = db.execute(
        update(Event)
        .where(
            Event.id == event_id,
            Event.status == "ACTIVE",
            (Event.total_tickets - Event.booked_tickets) >= quantity,
        )
        .values(
            booked_tickets=Event.booked_tickets + quantity,
            status=case(
                (Event.booked_tickets + quantity >= Event.total_tickets, "SOLD_OUT"),
                else_="ACTIVE",
            ),
        )
    )
    if result.rowcount == 0:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Not enough tickets left for this event",
        )

    convenience_fee_inr = 0
    total_paid_inr = max(0, subtotal - discount_inr)

    booking = Booking(
        booking_ref=_generate_booking_ref(db),
        user_id=current_user.id,
        event_id=event.id,
        quantity=quantity,
        unit_price_inr=event.ticket_price_inr,
        promo_code_applied=promo_applied,
        discount_inr=discount_inr,
        convenience_fee_inr=convenience_fee_inr,
        total_paid_inr=total_paid_inr,
        status="CONFIRMED",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    db.refresh(event)

    response = BookingResponse.model_validate(booking)
    response.available_tickets = event.available_tickets
    return response


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_event_tickets(
    event_id: int,
    payload: EventBookRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    """Book N whole tickets (>= 1) for an event using { tickets }."""
    return _execute_booking(
        db,
        current_user,
        event_id=event_id,
        quantity=payload.tickets,
        promo_code=payload.promo_code,
    )


@router.post(
    "/bookings",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_booking(
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    """Book event tickets by quantity (>= 1) using an atomic DB counter guard."""
    return _execute_booking(
        db,
        current_user,
        event_id=payload.event_id,
        quantity=payload.quantity,
        promo_code=payload.promo_code,
    )


@router.get("/bookings/me", response_model=list[BookingDetailResponse])
def get_my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    """Return all bookings made by the logged-in user joined with event & venue."""
    return list(
        db.execute(
            select(Booking)
            .options(joinedload(Booking.event).joinedload(Event.venue))
            .where(Booking.user_id == current_user.id)
            .order_by(Booking.created_at.desc(), Booking.id.desc())
        )
        .scalars()
        .all()
    )


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
@router.patch("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BookingResponse:
    """Cancel a confirmed booking owned by the current user and restore ticket count."""
    booking = (
        db.execute(
            select(Booking)
            .options(joinedload(Booking.event))
            .where(Booking.id == booking_id)
        )
        .scalars()
        .first()
    )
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

    if booking.status == "CANCELLED":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking is already cancelled",
        )

    if has_event_started(
        booking.event.event_date,
        booking.event.event_time,
        current_local_datetime(),
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has started",
        )

    updated = db.execute(
        update(Booking)
        .where(Booking.id == booking_id, Booking.status == "CONFIRMED")
        .values(status="CANCELLED")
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
        .values(
            booked_tickets=case(
                (Event.booked_tickets >= booking.quantity, Event.booked_tickets - booking.quantity),
                else_=0,
            ),
            status=case(
                (Event.status == "SOLD_OUT", "ACTIVE"),
                else_=Event.status,
            ),
        )
    )
    db.commit()
    db.refresh(booking)
    updated_event = db.execute(
        select(Event).where(Event.id == booking.event_id)
    ).scalar_one()

    response = BookingResponse.model_validate(booking)
    response.available_tickets = updated_event.available_tickets
    return response
