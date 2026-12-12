from datetime import date, datetime, time
import re

_TIME_12H_RE = re.compile(r"^(\d{1,2}):(\d{2})\s*([AP]M)$", re.IGNORECASE)
_TIME_24H_RE = re.compile(r"^(\d{1,2}):(\d{2})(?::(\d{2}))?$")


def current_local_datetime() -> datetime:
    """Return current local wall-clock datetime for comparing scheduled event start times."""
    return datetime.now()


def parse_event_time(event_time: str) -> time:
    """Parse venue showtime strings like '08:00 PM' or '20:00' into a time object."""
    cleaned = event_time.strip()
    match_12h = _TIME_12H_RE.match(cleaned)
    if match_12h:
        hour = int(match_12h.group(1))
        minute = int(match_12h.group(2))
        meridiem = match_12h.group(3).upper()
        if 1 <= hour <= 12 and 0 <= minute <= 59:
            if meridiem == "AM":
                hour = 0 if hour == 12 else hour
            elif hour != 12:
                hour += 12
            return time(hour, minute)

    match_24h = _TIME_24H_RE.match(cleaned)
    if match_24h:
        hour = int(match_24h.group(1))
        minute = int(match_24h.group(2))
        second = int(match_24h.group(3) or 0)
        if 0 <= hour <= 23 and 0 <= minute <= 59 and 0 <= second <= 59:
            return time(hour, minute, second)

    # Fallback keeps date-only behavior if an unformatted string is stored.
    return time(23, 59, 59)


def has_event_started(
    event_date: date,
    event_time: str,
    now: datetime | None = None,
) -> bool:
    """Return True once the event's scheduled local date and start time have passed."""
    reference = now if now is not None else current_local_datetime()
    event_start = datetime.combine(event_date, parse_event_time(event_time))
    return event_start <= reference
