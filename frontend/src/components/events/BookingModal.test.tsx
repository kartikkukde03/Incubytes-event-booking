import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EventItem } from "../../types/api";
import { BookingModal } from "./BookingModal";

const sampleEvent: EventItem = {
  id: 7,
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
  event_date: "2027-10-14",
  event_time: "08:00 PM",
  ticket_price_inr: 2000,
  total_tickets: 120,
  booked_tickets: 117,
  available_tickets: 3,
  is_featured: true,
  banner_tag: "HEADLINER",
  status: "ACTIVE",
  created_at: "2026-12-01T00:00:00Z",
};

describe("BookingModal", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("allows booking any available quantity without artificial 10-ticket cap and calculates exact price", async () => {
    const user = userEvent.setup();
    const largerEvent: EventItem = {
      ...sampleEvent,
      booked_tickets: 108,
      available_tickets: 12,
    };

    render(
      <MemoryRouter>
        <BookingModal
          event={largerEvent}
          token="jwt-user"
          holderName="aman"
          onClose={vi.fn()}
          onBooked={vi.fn()}
        />
      </MemoryRouter>,
    );

    const decBtn = screen.getByRole("button", { name: "Decrease ticket quantity" });
    const incBtn = screen.getByRole("button", { name: "Increase ticket quantity" });

    expect(decBtn).toBeDisabled();
    // 1 * 2000 = ₹2,000 (no convenience fee)
    expect(screen.getByText("₹2,000")).toBeInTheDocument();

    for (let i = 0; i < 11; i += 1) {
      await user.click(incBtn);
    }

    expect(screen.getByLabelText("Ticket quantity")).toHaveValue(12);
    expect(incBtn).toBeDisabled();
    // 12 * 2000 = ₹24,000
    expect(screen.getByText("₹24,000")).toBeInTheDocument();
  });

  it("validates STAGE10 promo code via backend, submits POST /api/events/:id/book, and renders confirmation", async () => {
    const user = userEvent.setup();
    const onBooked = vi.fn();

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            code: "STAGE10",
            discount_percent: 10,
            max_discount_inr: 500,
            is_active: true,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 99,
            booking_ref: "SP-IND-4821",
            user_id: 1,
            event_id: 7,
            quantity: 3,
            unit_price_inr: 2000,
            promo_code_applied: "STAGE10",
            discount_inr: 500,
            convenience_fee_inr: 0,
            total_paid_inr: 5500,
            status: "CONFIRMED",
            created_at: "2026-12-11T10:00:00Z",
            available_tickets: 0,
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
          holderName="aman"
          onClose={vi.fn()}
          onBooked={onBooked}
        />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Increase ticket quantity" }));
    await user.click(screen.getByRole("button", { name: "Increase ticket quantity" }));
    await user.type(screen.getByLabelText(/Promo Code/i), "stage10");
    await user.click(screen.getByRole("button", { name: "Apply" }));

    expect(await screen.findByText(/STAGE10 active/i)).toBeInTheDocument();
    expect(screen.getByText("₹5,500")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Confirm booking/i }));

    expect(await screen.findByText(/Booking Confirmed/i)).toBeInTheDocument();
    expect(screen.getByText("SP-IND-4821")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/events/7/book",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ tickets: 3, promo_code: "STAGE10" }),
      }),
    );
    expect(onBooked).toHaveBeenCalledWith(7, 3, 0);
  });

  it("displays API error inline when booking fails", async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Not enough tickets left for this event" }), {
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

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Not enough tickets left for this event",
      );
    });
  });
});
