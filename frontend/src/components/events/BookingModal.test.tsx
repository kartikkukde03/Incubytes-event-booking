import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventItem } from "../../types/api";
import { BookingModal } from "./BookingModal";

const sampleEvent: EventItem = {
  id: 7,
  event_code: "SYMPH-07",
  name: "Autumn Chamber Symphony",
  venue: "Philharmonic Hall",
  category: "concert",
  event_datetime: "2027-10-14T19:00:00Z",
  ticket_price: 42.5,
  seats_available: 3,
  created_at: "2026-12-01T00:00:00Z",
};

describe("BookingModal", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adjusts ticket quantity within 1..seats_available and updates total price", async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <BookingModal
          event={sampleEvent}
          token="jwt-user"
          onClose={vi.fn()}
          onBooked={vi.fn()}
        />
      </MemoryRouter>,
    );

    const decBtn = screen.getByRole("button", { name: "Decrease ticket quantity" });
    const incBtn = screen.getByRole("button", { name: "Increase ticket quantity" });

    expect(decBtn).toBeDisabled();
    expect(screen.getByText("$42.50")).toBeInTheDocument();

    await user.click(incBtn);
    await user.click(incBtn);

    expect(screen.getByLabelText("Ticket quantity")).toHaveValue(3);
    expect(incBtn).toBeDisabled();
    expect(screen.getByText("$127.50")).toBeInTheDocument();
  });

  it("submits booking request and displays confirmation summary", async () => {
    const user = userEvent.setup();
    const onBooked = vi.fn();

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: 99,
          user_id: 1,
          event_id: 7,
          tickets: 2,
          total_price: 85,
          booked_at: "2026-12-11T10:00:00Z",
          status: "confirmed",
        }),
        { status: 201, headers: { "Content-Type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <MemoryRouter>
        <BookingModal
          event={sampleEvent}
          token="jwt-user"
          onClose={vi.fn()}
          onBooked={onBooked}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Increase ticket quantity" }));
    await user.click(screen.getByRole("button", { name: /Confirm booking/i }));

    await waitFor(() => {
      expect(screen.getByText(/Booking confirmed/i)).toBeInTheDocument();
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/events/7/book",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ tickets: 2 }),
      }),
    );
    expect(onBooked).toHaveBeenCalledWith(7, 2);
    expect(screen.getByRole("link", { name: "View My Bookings" })).toHaveAttribute(
      "href",
      "/bookings",
    );
  });

  it("displays API error inline when booking fails", async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Not enough seats available (1 remaining)" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    render(
      <MemoryRouter>
        <BookingModal
          event={sampleEvent}
          token="jwt-user"
          onClose={vi.fn()}
          onBooked={vi.fn()}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: /Confirm booking/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Not enough seats available (1 remaining)",
    );
  });
});
