import { describe, expect, it } from "vitest";
import type { BookingDetailItem, EventItem } from "../types/api";
import {
  formatCurrency,
  formatEventDate,
  getEventBookingState,
  isBookingCancellable,
} from "./formatters";

const baseEvent: EventItem = {
  id: 1,
  ticket_code: "DDJ-0032",
  title: "Diljit Dosanjh",
  subtitle: "Dil-Luminati India Tour",
  category: "Concert",
  venue_id: 1,
  venue: {
    id: 1,
    name: "DY Patil Stadium",
    city: "Mumbai",
    venue_type: "Open-Air Stadium",
  },
  event_date: "2027-05-20",
  event_time: "08:00 PM",
  ticket_price_inr: 3499,
  total_tickets: 120,
  booked_tickets: 84,
  available_tickets: 36,
  is_featured: true,
  banner_tag: "HEADLINER",
  status: "ACTIVE",
  created_at: "2026-12-01T10:00:00Z",
};

describe("formatters", () => {
  it("formats INR ticket prices cleanly", () => {
    expect(formatCurrency(3499)).toBe("₹3,499");
    expect(formatCurrency(0)).toBe("Free");
    expect(formatCurrency(799)).toBe("₹799");
  });

  it("formats event_date and event_time into readable parts", () => {
    const formatted = formatEventDate("2027-05-20", "08:00 PM");
    expect(formatted.monthShort).toBe("MAY");
    expect(formatted.dayOfMonth).toBe("20");
    expect(formatted.fullLabel).toContain("08:00 PM");
  });

  it("determines when an event is bookable, low-stock, sold out, or ended", () => {
    const beforeEvent = new Date(2027, 4, 19);
    const afterEvent = new Date(2027, 4, 21);

    expect(getEventBookingState(baseEvent, beforeEvent)).toEqual({
      bookable: true,
      reason: null,
      statusLabel: "36 tickets left",
      tone: "available",
    });

    expect(
      getEventBookingState({ ...baseEvent, available_tickets: 11 }, beforeEvent),
    ).toEqual({
      bookable: true,
      reason: null,
      statusLabel: "11 tickets left",
      tone: "low",
    });

    expect(
      getEventBookingState(
        { ...baseEvent, available_tickets: 0, status: "SOLD_OUT" },
        beforeEvent,
      ),
    ).toEqual({
      bookable: false,
      reason: "Sold out",
      statusLabel: "Sold out",
      tone: "sold-out",
    });

    expect(getEventBookingState(baseEvent, afterEvent)).toEqual({
      bookable: false,
      reason: "Event ended",
      statusLabel: "Event ended",
      tone: "started",
    });

    const sameDayBeforeStart = new Date(2027, 4, 20, 19, 30);
    const sameDayAfterStart = new Date(2027, 4, 20, 20, 30);
    expect(getEventBookingState(baseEvent, sameDayBeforeStart).bookable).toBe(true);
    expect(getEventBookingState(baseEvent, sameDayAfterStart)).toEqual({
      bookable: false,
      reason: "Event ended",
      statusLabel: "Event ended",
      tone: "started",
    });
  });

  it("permits cancellation only for CONFIRMED future/today bookings", () => {
    const futureBooking: BookingDetailItem = {
      id: 10,
      booking_ref: "SP-IND-4821",
      user_id: 2,
      event_id: 1,
      quantity: 2,
      unit_price_inr: 3499,
      promo_code_applied: null,
      discount_inr: 0,
      convenience_fee_inr: 350,
      total_paid_inr: 7348,
      status: "CONFIRMED",
      created_at: "2027-05-01T12:00:00Z",
      event: baseEvent,
    };

    const beforeEvent = new Date(2027, 4, 19);
    const afterEvent = new Date(2027, 4, 21);

    expect(isBookingCancellable(futureBooking, beforeEvent)).toBe(true);
    expect(isBookingCancellable({ ...futureBooking, status: "CANCELLED" }, beforeEvent)).toBe(
      false,
    );
    expect(isBookingCancellable(futureBooking, afterEvent)).toBe(false);
    expect(isBookingCancellable(futureBooking, new Date(2027, 4, 20, 19, 30))).toBe(true);
    expect(isBookingCancellable(futureBooking, new Date(2027, 4, 20, 20, 30))).toBe(false);
  });
});
