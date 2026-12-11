import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { EventFiltersBar, INITIAL_EVENT_FILTERS } from "./EventFiltersBar";

describe("EventFiltersBar", () => {
  it("submits name and venue filters and triggers category selection", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const onReset = vi.fn();

    render(
      <EventFiltersBar
        filters={INITIAL_EVENT_FILTERS}
        onApply={onApply}
        onReset={onReset}
        isLoading={false}
      />,
    );

    await user.type(screen.getByLabelText("Search events"), "Jazz");
    await user.type(screen.getByLabelText("Venue"), "Town Hall");
    await user.click(screen.getByRole("button", { name: "Apply filters" }));

    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Jazz",
        venue: "Town Hall",
      }),
    );

    await user.click(screen.getByRole("button", { name: "Concert" }));
    expect(onApply).toHaveBeenCalledWith(
      expect.objectContaining({
        category: "concert",
      }),
    );
  });

  it("toggles advanced date and price filters and validates invalid price range", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <EventFiltersBar
        filters={INITIAL_EVENT_FILTERS}
        onApply={onApply}
        onReset={vi.fn()}
        isLoading={false}
      />,
    );

    const toggle = screen.getByRole("button", { name: /More filters/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    await user.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await user.type(screen.getByLabelText("Min price ($)"), "100");
    await user.type(screen.getByLabelText("Max price ($)"), "50");
    await user.click(screen.getByRole("button", { name: "Apply filters" }));

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Minimum price cannot exceed maximum price.",
    );
    expect(onApply).not.toHaveBeenCalled();
  });
});
