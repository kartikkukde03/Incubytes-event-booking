import { CheckCircle2, RotateCw, XCircle } from "lucide-react";
import { useState } from "react";
import type { BookingDetailItem } from "../../types/api";
import {
  formatCurrency,
  formatEventDate,
  formatTimestamp,
  isBookingCancellable,
} from "../../utils/formatters";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

interface BookingTicketCardProps {
  booking: BookingDetailItem;
  holderName?: string;
  onRequestCancel: (booking: BookingDetailItem) => void;
  now?: Date;
}

export function BookingTicketCard({
  booking,
  holderName = "PATRON",
  onRequestCancel,
  now,
}: BookingTicketCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const eventDates = formatEventDate(
    booking.event.event_date,
    booking.event.event_time,
  );
  const bookedLabel = formatTimestamp(booking.created_at);
  const isConfirmed = booking.status === "CONFIRMED";
  const cancellable = isBookingCancellable(booking, now);

  return (
    <article
      className={`animate-card perspective-1000 ${isFlipped ? "is-flipped" : ""}`}
    >
      <div className="flip-inner">
        {/* FRONT FACE: OBSIDIAN COLLECTOR PASS & BARCODE */}
        <div
          aria-hidden={isFlipped || undefined}
          className="flip-front flex min-h-[330px] flex-col justify-between border-2 border-ink bg-ink p-6 text-canvas zine-shadow"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-700 pb-3">
              <div className="flex items-center gap-2">
                <span className="bg-accent px-2 py-0.5 font-mono text-xs font-bold text-white">
                  {booking.event.ticket_code}
                </span>
                <span className="font-mono text-xs font-bold text-acid">
                  {booking.booking_ref}
                </span>
                <span className="font-mono text-[11px] uppercase text-stone-300">
                  {booking.event.category}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Badge
                  tone={isConfirmed ? "acid" : "danger"}
                  icon={
                    isConfirmed ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )
                  }
                >
                  {isConfirmed ? "Confirmed" : "Cancelled"}
                </Badge>

                <button
                  type="button"
                  tabIndex={isFlipped ? -1 : 0}
                  onClick={() => setIsFlipped(true)}
                  className="inline-flex min-h-8 items-center gap-1 border border-stone-600 bg-stone-800 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-canvas transition-colors hover:border-acid hover:bg-acid hover:text-ink cursor-pointer"
                >
                  <RotateCw className="h-3 w-3" aria-hidden="true" />
                  <span>Details</span>
                </button>
              </div>
            </div>

            <div className="mt-4">
              <h2 className="font-editorial text-3xl leading-none text-canvas sm:text-4xl">
                {booking.event.title}
              </h2>
              <p className="mt-2 font-mono text-xs text-stone-300">
                {booking.event.venue.name}, {booking.event.venue.city} • {eventDates.fullLabel}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 border border-stone-800 bg-ink-secondary p-3.5 font-mono text-xs">
              <div>
                <span className="block text-[9px] uppercase text-stone-400">HOLDER</span>
                <span className="truncate font-bold uppercase text-acid">{holderName}</span>
              </div>
              <div>
                <span className="block text-[9px] uppercase text-stone-400">QUANTITY</span>
                <span className="font-bold text-white">
                  {String(booking.quantity).padStart(2, "0")}{" "}
                  {booking.quantity === 1 ? "TICKET" : "TICKETS"}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-[9px] uppercase text-stone-400">TOTAL PAID</span>
                <span className="font-bold tabular-nums text-canvas">
                  {formatCurrency(booking.total_paid_inr)}
                </span>
              </div>
            </div>
          </div>

          <div className="stub-perforation-dark mt-5 flex flex-wrap items-center justify-between gap-4 pt-4">
            <div>
              <svg
                aria-hidden="true"
                className="h-9 w-40 text-canvas"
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
                <rect x="74" y="0" width="1" height="32" />
                <rect x="78" y="0" width="4" height="32" />
                <rect x="85" y="0" width="2" height="32" />
                <rect x="90" y="0" width="3" height="32" />
                <rect x="96" y="0" width="1" height="32" />
                <rect x="100" y="0" width="5" height="32" />
                <rect x="108" y="0" width="2" height="32" />
                <rect x="113" y="0" width="3" height="32" />
                <rect x="119" y="0" width="1" height="32" />
                <rect x="123" y="0" width="4" height="32" />
                <rect x="130" y="0" width="2" height="32" />
                <rect x="135" y="0" width="3" height="32" />
                <rect x="141" y="0" width="5" height="32" />
                <rect x="149" y="0" width="2" height="32" />
                <rect x="154" y="0" width="4" height="32" />
              </svg>
              <span className="mt-1 block font-mono text-[10px] tracking-[0.22em] text-acid">
                {booking.booking_ref}
              </span>
            </div>

            {cancellable ? (
              <Button
                type="button"
                variant="danger"
                size="sm"
                tabIndex={isFlipped ? -1 : 0}
                onClick={() => onRequestCancel(booking)}
                aria-label={`Cancel booking ${booking.booking_ref} for ${booking.event.title}`}
              >
                Cancel booking
              </Button>
            ) : isConfirmed ? (
              <p className="font-mono text-[11px] font-medium text-stone-300">
                Cancellation closed (event ended)
              </p>
            ) : null}
          </div>
        </div>

        {/* BACK FACE: ARCHIVAL BOOKING RECORD */}
        <div
          aria-hidden={!isFlipped || undefined}
          className="flip-back flex min-h-[330px] flex-col justify-between border-2 border-ink bg-surface p-6 text-ink zine-shadow"
        >
          <div>
            <div className="flex items-center justify-between border-b-2 border-ink pb-3">
              <span className="font-mono text-xs font-bold uppercase text-accent">
                ARCHIVAL RECORD // {booking.booking_ref}
              </span>
              <button
                type="button"
                tabIndex={isFlipped ? 0 : -1}
                onClick={() => setIsFlipped(false)}
                className="inline-flex min-h-8 items-center gap-1 border border-ink bg-ink px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-canvas transition-colors hover:bg-accent cursor-pointer"
              >
                <RotateCw className="h-3 w-3" aria-hidden="true" />
                <span>Front pass</span>
              </button>
            </div>

            <p className="mt-4 font-editorial text-3xl text-ink">{booking.event.title}</p>
            <dl className="mt-4 space-y-2 border-l-4 border-vermilion pl-3.5 font-mono text-xs text-ink-muted">
              <div className="flex justify-between gap-2">
                <dt className="uppercase">BOOKED AT</dt>
                <dd className="font-semibold text-ink">{bookedLabel}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="uppercase">UNIT PRICE</dt>
                <dd className="font-semibold text-ink">
                  {formatCurrency(booking.unit_price_inr)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="uppercase">CONVENIENCE FEE</dt>
                <dd className="font-semibold text-ink">
                  {formatCurrency(booking.convenience_fee_inr)}
                </dd>
              </div>
              {booking.discount_inr > 0 ? (
                <div className="flex justify-between gap-2 text-success">
                  <dt className="uppercase">PROMO ({booking.promo_code_applied})</dt>
                  <dd className="font-bold">-{formatCurrency(booking.discount_inr)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-2">
                <dt className="uppercase">VENUE</dt>
                <dd className="font-semibold text-ink">
                  {booking.event.venue.name} ({booking.event.venue.venue_type})
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex items-center justify-between border-t-2 border-ink/20 pt-4 font-mono text-[11px]">
            <span>
              VERIFIED EDITION // <strong>STAGEPASS INDIA</strong>
            </span>
            <span className="border border-ink bg-acid px-2 py-0.5 font-bold uppercase text-ink">
              {booking.status}
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
