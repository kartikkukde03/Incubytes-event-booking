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

const categoryBannerGradients: Record<string, string> = {
  concert: "bg-gradient-to-r from-[#5c220c] via-[#9a3412] to-[#c2410c]",
  conference: "bg-gradient-to-r from-[#1c1917] via-[#292524] to-[#78350f]",
  sports: "bg-gradient-to-r from-[#450a0a] via-[#7c2d12] to-[#1c1917]",
  theatre: "bg-gradient-to-r from-[#4c0519] via-[#292524] to-[#451a03]",
};

export function EventCard({ event, onBook, now }: EventCardProps) {
  const dateParts = formatEventDateTime(event.event_datetime);
  const bookingState = getEventBookingState(event, now);
  const bannerStyle =
    categoryBannerGradients[event.category.toLowerCase()] ??
    "bg-gradient-to-r from-[#1c1917] via-[#44403c] to-[#7c2d12]";

  return (
    <article className="animate-card group flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-editorial)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[var(--shadow-editorial-hover)]">
      <div>
        <div className={`relative flex h-24 items-start justify-between overflow-hidden p-4 ${bannerStyle}`}>
          <svg
            aria-hidden="true"
            viewBox="0 0 300 110"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
          >
            <path
              d="M0 80 Q 75 20, 150 70 T 300 40"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
            <path
              d="M0 95 Q 90 40, 180 85 T 300 60"
              fill="none"
              stroke="#FDBA74"
              strokeWidth="1"
            />
          </svg>

          <div className="relative flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-white/95 px-2.5 py-1 font-mono text-[11px] font-bold tracking-wide text-ink shadow-2xs">
              {event.event_code}
            </span>
            <span className="rounded-lg border border-white/20 bg-black/35 px-2.5 py-1 text-[11px] font-semibold capitalize text-white">
              {event.category}
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-accent">
              {event.name}
            </h2>

            <div
              aria-hidden="true"
              className="flex w-12 shrink-0 flex-col items-center rounded-xl border border-border bg-canvas py-1.5 text-center leading-none shadow-2xs"
            >
              <span className="font-mono text-[10px] font-bold tracking-wider text-accent">
                {dateParts.monthShort}
              </span>
              <span className="mt-0.5 font-display text-lg font-bold tabular-nums text-ink">
                {dateParts.dayOfMonth}
              </span>
            </div>
          </div>

          <dl className="mt-4 space-y-2 text-xs text-ink-muted">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              <dt className="sr-only">Venue</dt>
              <dd className="truncate font-medium text-ink">{event.venue}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              <dt className="sr-only">Date</dt>
              <dd>{dateParts.dateLabel}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              <dt className="sr-only">Time</dt>
              <dd>{dateParts.timeLabel}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="ticket-divider flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="space-y-1">
            <p className="font-display text-xl font-bold tabular-nums tracking-tight text-ink">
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
      </div>
    </article>
  );
}
