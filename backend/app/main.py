from fastapi import FastAPI

from app.routers.auth import router as auth_router
from app.routers.events import router as events_router

app = FastAPI(title="Event Ticket Booking System")

app.include_router(auth_router)
app.include_router(events_router)


@app.get("/health")
def health_check():
    return {"status": "healthy"}
