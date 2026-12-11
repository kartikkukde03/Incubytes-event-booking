import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BookingDetailItem } from "../../types/api";
import { BookingTicketCard } from "./BookingTicketCard";

const confirmedFutureBooking: BookingDetailItem = {
  id: 42,
  booking_ref: "SP-IND-4821",
  user_id: 1,
  event_id: 7,
  quantity: 2,
  unit_price_inr: 1499,
  promo_code_applied: null,
  discount_inr: 0,
  convenience_fee_inr: 150,
  total_paid_inr: 3148,
  status: "CONFIRMED",
  created_at: "2026-12-10T10:00:00Z",
  event: {
    id: 7,
    ticket_code: "SM-0108",
    title: "Seedhe Maut — Lunch Break Live",
    subtitle: "National Underground Rap Tour",
    category: "Concert",
    venue_id: 4,
    venue: {
      id: 4,
      name: "Jawaharlal Nehru Indoor Stadium",
      city: "New Delhi",
      venue_type: "Multi-Purpose Arena",
    },
    event_date: "2027-08-20",
    event_time: "07:30 PM",
    ticket_price_inr: 1499,
    total_tickets: 200,
    booked_tickets: 142,
    available_tickets: 58,
    is_featured: false,
    banner_tag: "NEW DELHI",
    status: "ACTIVE",
    created_at: "2026-12-01T00:00:00Z",
  },
};

describe("BookingTicketCard", () => {
  it("renders pass details, booking_ref, INR total, and triggers onRequestCancel", async () => {
    const user = userEvent.setup();
    const onRequestCancel = vi.fn();

    render(
      <BookingTicketCard
        booking={confirmedFutureBooking}
        holderName="Aman"
        onRequestCancel={onRequestCancel}
        now={new Date(2027, 7, 1)}
      />,
    );

    expect(screen.getAllByText("SP-IND-4821").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByRole("heading", { name: "Seedhe Maut — Lunch Break Live" }),
    ).toBeInTheDocument();
    expect(screen.getByText("SM-0108")).toBeInTheDocument();
    expect(screen.getByText("02 TICKETS")).toBeInTheDocument();
    expect(screen.getByText("₹3,148")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();

    const cancelBtn = screen.getByRole("button", {
      name: "Cancel booking SP-IND-4821 for Seedhe Maut — Lunch Break Live",
    });
    expect(cancelBtn).toBeEnabled();
    await user.click(cancelBtn);
    expect(onRequestCancel).toHaveBeenCalledWith(confirmedFutureBooking);
  });

  it("hides cancel button when booking is cancelled or event ended", () => {
    const { rerender } = render(
      <BookingTicketCard
        booking={{ ...confirmedFutureBooking, status: "CANCELLED" }}
        onRequestCancel={vi.fn()}
        now={new Date(2027, 7, 1)}
      />,
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancel booking/i })).not.toBeInTheDocument();

    rerender(
      <BookingTicketCard
        booking={confirmedFutureBooking}
        onRequestCancel={vi.fn()}
        now={new Date(2027, 7, 21)}
      />,
    );

    expect(screen.getByText("Cancellation closed (event ended)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancel booking/i })).not.toBeInTheDocument();
  });

  it("flips between front gate pass and back archival record", async () => {
    const user = userEvent.setup();
    render(
      <BookingTicketCard
        booking={confirmedFutureBooking}
        holderName="Aman"
        onRequestCancel={vi.fn()}
        now={new Date(2027, 7, 1)}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText(/ARCHIVAL RECORD \/\/ SP-IND-4821/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Front pass" }));
    expect(screen.getByRole("button", { name: "Details" })).toBeInTheDocument();
  });
});
