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
  const projectedTotal =
    Number.isInteger(parsedSeats) && parsedSeats >= 1
      ? event.seats_available + parsedSeats
      : event.seats_available;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Admin authentication token is missing.");
      return;
    }

    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setError("Enter a whole number of at least 1 seat.");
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
          : "Unable to add seats. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title="Add seats to event"
      subtitle={`${event.event_code} • ${event.name}`}
      lightDismiss={!isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="flex items-center justify-between rounded-2xl border border-border bg-canvas px-4 py-3 text-sm">
          <span className="text-ink-muted">Current seats available</span>
          <span className="font-mono text-base font-bold tabular-nums text-ink">
            {event.seats_available} → {projectedTotal}
          </span>
        </div>

        {error ? <ErrorBanner message={error} /> : null}

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">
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
                +{preset} seats
              </Button>
            ))}
          </div>
        </div>

        <InputField
          label="Seats to add"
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
            Confirm add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
