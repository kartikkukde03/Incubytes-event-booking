import { Calendar, CheckCircle2, MapPin, Minus, Plus, Ticket } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { bookEventTickets } from "../../api/bookings";
import { ApiError } from "../../api/client";
import type { BookingItem, EventItem } from "../../types/api";
import { formatCurrency, formatEventDateTime } from "../../utils/formatters";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

interface BookingModalProps {
  event: EventItem | null;
  token: string | null;
  onClose: () => void;
  onBooked: (eventId: number, ticketsBooked: number) => void;
}

export function BookingModal({
  event,
  token,
  onClose,
  onBooked,
}: BookingModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const quantityInputId = useId();

  useEffect(() => {
    setQuantity(1);
    setError(null);
    setConfirmedBooking(null);
    setIsSubmitting(false);
  }, [event?.id]);

  if (!event) {
    return null;
  }

  const maxSeats = Math.max(1, event.seats_available);
  const dateParts = formatEventDateTime(event.event_datetime);
  const totalAmount = Math.round(event.ticket_price * quantity * 100) / 100;

  const updateQuantity = (nextValue: number) => {
    if (Number.isNaN(nextValue)) {
      setQuantity(1);
      return;
    }
    const clamped = Math.min(maxSeats, Math.max(1, Math.floor(nextValue)));
    setQuantity(clamped);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) {
      setError("Please sign in to complete your booking.");
      return;
    }
    if (quantity < 1 || quantity > event.seats_available) {
      setError(`Choose between 1 and ${event.seats_available} tickets.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const booking = await bookEventTickets(token, event.id, { tickets: quantity });
      setConfirmedBooking(booking);
      onBooked(event.id, booking.tickets);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not complete booking. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      onClose={onClose}
      title={confirmedBooking ? "Booking confirmed" : "Reserve your seats"}
      subtitle={`${event.event_code} • ${event.name}`}
      lightDismiss={!isSubmitting}
    >
      {confirmedBooking ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-emerald-300 bg-success-soft p-5">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-6 w-6 shrink-0 text-success"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="text-base font-semibold text-ink">
                  You&apos;re going to {event.name}
                </p>
                <p className="text-sm text-ink-muted">
                  Reference{" "}
                  <span className="font-mono font-semibold text-ink">
                    #{confirmedBooking.id}
                  </span>{" "}
                  • {confirmedBooking.tickets}{" "}
                  {confirmedBooking.tickets === 1 ? "ticket" : "tickets"} •{" "}
                  <span className="font-mono font-semibold text-ink">
                    {formatCurrency(confirmedBooking.total_price)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-canvas p-4 text-sm text-ink-muted">
            <p className="font-semibold text-ink">{event.venue}</p>
            <p className="mt-0.5">{dateParts.fullLabel}</p>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Keep browsing
            </Button>
            <Link
              to="/bookings"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>View My Bookings</span>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-2xl border border-border bg-canvas p-4 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                {event.category}
              </span>
              <span className="font-mono text-xs font-semibold text-ink-muted">
                {event.seats_available} seats available
              </span>
            </div>
            <p className="mt-2 font-semibold text-ink">{event.name}</p>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {dateParts.fullLabel}
              </span>
            </div>
          </div>

          {error ? <ErrorBanner message={error} /> : null}

          <div className="space-y-2">
            <label
              htmlFor={quantityInputId}
              className="block text-sm font-semibold text-ink"
            >
              Number of tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease ticket quantity"
                disabled={quantity <= 1 || isSubmitting}
                onClick={() => updateQuantity(quantity - 1)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-border-strong bg-surface text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>

              <input
                id={quantityInputId}
                aria-label="Ticket quantity"
                type="number"
                min={1}
                max={event.seats_available}
                step={1}
                value={quantity}
                onChange={(e) => updateQuantity(Number(e.target.value))}
                className="min-h-12 w-24 rounded-xl border border-border-strong bg-surface px-3 text-center font-mono text-lg font-bold tabular-nums text-ink"
              />

              <button
                type="button"
                aria-label="Increase ticket quantity"
                disabled={quantity >= event.seats_available || isSubmitting}
                onClick={() => updateQuantity(quantity + 1)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-border-strong bg-surface text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>

              <span className="text-xs text-ink-muted">
                Max {event.seats_available}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-dashed border-border pt-4 text-sm">
            <span className="text-ink-muted">
              {formatCurrency(event.ticket_price)} × {quantity}
            </span>
            <span className="font-mono text-xl font-bold tabular-nums text-ink">
              {formatCurrency(totalAmount)}
            </span>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={isSubmitting}
              loadingText="Reserving seats..."
            >
              Confirm booking ({formatCurrency(totalAmount)})
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
