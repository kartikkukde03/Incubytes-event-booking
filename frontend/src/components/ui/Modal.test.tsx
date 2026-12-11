import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("renders accessible heading and invokes onClose when close button or Escape is triggered", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();

    render(
      <Modal open={true} onClose={onClose} title="Reserve Tickets" subtitle="Select quantity">
        <p>Ticket form content</p>
      </Modal>,
    );

    const dialog = screen.getByRole("dialog", { name: "Reserve Tickets" });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText("Ticket form content")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent(dialog, new Event("cancel", { cancelable: true }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
