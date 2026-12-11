import { describe, expect, it } from "vitest";
import type { BookingDetailItem, EventItem } from "../types/api";
import {
  formatCurrency,
  formatEventDateTime,
  getEventBookingState,
  isBookingCancellable,
} from "./formatters";

const baseEvent: EventItem = {
  id: 1,
  event_code: "JAZZ-01",
  name: "Midnight Jazz Quartet",
  venue: "Blue Note Hall",
  category: "concert",
  event_datetime: "2027-05-20T19:30:00Z",
  ticket_price: 45,
  seats_available: 12,
  created_at: "2026-12-01T10:00:00Z",
};

describe("formatters", () => {
  it("formats ticket prices as USD currency with clean decimals", () => {
    expect(formatCurrency(45)).toBe("$45.00");
    expect(formatCurrency(0)).toBe("Free");
    expect(formatCurrency(129.5)).toBe("$129.50");
  });

  it("formats ISO event timestamps into readable date and time parts", () => {
    const formatted = formatEventDateTime("2027-05-20T19:30:00Z");
    expect(formatted.dateLabel.length).toBeGreaterThan(0);
    expect(formatted.timeLabel.length).toBeGreaterThan(0);
    expect(formatted.fullLabel).toContain(formatted.dateLabel);
  });

  it("determines when an event is bookable, low-seats, sold out, or started", () => {
    const beforeStart = new Date("2027-05-19T12:00:00Z");
    const afterStart = new Date("2027-05-20T20:00:00Z");

    expect(getEventBookingState(baseEvent, beforeStart)).toEqual({
      bookable: true,
      reason: null,
      statusLabel: "12 seats left",
      tone: "available",
    });

    expect(
      getEventBookingState({ ...baseEvent, seats_available: 4 }, beforeStart),
    ).toEqual({
      bookable: true,
      reason: null,
      statusLabel: "Only 4 left",
      tone: "low",
    });

    expect(
      getEventBookingState({ ...baseEvent, seats_available: 0 }, beforeStart),
    ).toEqual({
      bookable: false,
      reason: "Sold out",
      statusLabel: "Sold out",
      tone: "sold-out",
    });

    expect(getEventBookingState(baseEvent, afterStart)).toEqual({
      bookable: false,
      reason: "Event started",
      statusLabel: "Event started",
      tone: "started",
    });
  });

  it("permits cancellation only for confirmed future bookings", () => {
    const futureBooking: BookingDetailItem = {
      id: 10,
      user_id: 2,
      event_id: 1,
      tickets: 2,
      total_price: 90,
      booked_at: "2027-05-01T12:00:00Z",
      status: "confirmed",
      event: baseEvent,
    };

    const beforeStart = new Date("2027-05-19T12:00:00Z");
    const afterStart = new Date("2027-05-20T20:00:00Z");

    expect(isBookingCancellable(futureBooking, beforeStart)).toBe(true);
    expect(isBookingCancellable({ ...futureBooking, status: "cancelled" }, beforeStart)).toBe(
      false,
    );
    expect(isBookingCancellable(futureBooking, afterStart)).toBe(false);
  });
});
