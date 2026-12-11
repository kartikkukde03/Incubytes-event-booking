import {
  Calendar,
  CheckCircle2,
  MapPin,
  Ticket,
  XCircle,
} from "lucide-react";
import type { BookingDetailItem } from "../../types/api";
import {
  formatCurrency,
  formatEventDateTime,
  isBookingCancellable,
} from "../../utils/formatters";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

interface BookingTicketCardProps {
  booking: BookingDetailItem;
  onRequestCancel: (booking: BookingDetailItem) => void;
  now?: Date;
}

export function BookingTicketCard({
  booking,
  onRequestCancel,
  now,
}: BookingTicketCardProps) {
  const eventDates = formatEventDateTime(booking.event.event_datetime);
  const bookedDates = formatEventDateTime(booking.booked_at);
  const isConfirmed = booking.status === "confirmed";
  const cancellable = isBookingCancellable(booking, now);

  return (
    <article className="animate-card flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-editorial)]">
      <div className="flex items-center justify-between bg-ink px-5 py-3.5 text-white">
        <div className="flex items-center gap-2.5">
          <span className="rounded-md bg-accent px-2.5 py-0.5 font-mono text-xs font-bold text-white">
            {booking.event.event_code}
          </span>
          <span className="text-xs font-medium capitalize text-stone-300">
            {booking.event.category}
          </span>
        </div>
        <span className="font-mono text-xs font-semibold text-orange-300">
          #{booking.id}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold text-ink sm:text-2xl">
                {booking.event.name}
              </h2>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                  {booking.event.venue}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
                  {eventDates.fullLabel}
                </span>
              </p>
            </div>

            <Badge
              tone={isConfirmed ? "success" : "danger"}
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
          </div>

          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-border bg-canvas p-3.5">
            <div>
              <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                Booked
              </span>
              <span className="text-xs font-semibold text-ink">
                {bookedDates.dateLabel}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                Seats
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-accent">
                <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
              </span>
            </div>
            <div className="text-right">
              <span className="block font-mono text-[10px] uppercase text-ink-subtle">
                Total Paid
              </span>
              <span className="font-mono text-xs font-bold tabular-nums text-ink">
                {formatCurrency(booking.total_price)}
              </span>
            </div>
          </div>
        </div>

        <div className="ticket-divider mt-5 flex flex-wrap items-center justify-between gap-4 pt-4">
          <div className="flex flex-col">
            <svg
              aria-hidden="true"
              className="h-9 w-40 text-ink"
              viewBox="0 0 180 40"
              fill="currentColor"
            >
              <rect x="0" y="0" width="3" height="40" />
              <rect x="6" y="0" width="1" height="40" />
              <rect x="10" y="0" width="4" height="40" />
              <rect x="17" y="0" width="2" height="40" />
              <rect x="23" y="0" width="1" height="40" />
              <rect x="27" y="0" width="5" height="40" />
              <rect x="35" y="0" width="2" height="40" />
              <rect x="41" y="0" width="3" height="40" />
              <rect x="47" y="0" width="1" height="40" />
              <rect x="52" y="0" width="4" height="40" />
              <rect x="59" y="0" width="2" height="40" />
              <rect x="65" y="0" width="3" height="40" />
              <rect x="72" y="0" width="1" height="40" />
              <rect x="76" y="0" width="5" height="40" />
              <rect x="84" y="0" width="2" height="40" />
              <rect x="90" y="0" width="1" height="40" />
              <rect x="95" y="0" width="4" height="40" />
              <rect x="102" y="0" width="2" height="40" />
              <rect x="108" y="0" width="3" height="40" />
              <rect x="114" y="0" width="1" height="40" />
              <rect x="119" y="0" width="5" height="40" />
              <rect x="128" y="0" width="2" height="40" />
              <rect x="134" y="0" width="3" height="40" />
              <rect x="140" y="0" width="1" height="40" />
              <rect x="145" y="0" width="4" height="40" />
              <rect x="153" y="0" width="2" height="40" />
              <rect x="159" y="0" width="3" height="40" />
              <rect x="166" y="0" width="1" height="40" />
              <rect x="171" y="0" width="4" height="40" />
              <rect x="178" y="0" width="2" height="40" />
            </svg>
            <span className="mt-1 font-mono text-[10px] tracking-[0.2em] text-ink-subtle">
              PASS-{booking.id}-{booking.event.event_code}
            </span>
          </div>

          {cancellable ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="border-red-300 text-danger hover:bg-danger-soft"
              onClick={() => onRequestCancel(booking)}
              aria-label={`Cancel booking #${booking.id} for ${booking.event.name}`}
            >
              Cancel booking
            </Button>
          ) : isConfirmed ? (
            <p className="text-xs font-medium text-ink-subtle">
              Cancellation closed (event started)
            </p>
          ) : null}
        </div>
      </div>
    </article>
  );
}
