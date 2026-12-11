import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { EventsPage } from "./EventsPage";

const sampleEvents = [
  {
    id: 1,
    event_code: "JAZZ-101",
    name: "Blue Note Late Night",
    venue: "Town Hall",
    category: "concert",
    event_datetime: "2027-09-10T20:00:00Z",
    ticket_price: 55,
    seats_available: 24,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: 2,
    event_code: "STAGE-202",
    name: "The Glass Menagerie",
    venue: "Lyric Theatre",
    category: "theatre",
    event_datetime: "2027-09-12T18:30:00Z",
    ticket_price: 40,
    seats_available: 0,
    created_at: "2026-12-01T00:00:00Z",
  },
];

function renderEventsPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <EventsPage />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("EventsPage", () => {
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

  it("loads and displays upcoming events from /api/events", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleEvents), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    renderEventsPage();

    expect(await screen.findByRole("heading", { name: "Blue Note Late Night" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "The Glass Menagerie" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sold out/i })).toBeDisabled();
  });

  it("searches events using /api/events/search and clears filters back to /api/events", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleEvents), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([sampleEvents[0]]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(sampleEvents), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderEventsPage();
    await screen.findByRole("heading", { name: "Blue Note Late Night" });

    await user.type(screen.getByLabelText("Search events"), "Blue Note");
    await user.click(screen.getByRole("button", { name: "Apply filters" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/events/search?name=Blue+Note",
        expect.anything(),
      );
    });
    expect(screen.queryByRole("heading", { name: "The Glass Menagerie" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "The Glass Menagerie" })).toBeInTheDocument();
    });
  });

  it("renders empty state when there are no upcoming events", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    renderEventsPage();

    expect(await screen.findByRole("heading", { name: "No upcoming events found" })).toBeInTheDocument();
  });

  it("shows error banner and retries loading when the API fails", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Database unavailable" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify([sampleEvents[0]]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderEventsPage();

    expect(await screen.findByRole("alert")).toHaveTextContent("Database unavailable");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Blue Note Late Night" })).toBeInTheDocument();
    });
  });

  it("opens BookingModal on Book click, submits tickets, and updates seats remaining", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify([sampleEvents[0]]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 50,
            user_id: 1,
            event_id: 1,
            tickets: 2,
            total_price: 110,
            booked_at: "2026-12-11T12:00:00Z",
            status: "confirmed",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderEventsPage();
    expect(await screen.findByText("24 seats left")).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Book tickets for Blue Note Late Night" }),
    );
    await user.click(screen.getByRole("button", { name: "Increase ticket quantity" }));
    await user.click(screen.getByRole("button", { name: /Confirm booking/i }));

    expect(await screen.findByText(/Booking confirmed/i)).toBeInTheDocument();
    expect(screen.getByText("22 seats left")).toBeInTheDocument();
  });

  it("supports sorting by price and filtering to available seats only", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify(sampleEvents), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    renderEventsPage();
    await screen.findByRole("heading", { name: "Blue Note Late Night" });

    await user.selectOptions(screen.getByLabelText("Sort:"), "price-asc");
    const headings = screen.getAllByRole("heading", { level: 2 });
    expect(headings[0]).toHaveTextContent("The Glass Menagerie");
    expect(headings[1]).toHaveTextContent("Blue Note Late Night");

    await user.click(screen.getByRole("button", { name: /More filters/i }));
    await user.click(screen.getByLabelText("Available seats only"));
    expect(screen.queryByRole("heading", { name: "The Glass Menagerie" })).not.toBeInTheDocument();
  });
});
