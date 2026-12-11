import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HostEventModal } from "./HostEventModal";

describe("HostEventModal", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("loads venues from /api/venues and submits new event to POST /api/events", async () => {
    const user = userEvent.setup();
    const onCreated = vi.fn();
    const onClose = vi.fn();

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify([
            {
              id: 1,
              name: "DY Patil Stadium",
              city: "Mumbai",
              venue_type: "Open-Air Stadium",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 9,
            ticket_code: "PK-0901",
            title: "Prateek Kuhad Live",
            subtitle: "Silhouettes Tour",
            category: "Concert",
            venue_id: 1,
            venue: {
              id: 1,
              name: "DY Patil Stadium",
              city: "Mumbai",
              venue_type: "Open-Air Stadium",
            },
            event_date: "2027-02-14",
            event_time: "08:00 PM",
            ticket_price_inr: 1999,
            total_tickets: 150,
            booked_tickets: 0,
            available_tickets: 150,
            is_featured: false,
            banner_tag: "LIVE // ON SALE",
            status: "ACTIVE",
            created_at: "2026-12-11T00:00:00Z",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <HostEventModal
        open={true}
        token="jwt-user"
        onClose={onClose}
        onCreated={onCreated}
      />,
    );

    expect(
      await screen.findByRole("option", { name: "DY Patil Stadium (Mumbai)" }),
    ).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Event Title/i), "Prateek Kuhad Live");
    await user.type(screen.getByLabelText(/Subtitle/i), "Silhouettes Tour");
    await user.type(screen.getByLabelText(/Ticket Code/i), "pk-0901");
    await user.type(screen.getByLabelText(/Event Date/i), "2027-02-14");
    await user.clear(screen.getByLabelText(/Ticket Price/i));
    await user.type(screen.getByLabelText(/Ticket Price/i), "1999");
    await user.clear(screen.getByLabelText(/Total Tickets/i));
    await user.type(screen.getByLabelText(/Total Tickets/i), "150");

    await user.click(screen.getByRole("button", { name: "Publish Event" }));

    await waitFor(() => {
      expect(onCreated).toHaveBeenCalledWith(
        expect.objectContaining({ ticket_code: "PK-0901", available_tickets: 150 }),
      );
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
