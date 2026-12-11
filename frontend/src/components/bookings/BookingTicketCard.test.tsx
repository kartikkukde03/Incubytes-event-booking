import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { BookingDetailItem } from "../../types/api";
import { BookingTicketCard } from "./BookingTicketCard";

const confirmedFutureBooking: BookingDetailItem = {
  id: 42,
  user_id: 1,
  event_id: 7,
  tickets: 2,
  total_price: 90,
  booked_at: "2026-12-10T10:00:00Z",
  status: "confirmed",
  event: {
    id: 7,
    event_code: "JAZZ-42",
    name: "Blue Note Quartet",
    venue: "Civic Hall",
    category: "concert",
    event_datetime: "2027-08-20T19:30:00Z",
    ticket_price: 45,
    seats_available: 10,
    created_at: "2026-12-01T00:00:00Z",
  },
};

describe("BookingTicketCard", () => {
  it("renders pass details and triggers onRequestCancel for confirmed future bookings", async () => {
    const user = userEvent.setup();
    const onRequestCancel = vi.fn();

    render(
      <BookingTicketCard
        booking={confirmedFutureBooking}
        onRequestCancel={onRequestCancel}
        now={new Date("2027-08-01T00:00:00Z")}
      />,
    );

    expect(screen.getByText("#42")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Blue Note Quartet" })).toBeInTheDocument();
    expect(screen.getByText("JAZZ-42")).toBeInTheDocument();
    expect(screen.getByText("2 tickets")).toBeInTheDocument();
    expect(screen.getByText("$90.00")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();

    const cancelBtn = screen.getByRole("button", {
      name: "Cancel booking #42 for Blue Note Quartet",
    });
    expect(cancelBtn).toBeEnabled();
    await user.click(cancelBtn);
    expect(onRequestCancel).toHaveBeenCalledWith(confirmedFutureBooking);
  });

  it("hides cancel button when booking is already cancelled or event has started", () => {
    const { rerender } = render(
      <BookingTicketCard
        booking={{ ...confirmedFutureBooking, status: "cancelled" }}
        onRequestCancel={vi.fn()}
        now={new Date("2027-08-01T00:00:00Z")}
      />,
    );

    expect(screen.getByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancel booking/i })).not.toBeInTheDocument();

    rerender(
      <BookingTicketCard
        booking={confirmedFutureBooking}
        onRequestCancel={vi.fn()}
        now={new Date("2027-08-20T20:00:00Z")}
      />,
    );

    expect(screen.getByText("Cancellation closed (event started)")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancel booking/i })).not.toBeInTheDocument();
  });

  it("flips between front gate pass and back archival record", async () => {
    const user = userEvent.setup();
    render(
      <BookingTicketCard
        booking={confirmedFutureBooking}
        holderName="Ada"
        onRequestCancel={vi.fn()}
        now={new Date("2027-08-01T00:00:00Z")}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Details" }));
    expect(screen.getByText(/ARCHIVAL RECORD \/\/ #42/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Front pass" }));
    expect(screen.getByRole("button", { name: "Details" })).toBeInTheDocument();
  });
});
