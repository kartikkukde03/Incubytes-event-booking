import type { BookingDetailItem, EventItem } from "../types/api";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timestampFormatter = new Intl.DateTimeFormat("en-IN", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat("en-US", { month: "short" });

export function formatCurrency(amountInr: number): string {
  if (amountInr === 0) {
    return "Free";
  }
  return inrFormatter.format(amountInr);
}

export interface FormattedDateParts {
  dateLabel: string;
  monthShort: string;
  dayOfMonth: string;
  fullLabel: string;
}

function parseDateOnlyLocal(dateStr: string): Date {
  // Parse YYYY-MM-DD in local midnight to prevent UTC off-by-one shifts
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date(dateStr);
}

export function toLocalIsoDateString(date: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatEventDate(
  eventDate: string,
  eventTime?: string,
): FormattedDateParts {
  const parsed = parseDateOnlyLocal(eventDate);
  if (Number.isNaN(parsed.getTime())) {
    return {
      dateLabel: eventDate,
      monthShort: "---",
      dayOfMonth: "--",
      fullLabel: eventTime ? `${eventDate} • ${eventTime}` : eventDate,
    };
  }

  const dateLabel = dateFormatter.format(parsed);
  return {
    dateLabel,
    monthShort: monthFormatter.format(parsed).toUpperCase(),
    dayOfMonth: String(parsed.getDate()).padStart(2, "0"),
    fullLabel: eventTime ? `${dateLabel} • ${eventTime}` : dateLabel,
  };
}

export function formatTimestamp(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) {
    return isoTimestamp;
  }
  return timestampFormatter.format(date);
}

export type EventAvailabilityTone = "available" | "low" | "sold-out" | "started";

export interface EventBookingState {
  bookable: boolean;
  reason: string | null;
  statusLabel: string;
  tone: EventAvailabilityTone;
}

export function getEventBookingState(
  event: Pick<EventItem, "event_date" | "available_tickets" | "status">,
  now: Date = new Date(),
): EventBookingState {
  if (event.status === "CANCELLED") {
    return {
      bookable: false,
      reason: "Cancelled",
      statusLabel: "Cancelled",
      tone: "started",
    };
  }

  const todayStr = toLocalIsoDateString(now);
  if (event.event_date < todayStr) {
    return {
      bookable: false,
      reason: "Event ended",
      statusLabel: "Event ended",
      tone: "started",
    };
  }

  if (event.status === "SOLD_OUT" || event.available_tickets <= 0) {
    return {
      bookable: false,
      reason: "Sold out",
      statusLabel: "Sold out",
      tone: "sold-out",
    };
  }

  if (event.available_tickets <= 15) {
    return {
      bookable: true,
      reason: null,
      statusLabel: `${event.available_tickets} tickets left`,
      tone: "low",
    };
  }

  return {
    bookable: true,
    reason: null,
    statusLabel: `${event.available_tickets} tickets left`,
    tone: "available",
  };
}

export function isBookingCancellable(
  booking: Pick<BookingDetailItem, "status" | "event">,
  now: Date = new Date(),
): boolean {
  if (booking.status !== "CONFIRMED") {
    return false;
  }
  const todayStr = toLocalIsoDateString(now);
  return booking.event.event_date >= todayStr;
}
