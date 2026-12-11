from datetime import datetime, timezone
import re

from pydantic import BaseModel, ConfigDict, Field, StrictInt, field_validator

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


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


class EventCreate(BaseModel):
    """Request body schema for creating an event."""

    event_code: str = Field(..., min_length=1, max_length=50)
    name: str = Field(..., min_length=1, max_length=200)
    venue: str = Field(..., min_length=1, max_length=200)
    category: str = Field(..., min_length=1, max_length=50)
    event_datetime: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: int = Field(..., ge=0)

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str) -> str:
        return normalize_non_blank(value).upper()

    @field_validator("name", "venue")
    @classmethod
    def validate_text_fields(cls, value: str) -> str:
        return normalize_non_blank(value)

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        return normalize_non_blank(value).lower()

    @field_validator("event_datetime")
    @classmethod
    def ensure_timezone(cls, value: datetime) -> datetime:
        return ensure_utc(value)


class EventResponse(BaseModel):
    """Event data returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    event_datetime: datetime
    ticket_price: float
    seats_available: int
    created_at: datetime


class AddSeatsRequest(BaseModel):
    """Request body schema for adding seats to an event."""

    seats: StrictInt = Field(..., ge=1)


class BookingCreate(BaseModel):
    """Request body schema for booking tickets to an event."""

    tickets: StrictInt = Field(..., ge=1)


class BookingResponse(BaseModel):
    """Booking record returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    event_id: int
    tickets: int
    total_price: float
    booked_at: datetime
    status: str


class BookingDetailResponse(BookingResponse):
    """Booking record with nested event details for the user's bookings view."""

    event: EventResponse
