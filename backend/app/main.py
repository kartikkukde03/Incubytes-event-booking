from contextlib import asynccontextmanager
import logging
import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import create_tables, verify_database_connection
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router
from app.routers.venues import router as venues_router

logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(message)s")


def get_cors_origins() -> list[str]:
    """Read allowed frontend origins from CORS_ORIGINS (defaulting to local Vite/React)."""
    raw = os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
    )
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Verify the database connection and ensure tables exist on startup."""
    verify_database_connection()
    create_tables()
    yield


app = FastAPI(title="Event Ticket Booking System", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(venues_router)
app.include_router(events_router)
app.include_router(bookings_router)


@app.get("/health")
def health_check():
    return {"status": "healthy"}
