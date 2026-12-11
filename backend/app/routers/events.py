from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user, require_admin
from app.models import Event, User
from app.schemas import EventCreate, EventResponse

router = APIRouter(prefix="/api/events", tags=["events"])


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
