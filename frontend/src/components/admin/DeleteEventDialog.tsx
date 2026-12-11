import { useEffect, useState } from "react";
import { ApiError } from "../../api/client";
import { deleteEvent } from "../../api/events";
import type { EventItem } from "../../types/api";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

interface DeleteEventDialogProps {
  event: EventItem | null;
  token: string | null;
  onClose: () => void;
  onDeleted: (eventId: number) => void;
}

export function DeleteEventDialog({
  event,
  token,
  onClose,
  onDeleted,
}: DeleteEventDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsSubmitting(false);
    setError(null);
  }, [event?.id]);

  if (!event) {
    return null;
  }

  const handleConfirmDelete = async () => {
    if (!token) {
      setError("Admin authentication token is missing.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await deleteEvent(token, event.id);
      onDeleted(event.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to delete event. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title="Delete this event?"
      subtitle={`${event.ticket_code} • ${event.title}`}
      lightDismiss={!isSubmitting}
    >
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-ink-muted">
          This permanently removes <strong className="text-ink">{event.title}</strong> from
          the schedule. Events that already have bookings cannot be deleted.
        </p>

        {error ? <ErrorBanner message={error} /> : null}

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            autoFocus
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isSubmitting}
            loadingText="Deleting..."
            onClick={() => void handleConfirmDelete()}
          >
            Yes, delete event
          </Button>
        </div>
      </div>
    </Modal>
  );
}
