import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { BoxOfficeProvider } from "../context/BoxOfficeContext";
import { ToastProvider } from "../context/ToastContext";
import { EventsPage } from "./EventsPage";

const sampleVenues = [
  { id: 1, name: "DY Patil Stadium", city: "Mumbai", venue_type: "Open-Air Stadium" },
  { id: 2, name: "NCPA Tata Theatre", city: "Mumbai", venue_type: "Auditorium" },
];

const sampleEvents = [
  {
    id: 1,
    ticket_code: "DDJ-0032",
    title: "Diljit Dosanjh",
    subtitle: "Dil-Luminati India Tour",
    category: "Concert",
    venue_id: 1,
    venue: sampleVenues[0],
    event_date: "2027-09-10",
    event_time: "08:00 PM",
    ticket_price_inr: 3499,
    total_tickets: 120,
    booked_tickets: 84,
    available_tickets: 36,
    is_featured: true,
    banner_tag: "HEADLINER",
    status: "ACTIVE",
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: 2,
    ticket_code: "MEA-019",
    title: "Mughal-e-Azam: The Grand Musical",
    subtitle: "Classical Stage Production",
    category: "Theatre",
    venue_id: 2,
    venue: sampleVenues[1],
    event_date: "2027-09-12",
    event_time: "07:00 PM",
    ticket_price_inr: 2499,
    total_tickets: 90,
    booked_tickets: 90,
    available_tickets: 0,
    is_featured: false,
    banner_tag: "GALA REVIVAL",
    status: "SOLD_OUT",
    created_at: "2026-12-01T00:00:00Z",
  },
];

function renderEventsPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <BoxOfficeProvider>
            <EventsPage />
          </BoxOfficeProvider>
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

  it("loads dynamic feed, featured banner, category counts, and venues from backend", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string) => {
        if (url.startsWith("/api/venues")) {
          return Promise.resolve(
            new Response(JSON.stringify(sampleVenues), {
              status: 200,
              headers: { "Content-Type": "application/json" },
            }),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              events: sampleEvents,
              category_counts: { All: 2, Concert: 1, Theatre: 1 },
              featured_event: sampleEvents[0],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }),
    );

    renderEventsPage();

    expect(await screen.findByRole("heading", { name: "Diljit Dosanjh" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Mughal-e-Azam: The Grand Musical" }),
    ).toBeInTheDocument();
    expect(screen.getByText("36 tickets left")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Sold out/i })).toBeDisabled();
  });

  it("filters events via GET /api/events query params and resets cleanly", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string) => {
      if (url.startsWith("/api/venues")) {
        return Promise.resolve(
          new Response(JSON.stringify(sampleVenues), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      if (url.includes("search=Diljit")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              events: [sampleEvents[0]],
              category_counts: { All: 2, Concert: 1, Theatre: 1 },
              featured_event: sampleEvents[0],
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            events: sampleEvents,
            category_counts: { All: 2, Concert: 1, Theatre: 1 },
            featured_event: sampleEvents[0],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    renderEventsPage();
    await screen.findByRole("heading", { name: "Diljit Dosanjh" });

    await user.type(screen.getByLabelText("Search events"), "Diljit");
    await user.click(screen.getByRole("button", { name: "Search" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/events/search?search=Diljit&sort=date-asc",
        expect.anything(),
      );
    });
    expect(
      screen.queryByRole("heading", { name: "Mughal-e-Azam: The Grand Musical" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Mughal-e-Azam: The Grand Musical" }),
      ).toBeInTheDocument();
    });
  });

  it("opens BookingModal on Book click, books 3 tickets, and decrements live ticket count", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string) => {
      if (url.startsWith("/api/venues")) {
        return Promise.resolve(
          new Response(JSON.stringify(sampleVenues), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      if (url === "/api/events/1/book") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 50,
              booking_ref: "SP-IND-9111",
              user_id: 1,
              event_id: 1,
              quantity: 3,
              unit_price_inr: 3499,
              promo_code_applied: null,
              discount_inr: 0,
              convenience_fee_inr: 0,
              total_paid_inr: 10497,
              status: "CONFIRMED",
              created_at: "2026-12-11T12:00:00Z",
              available_tickets: 33,
            }),
            { status: 201, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.resolve(
        new Response(
          JSON.stringify({
            events: [sampleEvents[0]],
            category_counts: { All: 1, Concert: 1 },
            featured_event: sampleEvents[0],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    renderEventsPage();
    expect(await screen.findByText("36 tickets left")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Book tickets for Diljit Dosanjh" }));
    await user.click(screen.getByRole("button", { name: "Increase ticket quantity" }));
    await user.click(screen.getByRole("button", { name: "Increase ticket quantity" }));
    await user.click(screen.getByRole("button", { name: /Confirm booking/i }));

    expect(await screen.findByText(/Booking Confirmed/i)).toBeInTheDocument();
    expect(screen.getByText("33 tickets left")).toBeInTheDocument();
  });
});
