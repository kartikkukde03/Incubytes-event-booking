import type { BookingDetailItem, EventItem } from "../types/api";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short" });
const weekdayFormatter = new Intl.DateTimeFormat("en-US", { weekday: "short" });

export function formatCurrency(amount: number): string {
  if (amount === 0) {
    return "Free";
  }
  return currencyFormatter.format(amount);
}

export interface FormattedDateParts {
  dateLabel: string;
  timeLabel: string;
  monthShort: string;
  dayOfMonth: string;
  weekdayShort: string;
  fullLabel: string;
}

export function formatEventDateTime(isoDate: string): FormattedDateParts {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return {
      dateLabel: isoDate,
      timeLabel: "",
      monthShort: "---",
      dayOfMonth: "--",
      weekdayShort: "---",
      fullLabel: isoDate,
    };
  }

  const dateLabel = dateFormatter.format(date);
  const timeLabel = timeFormatter.format(date);

  return {
    dateLabel,
    timeLabel,
    monthShort: monthFormatter.format(date).toUpperCase(),
    dayOfMonth: String(date.getDate()).padStart(2, "0"),
    weekdayShort: weekdayFormatter.format(date).toUpperCase(),
    fullLabel: `${dateLabel} • ${timeLabel}`,
  };
}

export type EventAvailabilityTone = "available" | "low" | "sold-out" | "started";

export interface EventBookingState {
  bookable: boolean;
  reason: string | null;
  statusLabel: string;
  tone: EventAvailabilityTone;
}

export function getEventBookingState(
  event: Pick<EventItem, "event_datetime" | "seats_available">,
  now: Date = new Date(),
): EventBookingState {
  const eventTime = new Date(event.event_datetime).getTime();
  if (!Number.isNaN(eventTime) && eventTime <= now.getTime()) {
    return {
      bookable: false,
      reason: "Event started",
      statusLabel: "Event started",
      tone: "started",
    };
  }

  if (event.seats_available <= 0) {
    return {
      bookable: false,
      reason: "Sold out",
      statusLabel: "Sold out",
      tone: "sold-out",
    };
  }

  if (event.seats_available <= 5) {
    return {
      bookable: true,
      reason: null,
      statusLabel: `Only ${event.seats_available} left`,
      tone: "low",
    };
  }

  return {
    bookable: true,
    reason: null,
    statusLabel: `${event.seats_available} seats left`,
    tone: "available",
  };
}

export function isBookingCancellable(
  booking: Pick<BookingDetailItem, "status" | "event">,
  now: Date = new Date(),
): boolean {
  if (booking.status !== "confirmed") {
    return false;
  }
  const eventTime = new Date(booking.event.event_datetime).getTime();
  return !Number.isNaN(eventTime) && eventTime > now.getTime();
}

export function toDateTimeLocalInputValue(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}
