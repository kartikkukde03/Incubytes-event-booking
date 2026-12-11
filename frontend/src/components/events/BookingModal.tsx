import { Calendar, CheckCircle2, Clock, MapPin, Minus, Plus, Ticket } from "lucide-react";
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
      title={confirmedBooking ? "Digital pass issued" : "Reserve your seats"}
      subtitle={`${event.event_code} • ${event.name}`}
      maxWidthClass={confirmedBooking ? "max-w-lg" : "max-w-2xl"}
      lightDismiss={!isSubmitting}
    >
      {confirmedBooking ? (
        <div className="space-y-5">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-success-soft text-success">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-widest text-accent">
              Booking Confirmed
            </p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              Your Digital Pass is Ready
            </p>
          </div>

          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-editorial)]">
            <div className="flex items-center justify-between bg-ink px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <span className="rounded bg-accent px-2 py-0.5 font-mono text-xs font-bold text-white">
                  {event.event_code}
                </span>
                <span className="text-xs font-medium capitalize text-stone-300">
                  {event.category}
                </span>
              </div>
              <span className="font-mono text-xs font-semibold text-orange-300">
                #{confirmedBooking.id}
              </span>
            </div>

            <div className="space-y-4 p-5">
              <div>
                <p className="font-display text-xl font-bold text-ink">{event.name}</p>
                <p className="mt-0.5 text-xs text-ink-muted">
                  {event.venue} • {dateParts.fullLabel}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-canvas p-3.5 text-xs">
                <div>
                  <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                    Status
                  </span>
                  <span className="font-semibold capitalize text-success">
                    {confirmedBooking.status}
                  </span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                    Tickets
                  </span>
                  <span className="font-mono font-bold text-ink">
                    {confirmedBooking.tickets}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                    Total Paid
                  </span>
                  <span className="font-mono font-bold text-ink">
                    {formatCurrency(confirmedBooking.total_price)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Keep browsing
            </Button>
            <Link
              to="/bookings"
              onClick={onClose}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-stone-800"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>View My Bookings</span>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-12">
          <div className="space-y-4 rounded-2xl border border-border bg-canvas/70 p-4 md:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-md bg-ink px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-white">
                {event.category}
              </span>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-success">
                {event.seats_available} seats left
              </span>
            </div>

            <div>
              <p className="font-display text-lg font-bold text-ink">{event.name}</p>
              <dl className="mt-2.5 space-y-1.5 text-xs text-ink-muted">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <dt className="sr-only">Venue</dt>
                  <dd>{event.venue}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <dt className="sr-only">Date</dt>
                  <dd>{dateParts.dateLabel}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <dt className="sr-only">Time</dt>
                  <dd>{dateParts.timeLabel}</dd>
                </div>
              </dl>
            </div>

            <div className="border-t border-border pt-4">
              <label
                htmlFor={quantityInputId}
                className="block text-xs font-semibold uppercase tracking-wider text-ink-muted"
              >
                Number of tickets
              </label>
              <div className="mt-2.5 flex items-center gap-2.5">
                <button
                  type="button"
                  aria-label="Decrease ticket quantity"
                  disabled={quantity <= 1 || isSubmitting}
                  onClick={() => updateQuantity(quantity - 1)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-border-strong bg-surface text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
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
                  className="min-h-11 w-20 rounded-xl border border-border-strong bg-surface px-2 text-center font-mono text-lg font-bold tabular-nums text-ink"
                />

                <button
                  type="button"
                  aria-label="Increase ticket quantity"
                  disabled={quantity >= event.seats_available || isSubmitting}
                  onClick={() => updateQuantity(quantity + 1)}
                  className="flex h-11 w-11 items-center justify-center rounded-xl border border-border-strong bg-surface text-ink transition-colors hover:bg-surface-muted disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
              <p className="mt-2 text-[11px] text-ink-subtle">
                Up to {event.seats_available} seats available for this show
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 md:col-span-6">
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-ink">
                Order Summary
              </h2>

              {error ? <ErrorBanner message={error} /> : null}

              <div className="space-y-2 rounded-2xl border border-border bg-canvas/50 p-4 text-xs">
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Price per ticket</span>
                  <span className="font-mono font-semibold text-ink">
                    {formatCurrency(event.ticket_price)} each
                  </span>
                </div>
                <div className="flex items-center justify-between text-ink-muted">
                  <span>Quantity</span>
                  <span className="font-mono font-semibold text-ink">× {quantity}</span>
                </div>
              </div>

              <div className="modal-ticket-divider mt-4 pt-4">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-semibold text-ink">Total Due</span>
                  <span className="font-display text-2xl font-bold tabular-nums text-ink">
                    {formatCurrency(totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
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
                loadingText="Reserving..."
              >
                Confirm booking ({formatCurrency(totalAmount)})
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
