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
    <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-2xs md:flex-row">
      <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-ink">
              #{booking.id}
            </span>
            <span className="rounded-md border border-border bg-canvas px-2 py-0.5 font-mono text-xs font-semibold text-ink-muted">
              {booking.event.event_code}
            </span>
            <Badge tone="neutral" className="capitalize">
              {booking.event.category}
            </Badge>
          </div>

          <h2 className="mt-3 text-xl font-semibold text-ink sm:text-2xl">
            {booking.event.name}
          </h2>

          <dl className="mt-3 grid gap-2 text-sm text-ink-muted sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
              <dt className="sr-only">Venue</dt>
              <dd className="truncate">{booking.event.venue}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
              <dt className="sr-only">Event date and time</dt>
              <dd>{eventDates.fullLabel}</dd>
            </div>
          </dl>
        </div>

        <p className="mt-4 text-xs text-ink-subtle">
          Booked on {bookedDates.fullLabel}
        </p>
      </div>

      <div aria-hidden="true" className="ticket-perforation shrink-0" />

      <div className="flex flex-col justify-between gap-4 bg-canvas/70 p-5 sm:p-6 md:w-64 md:shrink-0">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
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
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-ink-muted">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              {booking.tickets} {booking.tickets === 1 ? "ticket" : "tickets"}
            </span>
          </div>

          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
              Total Paid
            </p>
            <p className="font-mono text-2xl font-bold tabular-nums text-ink">
              {formatCurrency(booking.total_price)}
            </p>
          </div>
        </div>

        <div>
          {cancellable ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full border-red-300 text-danger hover:bg-danger-soft"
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
