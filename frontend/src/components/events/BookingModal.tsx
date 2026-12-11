import { CheckCircle2, MapPin, Minus, Plus, Ticket } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { createBooking, validatePromoCode } from "../../api/bookings";
import { ApiError } from "../../api/client";
import type { BookingItem, EventItem, PromoCodeItem } from "../../types/api";
import { formatCurrency, formatEventDate } from "../../utils/formatters";
import { Button } from "../ui/Button";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

interface BookingModalProps {
  event: EventItem | null;
  token: string | null;
  holderName?: string;
  onClose: () => void;
  onBooked: (eventId: number, quantityBooked: number, updatedAvailable?: number | null) => void;
}

export function BookingModal({
  event,
  token,
  holderName = "PATRON",
  onClose,
  onBooked,
}: BookingModalProps) {
  const [quantity, setQuantity] = useState(1);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<PromoCodeItem | null>(null);
  const [promoMessage, setPromoMessage] = useState<{ text: string; isError: boolean } | null>(null);
  const [checkingPromo, setCheckingPromo] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);
  const quantityInputId = useId();
  const promoInputId = useId();

  useEffect(() => {
    setQuantity(1);
    setPromoInput("");
    setAppliedPromo(null);
    setPromoMessage(null);
    setCheckingPromo(false);
    setError(null);
    setConfirmedBooking(null);
    setIsSubmitting(false);
  }, [event?.id]);

  if (!event) {
    return null;
  }

  const maxQuantity = Math.max(1, Math.min(10, event.available_tickets));
  const dateParts = formatEventDate(event.event_date, event.event_time);

  const subtotal = event.ticket_price_inr * quantity;
  const discountInr = appliedPromo
    ? Math.min(
        Math.floor((subtotal * appliedPromo.discount_percent) / 100),
        appliedPromo.max_discount_inr,
      )
    : 0;
  const convenienceFeeInr = Math.round(subtotal * 0.05);
  const totalDueInr = Math.max(0, subtotal - discountInr + convenienceFeeInr);

  const updateQuantity = (nextValue: number) => {
    if (Number.isNaN(nextValue)) {
      setQuantity(1);
      return;
    }
    const clamped = Math.min(maxQuantity, Math.max(1, Math.floor(nextValue)));
    setQuantity(clamped);
    setError(null);
  };

  const handleApplyPromo = async () => {
    const cleaned = promoInput.trim().toUpperCase();
    if (!cleaned) {
      setAppliedPromo(null);
      setPromoMessage(null);
      return;
    }
    if (!token) {
      setPromoMessage({ text: "Sign in to apply promo codes.", isError: true });
      return;
    }

    setCheckingPromo(true);
    setPromoMessage(null);
    try {
      const promo = await validatePromoCode(token, cleaned);
      setAppliedPromo(promo);
      setPromoMessage({
        text: `${promo.code} active — ${promo.discount_percent}% off (up to ${formatCurrency(promo.max_discount_inr)})`,
        isError: false,
      });
    } catch (err) {
      setAppliedPromo(null);
      setPromoMessage({
        text: err instanceof ApiError ? err.message : "Invalid promo code.",
        isError: true,
      });
    } finally {
      setCheckingPromo(false);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) {
      setError("Please sign in to complete your booking.");
      return;
    }
    if (quantity < 1 || quantity > maxQuantity) {
      setError(`Choose between 1 and ${maxQuantity} tickets.`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const booking = await createBooking(token, {
        event_id: event.id,
        quantity,
        promo_code: appliedPromo?.code ?? null,
      });
      setConfirmedBooking(booking);
      onBooked(event.id, booking.quantity, booking.available_tickets);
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
      title={confirmedBooking ? "Digital pass issued" : event.title}
      subtitle={`${event.ticket_code} • ${event.venue.name}, ${event.venue.city} • ${dateParts.fullLabel}`}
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
              Pass Added to Digital Vault
            </p>
          </div>

          <div className="border-2 border-ink bg-ink p-5 text-canvas zine-shadow">
            <div className="flex items-center justify-between border-b border-stone-700 pb-3">
              <span className="font-display text-xs font-extrabold uppercase tracking-wider text-vermilion">
                STAGEPASS // {event.ticket_code}
              </span>
              <span className="font-mono text-xs font-bold text-acid">
                {confirmedBooking.booking_ref}
              </span>
            </div>

            <div className="space-y-3 py-4">
              <p className="font-editorial text-3xl leading-none text-canvas">{event.title}</p>
              <p className="font-mono text-xs text-stone-300">
                {event.venue.name}, {event.venue.city} • {dateParts.fullLabel}
              </p>
              <div className="grid grid-cols-3 gap-3 font-mono text-xs">
                <div>
                  <span className="block text-[9px] uppercase text-stone-400">HOLDER</span>
                  <span className="font-bold uppercase text-acid">{holderName}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-stone-400">QUANTITY</span>
                  <span className="font-bold text-white">
                    {String(confirmedBooking.quantity).padStart(2, "0")} TICKETS
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-[9px] uppercase text-stone-400">TOTAL PAID</span>
                  <span className="font-bold text-acid">
                    {formatCurrency(confirmedBooking.total_paid_inr)}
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
                  {event.category} // {event.venue.venue_type}
                </span>
                <span className="border border-ink bg-acid px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
                  {event.available_tickets} tickets left
                </span>
              </div>

              <div className="flex items-center gap-2 border-y border-ink/15 py-3 font-mono text-xs text-ink-muted">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <span className="font-semibold text-ink">
                  {event.venue.name}, {event.venue.city}
                </span>
              </div>

              {error ? <ErrorBanner message={error} /> : null}

              <div className="space-y-3">
                <label
                  htmlFor={quantityInputId}
                  className="block font-mono text-xs font-bold uppercase tracking-wider text-ink"
                >
                  Select Ticket Quantity (Max {maxQuantity} per order)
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
                      max={maxQuantity}
                      step={1}
                      value={quantity}
                      onChange={(e) => updateQuantity(Number(e.target.value))}
                      className="min-h-11 w-20 border-x-2 border-ink bg-surface px-2 text-center font-mono text-lg font-extrabold tabular-nums text-ink"
                    />

                    <button
                      type="button"
                      aria-label="Increase ticket quantity"
                      disabled={quantity >= maxQuantity || isSubmitting}
                      onClick={() => updateQuantity(quantity + 1)}
                      className="flex h-11 w-11 items-center justify-center font-mono text-base font-bold text-ink transition-colors hover:bg-accent hover:text-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[1, 2, 3, 5]
                      .filter((preset) => preset <= maxQuantity)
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

              <div className="space-y-2 border-t border-ink/15 pt-4">
                <label
                  htmlFor={promoInputId}
                  className="block font-mono text-xs font-bold uppercase tracking-wider text-ink"
                >
                  Promo Code (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    id={promoInputId}
                    type="text"
                    placeholder="Enter promo code"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    className="min-h-10 flex-1 border-2 border-ink bg-canvas px-3 py-1.5 font-mono text-xs uppercase text-ink"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={checkingPromo || isSubmitting}
                    onClick={() => void handleApplyPromo()}
                  >
                    {checkingPromo ? "Checking..." : "Apply"}
                  </Button>
                </div>
                {promoMessage ? (
                  <p
                    className={`font-mono text-[11px] font-semibold ${
                      promoMessage.isError ? "text-danger" : "text-success"
                    }`}
                  >
                    {promoMessage.text}
                  </p>
                ) : null}
              </div>
            </div>

            <p className="border-t border-ink/15 pt-3 font-mono text-[11px] text-ink-muted">
              Unit rate: {formatCurrency(event.ticket_price_inr)} each • 5% box office fee applies
            </p>
          </div>

          <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-surface-muted p-5 lg:col-span-5">
            <div className="space-y-4">
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-ink-muted">
                LIVE COLLECTOR STUB PREVIEW
              </span>

              <div className="border-2 border-ink bg-ink p-4 text-canvas zine-shadow-sm">
                <div className="flex items-center justify-between border-b border-stone-700 pb-2.5">
                  <span className="font-display text-xs font-extrabold uppercase tracking-wider text-vermilion">
                    STAGEPASS // {event.ticket_code}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-acid">
                    SP-IND-PREVIEW
                  </span>
                </div>

                <div className="space-y-2.5 py-3">
                  <p className="font-editorial text-2xl leading-none text-canvas">{event.title}</p>
                  <p className="font-mono text-[11px] text-stone-300">
                    {event.venue.name}, {event.venue.city}
                  </p>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                    <div>
                      <span className="block text-[9px] uppercase text-stone-400">HOLDER</span>
                      <span className="font-bold uppercase text-acid">{holderName}</span>
                    </div>
                    <div>
                      <span className="block text-[9px] uppercase text-stone-400">ALLOCATION</span>
                      <span className="font-bold text-white">
                        {String(quantity).padStart(2, "0")} {quantity === 1 ? "TICKET" : "TICKETS"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3 border-t-2 border-dashed border-stone-600 pt-3">
                  <div className="font-mono text-[10px] text-stone-300">
                    <div>SUBTOTAL: {formatCurrency(subtotal)}</div>
                    {discountInr > 0 ? (
                      <div className="text-acid">DISCOUNT: -{formatCurrency(discountInr)}</div>
                    ) : null}
                    <div>FEE (5%): {formatCurrency(convenienceFeeInr)}</div>
                  </div>

                  <div className="text-right font-mono">
                    <span className="block text-[9px] text-stone-400">TOTAL DUE</span>
                    <span className="text-xl font-bold tabular-nums text-acid">
                      {formatCurrency(totalDueInr)}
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
                loadingText="Booking..."
              >
                Confirm booking ({formatCurrency(totalDueInr)})
              </Button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  );
}
