import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { EventItem } from "../../types/api";
import { EventCard } from "./EventCard";

const upcomingEvent: EventItem = {
  id: 1,
  event_code: "CONF-2027",
  name: "Systems Architecture Summit",
  venue: "Civic Opera House",
  category: "conference",
  event_datetime: "2027-08-15T14:00:00Z",
  ticket_price: 79.5,
  seats_available: 18,
  created_at: "2026-12-01T00:00:00Z",
};

describe("EventCard", () => {
  it("renders event code, title, venue, category, formatted price, and triggers onBook", async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();

    render(<EventCard event={upcomingEvent} onBook={onBook} now={new Date("2027-08-01T00:00:00Z")} />);

    expect(screen.getByText("CONF-2027")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Systems Architecture Summit" })).toBeInTheDocument();
    expect(screen.getByText("Civic Opera House")).toBeInTheDocument();
    expect(screen.getByText("conference")).toBeInTheDocument();
    expect(screen.getByText("$79.50")).toBeInTheDocument();
    expect(screen.getByText("18 seats left")).toBeInTheDocument();

    const bookBtn = screen.getByRole("button", { name: /Book tickets for Systems Architecture Summit/i });
    expect(bookBtn).toBeEnabled();
    await user.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(upcomingEvent);
  });

  it("disables booking button when event is sold out", () => {
    render(
      <EventCard
        event={{ ...upcomingEvent, seats_available: 0 }}
        onBook={vi.fn()}
        now={new Date("2027-08-01T00:00:00Z")}
      />,
    );

    const btn = screen.getByRole("button", { name: /Sold out/i });
    expect(btn).toBeDisabled();
  });

  it("disables booking button when event has already started", () => {
    render(
      <EventCard
        event={upcomingEvent}
        onBook={vi.fn()}
        now={new Date("2027-08-15T15:00:00Z")}
      />,
    );

    const btn = screen.getByRole("button", { name: /Event started/i });
    expect(btn).toBeDisabled();
  });
});
