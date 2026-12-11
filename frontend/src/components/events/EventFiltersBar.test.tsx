import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventFiltersBar, INITIAL_EVENT_FILTERS } from "./EventFiltersBar";

const sampleVenues = [
  { id: 1, name: "DY Patil Stadium", city: "Mumbai", venue_type: "Open-Air Stadium" },
  { id: 2, name: "NCPA Tata Theatre", city: "Mumbai", venue_type: "Auditorium" },
];

describe("EventFiltersBar", () => {
  it("submits search query and triggers venue and category selection", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFiltersBar
        filters={INITIAL_EVENT_FILTERS}
        venues={sampleVenues}
        categoryCounts={{ All: 8, Concert: 4, Comedy: 1 }}
        resultCount={8}
        onApply={onApply}
        onReset={vi.fn()}
        isLoading={false}
      />,
    );

    await user.type(screen.getByLabelText("Search events"), "Diljit");
    await user.click(screen.getByRole("button", { name: "Search" }));
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ search: "Diljit" }),
    );

    await user.selectOptions(screen.getByLabelText("Venue"), "1");
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ venueId: "1" }),
    );

    await user.click(screen.getByRole("button", { name: /Concert/i }));
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({ category: "Concert" }),
    );
  });
});
