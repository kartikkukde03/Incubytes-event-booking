from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI

from app.database import create_tables, verify_database_connection
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router

logging.basicConfig(level=logging.INFO, format="%(levelname)s:     %(message)s")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Verify the database connection and ensure tables exist on startup."""
    verify_database_connection()
    create_tables()
    yield


app = FastAPI(title="Event Ticket Booking System", lifespan=lifespan)

app.include_router(auth_router)
app.include_router(events_router)
app.include_router(bookings_router)


@app.get("/health")
def health_check():
    return {"status": "healthy"}
