from datetime import date, datetime, timezone
import re
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_CATEGORIES = {
    "concert": "Concert",
    "conference": "Conference",
    "sports": "Sports",
    "theatre": "Theatre",
    "comedy": "Comedy",
}
EventCategoryLiteral = Literal["Concert", "Conference", "Sports", "Theatre", "Comedy"]


def normalize_and_validate_email(value: str) -> str:
    """Trim whitespace, lowercase, and verify basic email formatting."""
    cleaned = value.strip().lower()
    if not EMAIL_PATTERN.match(cleaned):
        raise ValueError("Invalid email address")
    return cleaned


def normalize_non_blank(value: str) -> str:
    """Trim surrounding whitespace and reject blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Value must not be blank")
    return cleaned


def ensure_utc(value: datetime) -> datetime:
    """Attach UTC timezone if a datetime is naive."""
    return value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value


class UserCreate(BaseModel):
    """Request body schema for registering a new user."""

    name: str = Field(..., min_length=1, max_length=100)
    email: str
    password: str = Field(..., min_length=8, max_length=72)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        return normalize_non_blank(value)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return normalize_and_validate_email(value)

    @field_validator("password")
    @classmethod
    def validate_password_bytes(cls, value: str) -> str:
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes")
        return value


class UserResponse(BaseModel):
    """Public user data returned by the API (never includes password fields)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: str
    created_at: datetime


class LoginRequest(BaseModel):
    """Request body schema for logging in with email and password."""

    email: str
    password: str = Field(..., min_length=1)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        return normalize_and_validate_email(value)


class TokenResponse(BaseModel):
    """Response schema returned after a successful login."""

    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class VenueResponse(BaseModel):
    """Public venue data returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    city: str
    venue_type: str


class EventCreate(BaseModel):
    """Request body schema for creating or updating an event."""

    ticket_code: str = Field(..., min_length=1, max_length=50)
    title: str = Field(..., min_length=1, max_length=200)
    subtitle: str = Field(default="", max_length=300)
    category: EventCategoryLiteral
    venue_id: StrictInt = Field(..., ge=1)
    event_date: date
    event_time: str = Field(..., min_length=1, max_length=30)
    ticket_price_inr: StrictInt = Field(..., ge=0)
    total_tickets: StrictInt = Field(..., ge=0)
    is_featured: bool = False
    banner_tag: str = Field(default="LIVE // ON SALE", min_length=1, max_length=120)

    @field_validator("ticket_code")
    @classmethod
    def normalize_ticket_code(cls, value: str) -> str:
        return normalize_non_blank(value).upper()

    @field_validator("title", "event_time", "banner_tag")
    @classmethod
    def validate_required_text(cls, value: str) -> str:
        return normalize_non_blank(value)

    @field_validator("subtitle")
    @classmethod
    def clean_subtitle(cls, value: str) -> str:
        return value.strip()

    @field_validator("category", mode="before")
    @classmethod
    def normalize_category(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("Category must be a string")
        cleaned = value.strip().lower()
        if cleaned not in VALID_CATEGORIES:
            raise ValueError(
                "Category must be one of: Concert, Conference, Sports, Theatre, Comedy"
            )
        return VALID_CATEGORIES[cleaned]


class EventResponse(BaseModel):
    """Event data returned by the API including nested venue and computed availability."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    ticket_code: str
    title: str
    subtitle: str
    category: str
    venue_id: int
    venue: VenueResponse
    event_date: date
    event_time: str
    ticket_price_inr: int
    total_tickets: int
    booked_tickets: int
    available_tickets: int
    is_featured: bool
    banner_tag: str
    status: str
    created_at: datetime


class EventsFeedResponse(BaseModel):
    """Response payload for GET /api/events including counts and featured headliner."""

    events: list[EventResponse]
    category_counts: dict[str, int]
    featured_event: EventResponse | None = None


class AddSeatsRequest(BaseModel):
    """Request body schema for adding ticket capacity to an event."""

    seats: StrictInt = Field(..., ge=1)


def _clean_optional_promo(value: str | None) -> str | None:
    if value is None:
        return None
    cleaned = value.strip().upper()
    return cleaned or None


class BookingCreate(BaseModel):
    """Request body schema for booking tickets by quantity (>= 1)."""

    event_id: StrictInt = Field(..., ge=1)
    quantity: StrictInt = Field(..., ge=1)
    promo_code: str | None = None

    @field_validator("promo_code")
    @classmethod
    def normalize_promo(cls, value: str | None) -> str | None:
        return _clean_optional_promo(value)


class EventBookRequest(BaseModel):
    """Request body schema for POST /api/events/{event_id}/book."""

    tickets: StrictInt = Field(..., ge=1)
    promo_code: str | None = None

    @field_validator("promo_code")
    @classmethod
    def normalize_promo(cls, value: str | None) -> str | None:
        return _clean_optional_promo(value)


class BookingResponse(BaseModel):
    """Booking record returned after creation or cancellation."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_ref: str
    user_id: int
    event_id: int
    quantity: int
    unit_price_inr: int
    promo_code_applied: str | None
    discount_inr: int
    convenience_fee_inr: int
    total_paid_inr: int
    status: str
    created_at: datetime
    available_tickets: int | None = None


class BookingDetailResponse(BaseModel):
    """Booking record with nested event and venue details for My Bookings."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    booking_ref: str
    user_id: int
    event_id: int
    quantity: int
    unit_price_inr: int
    promo_code_applied: str | None
    discount_inr: int
    convenience_fee_inr: int
    total_paid_inr: int
    status: str
    created_at: datetime
    event: EventResponse


class PromoCodeResponse(BaseModel):
    """Promo code metadata returned for checkout preview."""

    model_config = ConfigDict(from_attributes=True)

    code: str
    discount_percent: int
    max_discount_inr: int
    is_active: bool
