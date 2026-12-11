import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { AdminPage } from "./AdminPage";

const adminEventsFixture = [
  {
    id: 1,
    event_code: "CONF-01",
    name: "Frontend Craft Conf",
    venue: "Expo Hall",
    category: "conference",
    event_datetime: "2027-09-18T09:00:00Z",
    ticket_price: 120,
    seats_available: 15,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: 2,
    event_code: "JAZZ-02",
    name: "Blue Hour Live",
    venue: "Velvet Club",
    category: "concert",
    event_datetime: "2027-09-25T20:00:00Z",
    ticket_price: 45,
    seats_available: 0,
    created_at: "2026-12-01T00:00:00Z",
  },
];

function renderAdminPage() {
  return render(
    <MemoryRouter>
      <AuthProvider>
        <ToastProvider>
          <AdminPage />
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

  it("creates a new event and surfaces duplicate event_code 409 error", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(adminEventsFixture), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ detail: "Event code already exists" }), {
          status: 409,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 3,
            event_code: "THEA-03",
            name: "Hamlet Uncut",
            venue: "Grand Stage",
            category: "theatre",
            event_datetime: "2027-10-10T19:00:00Z",
            ticket_price: 60,
            seats_available: 80,
            created_at: "2026-12-11T00:00:00Z",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderAdminPage();
    expect(await screen.findByText("Frontend Craft Conf")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /New event/i }));

    await user.type(screen.getByLabelText(/Event code/i), "CONF-01");
    await user.type(screen.getByLabelText(/Event name/i), "Hamlet Uncut");
    await user.type(screen.getByLabelText(/Venue/i), "Grand Stage");
    await user.selectOptions(screen.getByLabelText(/Category/i), "theatre");
    await user.type(screen.getByLabelText(/Date & time/i), "2027-10-10T19:00");
    await user.clear(screen.getByLabelText(/Ticket price/i));
    await user.type(screen.getByLabelText(/Ticket price/i), "60");
    await user.clear(screen.getByLabelText(/Seats available/i));
    await user.type(screen.getByLabelText(/Seats available/i), "80");

    await user.click(screen.getByRole("button", { name: "Create event" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Event code already exists");

    await user.clear(screen.getByLabelText(/Event code/i));
    await user.type(screen.getByLabelText(/Event code/i), "THEA-03");
    await user.click(screen.getByRole("button", { name: "Create event" }));

    expect(await screen.findByText("Hamlet Uncut")).toBeInTheDocument();
  });

  it("updates an event and adds seats to an event", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(adminEventsFixture), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...adminEventsFixture[0],
            name: "Frontend Craft Conf 2027",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            ...adminEventsFixture[1],
            seats_available: 25,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderAdminPage();
    await screen.findByText("Frontend Craft Conf");

    await user.click(screen.getByRole("button", { name: "Edit Frontend Craft Conf" }));
    const nameInput = screen.getByLabelText(/Event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Frontend Craft Conf 2027");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Frontend Craft Conf 2027")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add seats to Blue Hour Live" }));
    await user.click(screen.getByRole("button", { name: "+25 seats" }));
    await user.click(screen.getByRole("button", { name: "Confirm add seats" }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        "/api/events/2/add-seats",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ seats: 25 }),
        }),
      );
    });
    expect(screen.getByText("25 left")).toBeInTheDocument();
  });

  it("deletes an event and displays 409 error when bookings exist", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(adminEventsFixture), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ detail: "Cannot delete an event with existing bookings" }),
          { status: 409, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Event deleted" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    renderAdminPage();
    await screen.findByText("Frontend Craft Conf");

    await user.click(screen.getByRole("button", { name: "Delete Frontend Craft Conf" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete event" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot delete an event with existing bookings",
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));

    await user.click(screen.getByRole("button", { name: "Delete Blue Hour Live" }));
    await user.click(screen.getByRole("button", { name: "Yes, delete event" }));

    await waitFor(() => {
      expect(screen.queryByText("Blue Hour Live")).not.toBeInTheDocument();
    });
  });
});
