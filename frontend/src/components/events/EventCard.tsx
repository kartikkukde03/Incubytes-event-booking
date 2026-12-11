import { Ticket } from "lucide-react";
import { useRef, type MouseEvent } from "react";
import type { EventItem } from "../../types/api";
import {
  formatCurrency,
  formatEventDate,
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
  available: "acid",
  low: "warning",
  "sold-out": "danger",
  started: "neutral",
};

export function EventCard({ event, onBook, now }: EventCardProps) {
  const cardRef = useRef<HTMLElement>(null);
  const dateParts = formatEventDate(event.event_date, event.event_time);
  const bookingState = getEventBookingState(event, now);

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    el.style.setProperty("--mx", `${x}%`);
    el.style.setProperty("--my", `${y}%`);
  };

  return (
    <article
      ref={cardRef}
      onMouseMove={handleMouseMove}
      className="animate-card holo-card zine-shadow zine-shadow-hover group flex h-full flex-col justify-between border-2 border-ink bg-surface"
    >
      <div className="holo-foil" aria-hidden="true" />

      <div>
        <div className="flex items-center justify-between gap-2 border-b-2 border-ink bg-ink px-4 py-2.5 text-canvas">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-canvas px-2 py-0.5 font-mono text-[11px] font-bold text-ink">
              {event.ticket_code}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-stone-300">
              {event.category}
            </span>
          </div>
          <span className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-acid">
            {event.banner_tag}
          </span>
        </div>

        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-editorial text-3xl leading-[1.03] text-ink transition-colors group-hover:text-accent">
                {event.title}
              </h2>
              {event.subtitle ? (
                <p className="mt-1 text-xs text-ink-muted">{event.subtitle}</p>
              ) : null}
            </div>

            <div
              aria-hidden="true"
              className="w-13 shrink-0 border-2 border-ink bg-canvas px-2 py-1.5 text-center zine-shadow-sm"
            >
              <span className="block font-mono text-[10px] font-bold uppercase text-accent">
                {dateParts.monthShort}
              </span>
              <span className="mt-0.5 block font-display text-xl font-extrabold leading-none tabular-nums text-ink">
                {dateParts.dayOfMonth}
              </span>
            </div>
          </div>

          <dl className="mt-4 space-y-1.5 border-t border-ink/15 pt-3 font-mono text-[11px] text-ink">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">VENUE //</dt>
              <dd className="truncate font-bold text-ink">
                {event.venue.name}, {event.venue.city}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">TYPE //</dt>
              <dd className="truncate font-medium text-ink-muted">
                {event.venue.venue_type}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-ink-muted">DATE //</dt>
              <dd className="font-semibold text-ink">
                {dateParts.dateLabel} • {event.event_time}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="stub-perforation flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="space-y-1.5">
            <p className="font-display text-2xl font-extrabold tabular-nums tracking-tight text-ink">
              {formatCurrency(event.ticket_price_inr)}
            </p>
            <div>
              <Badge tone={availabilityBadgeTone[bookingState.tone]}>
                {bookingState.statusLabel}
              </Badge>
            </div>
          </div>

          <Button
            type="button"
            size="md"
            disabled={!bookingState.bookable}
            onClick={() => onBook(event)}
            aria-label={
              bookingState.bookable
                ? `Book tickets for ${event.title}`
                : `${bookingState.reason} for ${event.title}`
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
