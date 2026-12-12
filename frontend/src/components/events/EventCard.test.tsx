import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EventItem } from "../../types/api";
import { EventCard } from "./EventCard";

const upcomingEvent: EventItem = {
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
  event_date: "2027-08-15",
  event_time: "08:00 PM",
  ticket_price_inr: 3499,
  total_tickets: 120,
  booked_tickets: 84,
  available_tickets: 36,
  is_featured: true,
  banner_tag: "HEADLINER",
  status: "ACTIVE",
  created_at: "2026-12-01T00:00:00Z",
};

describe("EventCard", () => {
  it("renders ticket code, title, venue, INR price, availability, and triggers onBook", async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(
      <EventCard
        event={upcomingEvent}
        onBook={onBook}
        now={new Date(2027, 7, 1)}
      />,
    );

    expect(screen.getByText("DDJ-0032")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Diljit Dosanjh" })).toBeInTheDocument();
    expect(screen.getByText("DY Patil Stadium, Mumbai")).toBeInTheDocument();
    expect(screen.getByText("Concert")).toBeInTheDocument();
    expect(screen.getByText("₹3,499")).toBeInTheDocument();
    expect(screen.getByText("36 tickets left")).toBeInTheDocument();

    const bookBtn = screen.getByRole("button", { name: "Book tickets for Diljit Dosanjh" });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(upcomingEvent);
  });

  it("disables booking button when event is sold out", () => {
    render(
      <EventCard
        event={{ ...upcomingEvent, available_tickets: 0, status: "SOLD_OUT" }}
        onBook={vi.fn()}
        now={new Date(2027, 7, 1)}
      />,
    );

    expect(screen.getByRole("button", { name: /Sold out/i })).toBeDisabled();
  });

  it("disables booking button when event date or same-day start time has passed", () => {
    const { rerender } = render(
      <EventCard
        event={upcomingEvent}
        onBook={vi.fn()}
        now={new Date(2027, 7, 16)}
      />,
    );

    expect(screen.getByRole("button", { name: /Event ended/i })).toBeDisabled();

    rerender(
      <EventCard
        event={upcomingEvent}
        onBook={vi.fn()}
        now={new Date(2027, 7, 15, 20, 30)}
      />,
    );

    expect(screen.getByRole("button", { name: /Event ended/i })).toBeDisabled();
  });
});
