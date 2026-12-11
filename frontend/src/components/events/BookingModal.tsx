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
  holderName?: string;
  onClose: () => void;
  onBooked: (eventId: number, ticketsBooked: number) => void;
}

export function BookingModal({
  event,
  token,
  holderName = "PATRON",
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
      title={confirmedBooking ? "Digital pass issued" : event.name}
      subtitle={`${event.event_code} • ${event.venue} • ${dateParts.fullLabel}`}
      maxWidthClass={confirmedBooking ? "max-w-lg" : "max-w-4xl"}
      lightDismiss={!isSubmitting}
    >
      {confirmedBooking ? (
        <div className="space-y-5">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-12 w-12 items-center justify-center border-2 border-ink bg-acid text-ink zine-shadow-sm">
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-xs font-bold uppercase tracking-widest text-accent">
              Booking Confirmed
            </p>
            <p className="mt-1 font-editorial text-3xl text-ink">
              Pass Minted to Your Vault
            </p>
          </div>

          <div className="border-2 border-ink bg-ink p-5 text-canvas zine-shadow">
            <div className="flex items-center justify-between border-b border-stone-700 pb-3">
              <span className="font-display text-xs font-extrabold uppercase tracking-wider text-vermilion">
                STAGEPASS // ARCHIVE
              </span>
              <span className="font-mono text-xs font-bold text-acid">
                #{confirmedBooking.id}
              </span>
            </div>

            <div className="space-y-3 py-4">
              <p className="font-editorial text-3xl leading-none text-canvas">{event.name}</p>
              <div className="grid grid-cols-3 gap-3 font-mono text-xs">
                <div>
                  <span className="block text-[9px] uppercase text-stone-400">HOLDER</span>
                  <span className="font-bold uppercase text-acid">{holderName}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-stone-400">TICKETS</span>
                  <span className="font-bold text-white">{confirmedBooking.tickets}</span>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] uppercase text-stone-400">TOTAL PAID</span>
                  <span className="font-bold text-acid">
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
              className="inline-flex min-h-11 items-center justify-center gap-2 border-2 border-ink bg-ink px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-canvas zine-shadow-sm transition-colors hover:bg-accent"
            >
              <Ticket className="h-4 w-4" aria-hidden="true" />
              <span>View My Bookings</span>
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between space-y-5 border-2 border-ink bg-surface p-5 lg:col-span-7">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="bg-ink px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-acid">
                  BOX OFFICE // {event.category}
                </span>
                <span className="border border-ink bg-acid px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
                  {event.seats_available} LEFT
                </span>
              </div>

              <dl className="grid gap-2 border-y border-ink/15 py-3 font-mono text-xs text-ink-muted sm:grid-cols-3">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <dt className="sr-only">Venue</dt>
                  <dd className="truncate font-semibold text-ink">{event.venue}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <dt className="sr-only">Date</dt>
                  <dd>{dateParts.dateLabel}</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                  <dt className="sr-only">Time</dt>
                  <dd>{dateParts.timeLabel}</dd>
                </div>
              </dl>

              {error ? <ErrorBanner message={error} /> : null}

              <div className="space-y-3">
                <label
                  htmlFor={quantityInputId}
                  className="block font-mono text-xs font-bold uppercase tracking-wider text-ink"
                >
                  Select Ticket Quantity
                </label>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center border-2 border-ink bg-canvas">
                    <button
                      type="button"
                      aria-label="Decrease ticket quantity"
                      disabled={quantity <= 1 || isSubmitting}
                      onClick={() => updateQuantity(quantity - 1)}
                      className="flex h-11 w-11 items-center justify-center font-mono text-base font-bold text-ink transition-colors hover:bg-ink hover:text-canvas disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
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
                      className="min-h-11 w-20 border-x-2 border-ink bg-surface px-2 text-center font-mono text-lg font-extrabold tabular-nums text-ink"
                    />

                    <button
                      type="button"
                      aria-label="Increase ticket quantity"
                      disabled={quantity >= event.seats_available || isSubmitting}
                      onClick={() => updateQuantity(quantity + 1)}
                      className="flex h-11 w-11 items-center justify-center font-mono text-base font-bold text-ink transition-colors hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[1, 2, 4]
                      .filter((preset) => preset <= event.seats_available)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => updateQuantity(preset)}
                          className={`min-h-11 border-2 border-ink px-3 font-mono text-xs font-bold transition-colors cursor-pointer ${
                            quantity === preset
                              ? "bg-ink text-acid"
                              : "bg-canvas text-ink hover:bg-acid"
                          }`}
                        >
                          {preset}×
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>

            <p className="border-t border-ink/15 pt-3 font-mono text-[11px] text-ink-muted">
              Unit rate: {formatCurrency(event.ticket_price)} each • Max {event.seats_available} seats
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-surface-muted p-5 lg:col-span-5">
            <div className="space-y-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">
                LIVE SPECIMEN PREVIEW
              </span>

              <div className="border-2 border-ink bg-ink p-4 text-canvas zine-shadow-sm">
                <div className="flex items-center justify-between border-b border-stone-700 pb-2.5">
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-vermilion">
                    STAGEPASS // STUB
                  </span>
                  <span className="font-mono text-xs font-bold text-acid">
                    {event.event_code}
                  </span>
                </div>

                <div className="space-y-2.5 py-3">
                  <p className="font-editorial text-2xl leading-none text-canvas">{event.name}</p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div>
                      <span className="block text-[9px] uppercase text-stone-400">HOLDER</span>
                      <span className="font-bold uppercase text-acid">{holderName}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase text-stone-400">ALLOCATION</span>
                      <span className="font-bold text-white">
                        {quantity} {quantity === 1 ? "TICKET" : "TICKETS"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3 border-t-2 border-dashed border-stone-600 pt-3">
                  <svg
                    aria-hidden="true"
                    className="h-7 w-28 text-canvas"
                    viewBox="0 0 160 32"
                    fill="currentColor"
                  >
                    <rect x="0" y="0" width="3" height="32" />
                    <rect x="5" y="0" width="1" height="32" />
                    <rect x="9" y="0" width="4" height="32" />
                    <rect x="16" y="0" width="2" height="32" />
                    <rect x="21" y="0" width="5" height="32" />
                    <rect x="29" y="0" width="1" height="32" />
                    <rect x="33" y="0" width="3" height="32" />
                    <rect x="39" y="0" width="2" height="32" />
                    <rect x="44" y="0" width="4" height="32" />
                    <rect x="51" y="0" width="1" height="32" />
                    <rect x="55" y="0" width="3" height="32" />
                    <rect x="61" y="0" width="5" height="32" />
                    <rect x="69" y="0" width="2" height="32" />
                    <rect x="78" y="0" width="4" height="32" />
                    <rect x="85" y="0" width="2" height="32" />
                    <rect x="90" y="0" width="3" height="32" />
                    <rect x="100" y="0" width="5" height="32" />
                    <rect x="113" y="0" width="3" height="32" />
                    <rect x="123" y="0" width="4" height="32" />
                    <rect x="135" y="0" width="3" height="32" />
                    <rect x="141" y="0" width="5" height="32" />
                    <rect x="154" y="0" width="4" height="32" />
                  </svg>

                  <div className="text-right font-mono">
                    <span className="block text-[9px] text-stone-400">TOTAL DUE</span>
                    <span className="text-xl font-bold tabular-nums text-acid">
                      {formatCurrency(totalAmount)}
                    </span>
                  </div>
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
