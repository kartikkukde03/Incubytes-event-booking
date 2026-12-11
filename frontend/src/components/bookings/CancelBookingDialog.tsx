import { useEffect, useState } from "react";
import { cancelBooking } from "../../api/bookings";
import { ApiError } from "../../api/client";
import type { BookingDetailItem } from "../../types/api";
import { formatCurrency } from "../../utils/formatters";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

interface CancelBookingDialogProps {
  booking: BookingDetailItem | null;
  token: string | null;
  onClose: () => void;
  onCancelled: (bookingId: number) => void;
}

export function CancelBookingDialog({
  booking,
  token,
  onClose,
  onCancelled,
}: CancelBookingDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsSubmitting(false);
    setError(null);
  }, [booking?.id]);

  if (!booking) {
    return null;
  }

  const handleConfirmCancel = async () => {
    if (!token) {
      setError("Please sign in again to cancel this booking.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await cancelBooking(token, booking.id);
      onCancelled(booking.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to cancel booking. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(booking)}
      onClose={onClose}
      title="Cancel this booking?"
      subtitle={`Reference #${booking.id} • ${booking.event.name}`}
      lightDismiss={!isSubmitting}
    >
      <div className="space-y-5">
        <p className="text-sm leading-relaxed text-ink-muted">
          Cancelling releases your{" "}
          <strong className="font-semibold text-ink">
            {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
          </strong>{" "}
          ({formatCurrency(booking.total_price)}) back to the event&apos;s available seats.
          This action cannot be undone.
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
            Keep booking
          </Button>
          <Button
            type="button"
            variant="danger"
            isLoading={isSubmitting}
            loadingText="Cancelling..."
            onClick={() => void handleConfirmCancel()}
          >
            Yes, cancel booking
          </Button>
        </div>
      </div>
    </Modal>
  );
}
