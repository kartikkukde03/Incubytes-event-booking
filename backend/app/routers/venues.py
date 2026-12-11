from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import User, Venue
from app.schemas import VenueResponse

router = APIRouter(prefix="/api/venues", tags=["venues"])


@router.get("", response_model=list[VenueResponse])
def list_venues(
    db: Session = Depends(get_db),
    _current_user: User = Depends(get_current_user),
) -> list[Venue]:
    """Return all venues ordered alphabetically by name."""
    return list(db.execute(select(Venue).order_by(Venue.name.asc())).scalars().all())
