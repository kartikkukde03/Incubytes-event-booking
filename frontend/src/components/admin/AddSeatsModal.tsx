import { useEffect, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { addEventSeats } from "../../api/events";
import type { EventItem } from "../../types/api";
import { Button } from "../ui/Button";
import { InputField } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

const SEAT_PRESETS = [10, 25, 50];

interface AddSeatsModalProps {
  event: EventItem | null;
  token: string | null;
  onClose: () => void;
  onSeatsAdded: (updatedEvent: EventItem, addedCount: number) => void;
}

export function AddSeatsModal({
  event,
  token,
  onClose,
  onSeatsAdded,
}: AddSeatsModalProps) {
  const [seats, setSeats] = useState("10");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSeats("10");
    setError(null);
    setIsSubmitting(false);
  }, [event?.id]);

  if (!event) {
    return null;
  }

  const parsedSeats = Number(seats);
  const projectedAvail =
    Number.isInteger(parsedSeats) && parsedSeats >= 1
      ? event.available_tickets + parsedSeats
      : event.available_tickets;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Admin authentication token is missing.");
      return;
    }

    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setError("Enter a whole number of at least 1 ticket.");
      return;
    }

    setIsSubmitting(true);
    try {
      const updated = await addEventSeats(token, event.id, { seats: parsedSeats });
      onSeatsAdded(updated, parsedSeats);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to add tickets. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title="Add ticket capacity"
      subtitle={`${event.ticket_code} • ${event.title}`}
      lightDismiss={!isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center justify-between border-2 border-ink bg-surface px-4 py-3 text-sm">
          <span className="font-mono text-xs font-bold uppercase text-ink-muted">
            Available tickets
          </span>
          <span className="font-mono text-base font-bold tabular-nums text-ink">
            {event.available_tickets} → {projectedAvail}
          </span>
        </div>

        {error ? <ErrorBanner message={error} /> : null}

        <div className="space-y-2">
          <p className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted">
            Quick presets
          </p>
          <div className="flex flex-wrap gap-2">
            {SEAT_PRESETS.map((preset) => (
              <Button
                key={preset}
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  setSeats(String(preset));
                  setError(null);
                }}
              >
                +{preset} tickets
              </Button>
            ))}
          </div>
        </div>

        <InputField
          label="Tickets to add"
          name="seats"
          type="number"
          min={1}
          step={1}
          required
          value={seats}
          onChange={(e) => {
            setSeats(e.target.value);
            setError(null);
          }}
        />

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText="Updating..."
          >
            Confirm add tickets
          </Button>
        </div>
      </form>
    </Modal>
  );
}
