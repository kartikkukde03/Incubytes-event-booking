import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { BoxOfficeProvider } from "../context/BoxOfficeContext";
import { ToastProvider } from "../context/ToastContext";
import { AdminPage } from "./AdminPage";

const venuesFixture = [
  { id: 1, name: "DY Patil Stadium", city: "Mumbai", venue_type: "Open-Air Stadium" },
  { id: 2, name: "NCPA Tata Theatre", city: "Mumbai", venue_type: "Auditorium" },
];

const adminEventsFixture = [
  {
    id: 1,
    ticket_code: "AI-2026",
    title: "India AI & Systems Summit 2026",
    subtitle: "Sovereign AI",
    category: "Conference",
    venue_id: 1,
    venue: venuesFixture[0],
    event_date: "2027-09-18",
    event_time: "09:30 AM",
    ticket_price_inr: 1999,
    total_tickets: 250,
    booked_tickets: 175,
    available_tickets: 75,
    is_featured: false,
    banner_tag: "TECH SUMMIT",
    status: "ACTIVE",
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: 2,
    ticket_code: "ZK-0209",
    title: "Zakir Khan Live",
    subtitle: "Tathastu",
    category: "Comedy",
    venue_id: 2,
    venue: venuesFixture[1],
    event_date: "2027-09-25",
    event_time: "08:00 PM",
    ticket_price_inr: 1299,
    total_tickets: 100,
    booked_tickets: 100,
    available_tickets: 0,
    is_featured: false,
    banner_tag: "FINAL",
    status: "SOLD_OUT",
    created_at: "2026-12-01T00:00:00Z",
  },
];

function renderAdminPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <BoxOfficeProvider>
            <AdminPage />
          </BoxOfficeProvider>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("AdminPage", () => {
  beforeEach(() => {
    localStorage.setItem(
      "stagepass_auth",
      JSON.stringify({
        token: "jwt-admin",
        user: {
          id: 99,
          name: "Admin User",
          email: "admin@example.com",
          role: "admin",
          created_at: "2026-12-01T00:00:00Z",
        },
      }),
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("creates a new event and surfaces duplicate ticket_code 409 error", async () => {
    const user = userEvent.setup();
    let createAttempt = 0;
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === "/api/events" && (!init?.method || init.method === "GET")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              events: adminEventsFixture,
              category_counts: { All: 2 },
              featured_event: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      if (url === "/api/venues") {
        return Promise.resolve(
          new Response(JSON.stringify(venuesFixture), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      if (url === "/api/events" && init?.method === "POST") {
        createAttempt += 1;
        if (createAttempt === 1) {
          return Promise.resolve(
            new Response(JSON.stringify({ detail: "Ticket code already exists" }), {
              status: 409,
              headers: { "Content-Type": "application/json" },
            }),
          );
        }
        return Promise.resolve(
          new Response(
            JSON.stringify({
              id: 3,
              ticket_code: "MEA-019",
              title: "Mughal-e-Azam",
              subtitle: "Grand Musical",
              category: "Theatre",
              venue_id: 2,
              venue: venuesFixture[1],
              event_date: "2027-10-10",
              event_time: "07:00 PM",
              ticket_price_inr: 2499,
              total_tickets: 90,
              booked_tickets: 0,
              available_tickets: 90,
              is_featured: false,
              banner_tag: "LIVE // ON SALE",
              status: "ACTIVE",
              created_at: "2026-12-11T00:00:00Z",
            }),
            { status: 201, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderAdminPage();
    expect(await screen.findByText("India AI & Systems Summit 2026")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /New event/i }));
    await screen.findByRole("option", { name: "DY Patil Stadium (Mumbai)" });

    await user.type(screen.getByLabelText(/Event Title/i), "Mughal-e-Azam");
    await user.type(screen.getByLabelText(/Ticket Code/i), "AI-2026");
    await user.selectOptions(screen.getByLabelText(/Category/i), "Theatre");
    await user.type(screen.getByLabelText(/Event Date/i), "2027-10-10");

    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Ticket code already exists");

    await user.clear(screen.getByLabelText(/Ticket Code/i));
    await user.type(screen.getByLabelText(/Ticket Code/i), "MEA-019");
    await user.click(screen.getByRole("button", { name: "Create event" }));

    expect(await screen.findByText("Mughal-e-Azam")).toBeInTheDocument();
  });

  it("updates an event and adds tickets to an event", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === "/api/events" && (!init?.method || init.method === "GET")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              events: adminEventsFixture,
              category_counts: { All: 2 },
              featured_event: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      if (url === "/api/venues") {
        return Promise.resolve(
          new Response(JSON.stringify(venuesFixture), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      if (url === "/api/events/1" && init?.method === "PUT") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...adminEventsFixture[0],
              title: "India AI Summit Updated",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      if (url === "/api/events/2/add-seats" && init?.method === "POST") {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              ...adminEventsFixture[1],
              total_tickets: 125,
              available_tickets: 25,
              status: "ACTIVE",
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderAdminPage();
    await screen.findByText("India AI & Systems Summit 2026");

    await user.click(screen.getByRole("button", { name: "Edit India AI & Systems Summit 2026" }));
    const titleInput = screen.getByLabelText(/Event Title/i);
    await user.clear(titleInput);
    await user.type(titleInput, "India AI Summit Updated");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("India AI Summit Updated")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add tickets to Zakir Khan Live" }));
    await user.click(screen.getByRole("button", { name: "+25 tickets" }));
    await user.click(screen.getByRole("button", { name: "Confirm add tickets" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/events/2/add-seats",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ seats: 25 }),
        }),
      );
    });
    expect(screen.getByText("25 / 125 left")).toBeInTheDocument();
  });

  it("deletes an event and displays 409 error when bookings exist", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn((url: string, init?: RequestInit) => {
      if (url === "/api/events" && (!init?.method || init.method === "GET")) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              events: adminEventsFixture,
              category_counts: { All: 2 },
              featured_event: null,
            }),
            { status: 200, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      if (url === "/api/events/1" && init?.method === "DELETE") {
        return Promise.resolve(
          new Response(
            JSON.stringify({ detail: "Cannot delete an event with existing bookings" }),
            { status: 409, headers: { "Content-Type": "application/json" } },
          ),
        );
      }
      if (url === "/api/events/2" && init?.method === "DELETE") {
        return Promise.resolve(
          new Response(JSON.stringify({ message: "Event deleted" }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
        );
      }
      return Promise.reject(new Error(`Unexpected fetch: ${url}`));
    });
    vi.stubGlobal("fetch", fetchMock);

    renderAdminPage();
    await screen.findByText("India AI & Systems Summit 2026");

    await user.click(screen.getByRole("button", { name: "Delete India AI & Systems Summit 2026" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete event" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot delete an event with existing bookings",
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: "Delete Zakir Khan Live" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete event" }));

    await waitFor(() => {
      expect(screen.queryByText("Zakir Khan Live")).not.toBeInTheDocument();
    });
  });
});
