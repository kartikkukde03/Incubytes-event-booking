import { Calendar, Clock, MapPin, Ticket } from "lucide-react";
import type { EventItem } from "../../types/api";
import {
  formatCurrency,
  formatEventDateTime,
  getEventBookingState,
} from "../../utils/formatters";
import { Badge, type BadgeTone } from "../ui/Badge";
import { Button } from "../ui/Button";

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  now?: Date;
}

const availabilityBadgeTone: Record<string, BadgeTone> = {
  available: "success",
  low: "warning",
  "sold-out": "danger",
  started: "neutral",
};

export function EventCard({ event, onBook, now }: EventCardProps) {
  const dateParts = formatEventDateTime(event.event_datetime);
  const bookingState = getEventBookingState(event, now);

  return (
    <article className="flex h-full flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-2xs transition-colors hover:border-border-strong">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold tracking-wide text-ink">
              {event.event_code}
            </span>
            <Badge tone="neutral" className="capitalize">
              {event.category}
            </Badge>
          </div>

          <div
            aria-hidden="true"
            className="flex shrink-0 flex-col items-center rounded-xl border border-border bg-canvas px-2.5 py-1.5 text-center leading-none"
          >
            <span className="font-mono text-[10px] font-semibold tracking-wider text-accent">
              {dateParts.monthShort}
            </span>
            <span className="mt-0.5 font-mono text-lg font-bold tabular-nums text-ink">
              {dateParts.dayOfMonth}
            </span>
          </div>
        </div>

        <h2 className="mt-4 text-xl font-semibold leading-snug text-ink">
          {event.name}
        </h2>

        <dl className="mt-3 space-y-1.5 text-sm text-ink-muted">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <dt className="sr-only">Venue</dt>
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <dt className="sr-only">Date</dt>
            <dd>{dateParts.dateLabel}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 shrink-0 text-ink-subtle" aria-hidden="true" />
            <dt className="sr-only">Time</dt>
            <dd>{dateParts.timeLabel}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-border pt-4">
        <div className="space-y-1">
          <p className="font-mono text-lg font-bold tabular-nums text-ink">
            {formatCurrency(event.ticket_price)}
          </p>
          <Badge tone={availabilityBadgeTone[bookingState.tone]}>
            {bookingState.statusLabel}
          </Badge>
        </div>

        <Button
          type="button"
          size="md"
          disabled={!bookingState.bookable}
          onClick={() => onBook(event)}
          aria-label={
            bookingState.bookable
              ? `Book tickets for ${event.name}`
              : `${bookingState.reason} for ${event.name}`
          }
        >
          <Ticket className="h-4 w-4" aria-hidden="true" />
          <span>{bookingState.bookable ? "Book" : bookingState.reason}</span>
        </Button>
      </div>
    </article>
  );
}
