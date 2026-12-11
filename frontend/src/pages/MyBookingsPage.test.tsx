import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { MyBookingsPage } from "./MyBookingsPage";

const bookingsFixture = [
  {
    id: 11,
    user_id: 1,
    event_id: 3,
    tickets: 2,
    total_price: 110,
    booked_at: "2026-12-10T11:00:00Z",
    status: "confirmed",
    event: {
      id: 3,
      event_code: "ROCK-03",
      name: "Midnight Echoes",
      venue: "Warehouse Live",
      category: "concert",
      event_datetime: "2027-11-05T20:00:00Z",
      ticket_price: 55,
      seats_available: 18,
      created_at: "2026-12-01T00:00:00Z",
    },
  },
  {
    id: 12,
    user_id: 1,
    event_id: 4,
    tickets: 1,
    total_price: 30,
    booked_at: "2026-12-09T11:00:00Z",
    status: "cancelled",
    event: {
      id: 4,
      event_code: "PLAY-04",
      name: "Stage Craft",
      venue: "Studio B",
      category: "theatre",
      event_datetime: "2027-11-12T18:00:00Z",
      ticket_price: 30,
      seats_available: 40,
      created_at: "2026-12-01T00:00:00Z",
    },
  },
];

function renderMyBookings() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <MyBookingsPage />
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
          name: "Ada",
          email: "ada@example.com",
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

  it("loads bookings, filters by status tabs, and cancels a confirmed booking", async () => {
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
            user_id: 1,
            event_id: 3,
            tickets: 2,
            total_price: 110,
            booked_at: "2026-12-10T11:00:00Z",
            status: "cancelled",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderMyBookings();

    expect(await screen.findByRole("heading", { name: "Midnight Echoes" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Stage Craft" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Confirmed \(1\)/i }));
    expect(screen.getByRole("heading", { name: "Midnight Echoes" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Stage Craft" })).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Cancel booking #11 for Midnight Echoes" }),
    );
    await user.click(screen.getByRole("button", { name: "Yes, cancel booking" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/bookings/11/cancel",
        expect.objectContaining({ method: "POST" }),
      );
    });
    expect(screen.getByText(/No confirmed bookings/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Cancelled \(2\)/i }));
    expect(screen.getByRole("heading", { name: "Midnight Echoes" })).toBeInTheDocument();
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
    expect(screen.getByRole("link", { name: "Browse upcoming events" })).toHaveAttribute("href", "/");
  });
});
