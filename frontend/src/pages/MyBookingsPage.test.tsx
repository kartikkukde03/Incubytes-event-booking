import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { BoxOfficeProvider } from "../context/BoxOfficeContext";
import { ToastProvider } from "../context/ToastContext";
import { MyBookingsPage } from "./MyBookingsPage";

const bookingsFixture = [
  {
    id: 11,
    booking_ref: "SP-IND-1101",
    user_id: 1,
    event_id: 3,
    quantity: 3,
    unit_price_inr: 3499,
    promo_code_applied: "STAGE10",
    discount_inr: 500,
    convenience_fee_inr: 525,
    total_paid_inr: 10522,
    status: "CONFIRMED",
    created_at: "2026-12-10T11:00:00Z",
    event: {
      id: 3,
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
      event_date: "2027-11-05",
      event_time: "08:00 PM",
      ticket_price_inr: 3499,
      total_tickets: 120,
      booked_tickets: 87,
      available_tickets: 33,
      is_featured: true,
      banner_tag: "HEADLINER",
      status: "ACTIVE",
      created_at: "2026-12-01T00:00:00Z",
    },
  },
  {
    id: 12,
    booking_ref: "SP-IND-1102",
    user_id: 1,
    event_id: 4,
    quantity: 1,
    unit_price_inr: 1299,
    promo_code_applied: null,
    discount_inr: 0,
    convenience_fee_inr: 65,
    total_paid_inr: 1364,
    status: "CANCELLED",
    created_at: "2026-12-09T11:00:00Z",
    event: {
      id: 4,
      ticket_code: "ZK-0209",
      title: "Zakir Khan — Tathastu Live",
      subtitle: "Stand-Up Special",
      category: "Comedy",
      venue_id: 2,
      venue: {
        id: 2,
        name: "NCPA Tata Theatre",
        city: "Mumbai",
        venue_type: "Performing Arts Auditorium",
      },
      event_date: "2027-11-12",
      event_time: "08:00 PM",
      ticket_price_inr: 1299,
      total_tickets: 100,
      booked_tickets: 89,
      available_tickets: 11,
      is_featured: false,
      banner_tag: "FINAL FEW",
      status: "ACTIVE",
      created_at: "2026-12-01T00:00:00Z",
    },
  },
];

function renderMyBookings() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <BoxOfficeProvider>
            <MyBookingsPage />
          </BoxOfficeProvider>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("MyBookingsPage", () => {
  beforeEach(() => {
    localStorage.setItem(
      "stagepass_auth",
      JSON.stringify({
        token: "jwt-user",
        user: {
          id: 1,
          name: "Aman",
          email: "aman@example.com",
          role: "user",
          created_at: "2026-12-01T00:00:00Z",
        },
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("loads bookings, filters by status tabs, and cancels via PATCH /api/bookings/:id/cancel", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(bookingsFixture), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 11,
            booking_ref: "SP-IND-1101",
            user_id: 1,
            event_id: 3,
            quantity: 3,
            unit_price_inr: 3499,
            promo_code_applied: "STAGE10",
            discount_inr: 500,
            convenience_fee_inr: 525,
            total_paid_inr: 10522,
            status: "CANCELLED",
            created_at: "2026-12-10T11:00:00Z",
            available_tickets: 36,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderMyBookings();

    expect(await screen.findByRole("heading", { name: "Diljit Dosanjh" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Zakir Khan — Tathastu Live" }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Confirmed \(1\)/i }));
    expect(screen.getByRole("heading", { name: "Diljit Dosanjh" })).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Zakir Khan — Tathastu Live" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Cancel booking SP-IND-1101 for Diljit Dosanjh" }),
    );
    await user.click(screen.getByRole("button", { name: "Yes, cancel booking" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bookings/11/cancel",
        expect.objectContaining({ method: "PATCH" }),
      );
    });
    expect(screen.getByText(/No confirmed bookings/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Cancelled \(2\)/i }));
    expect(screen.getByRole("heading", { name: "Diljit Dosanjh" })).toBeInTheDocument();
  });

  it("shows empty state with link to browse events when user has no bookings", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    renderMyBookings();

    expect(await screen.findByRole("heading", { name: "No bookings yet" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Browse upcoming events" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
