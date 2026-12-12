import { RefreshCw, Ticket } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import { listEventsFeed } from "../api/events";
import { listVenues } from "../api/venues";
import { BookingModal } from "../components/events/BookingModal";
import { EventCard } from "../components/events/EventCard";
import {
  EventFiltersBar,
  hasActiveEventFilters,
  INITIAL_EVENT_FILTERS,
  type EventFilterValues,
} from "../components/events/EventFiltersBar";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorBanner, SkeletonCard } from "../components/ui/StatusFeedback";
import { useAuth } from "../context/AuthContext";
import { useBoxOffice } from "../context/BoxOfficeContext";
import { useToast } from "../context/ToastContext";
import type { EventItem, VenueItem } from "../types/api";
import {
  formatCurrency,
  formatEventDate,
  getEventBookingState,
} from "../utils/formatters";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export function EventsPage() {
  useDocumentTitle("Upcoming Events");
  const { token, user } = useAuth();
  const { feedVersion, setLiveFeedSnapshot } = useBoxOffice();
  const { notify } = useToast();

  const [filters, setFilters] = useState<EventFilterValues>(INITIAL_EVENT_FILTERS);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({ All: 0 });
  const [featuredEvent, setFeaturedEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadFeed = useCallback(
    async (activeFilters: EventFilterValues) => {
      if (!token) {
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const [feedData, venuesData] = await Promise.all([
          listEventsFeed(token, {
            search: activeFilters.search,
            venue_id: activeFilters.venueId,
            category: activeFilters.category,
            start_date: activeFilters.startDate,
            end_date: activeFilters.endDate,
            min_price: activeFilters.minPrice,
            max_price: activeFilters.maxPrice,
            sort: activeFilters.sort,
          }),
          listVenues(token).catch(() => [] as VenueItem[]),
        ]);
        setEvents(feedData.events);
        setCategoryCounts(feedData.category_counts);
        setFeaturedEvent(feedData.featured_event);
        if (venuesData.length > 0) {
          setVenues(venuesData);
        }
        setLiveFeedSnapshot(feedData.events, feedData.featured_event);
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Unable to load upcoming events. Please try again.",
        );
      } finally {
        setIsLoading(false);
      }
    },
    [setLiveFeedSnapshot, token],
  );

  useEffect(() => {
    void loadFeed(filters);
  }, [feedVersion, filters, loadFeed]);

  const filtersApplied = hasActiveEventFilters(filters);
  const spotlightEvent =
    !filtersApplied && featuredEvent && getEventBookingState(featuredEvent).bookable
      ? featuredEvent
      : null;
  const featuredDates = spotlightEvent
    ? formatEventDate(spotlightEvent.event_date, spotlightEvent.event_time)
    : null;

  const handleBooked = (
    eventId: number,
    quantityBooked: number,
    updatedAvailable?: number | null,
  ) => {
    setEvents((prev) =>
      prev.map((item) => {
        if (item.id !== eventId) return item;
        const nextAvail =
          typeof updatedAvailable === "number"
            ? updatedAvailable
            : Math.max(0, item.available_tickets - quantityBooked);
        return {
          ...item,
          available_tickets: nextAvail,
          booked_tickets: item.booked_tickets + quantityBooked,
          status: nextAvail === 0 ? "SOLD_OUT" : item.status,
        };
      }),
    );
    setFeaturedEvent((prev) => {
      if (!prev || prev.id !== eventId) return prev;
      const nextAvail =
        typeof updatedAvailable === "number"
          ? updatedAvailable
          : Math.max(0, prev.available_tickets - quantityBooked);
      return {
        ...prev,
        available_tickets: nextAvail,
        booked_tickets: prev.booked_tickets + quantityBooked,
        status: nextAvail === 0 ? "SOLD_OUT" : prev.status,
      };
    });
    notify(
      `Reserved ${quantityBooked} ${quantityBooked === 1 ? "ticket" : "tickets"}.`,
      "success",
    );
  };

  return (
    <section className="space-y-8">
      {!isLoading && !error && spotlightEvent && featuredDates ? (
        <aside
          aria-label="Featured upcoming event"
          className="overflow-hidden border-2 border-ink bg-ink text-canvas zine-shadow"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative flex flex-col justify-between border-b-2 border-stone-800 p-6 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r-2">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 right-4 select-none font-editorial text-[140px] leading-none italic text-white/[0.04] sm:text-[180px]"
              >
                01
              </span>

              <div className="relative z-10 space-y-4">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="bg-accent px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-white">
                    {spotlightEvent.banner_tag} // {spotlightEvent.ticket_code}
                  </span>
                  <span className="bg-acid px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-ink">
                    ● {spotlightEvent.available_tickets} OPEN TICKETS
                  </span>
                </div>

                <p className="font-editorial text-4xl leading-[0.94] tracking-tight text-canvas sm:text-6xl lg:text-7xl">
                  {spotlightEvent.title}
                </p>

                {spotlightEvent.subtitle ? (
                  <p className="max-w-xl text-sm leading-relaxed text-stone-300 sm:text-base">
                    <strong className="text-white">{spotlightEvent.subtitle}</strong> — live at{" "}
                    {spotlightEvent.venue.name}, {spotlightEvent.venue.city}.
                  </p>
                ) : null}
              </div>

              <div className="relative z-10 mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-stone-800 pt-6">
                <div className="flex flex-wrap items-center gap-6 font-mono text-xs text-stone-300">
                  <div>
                    <span className="block text-[10px] uppercase text-stone-400">
                      DATE &amp; DOOR
                    </span>
                    <span className="font-semibold text-white">
                      {featuredDates.dateLabel} • {spotlightEvent.event_time}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-stone-400">VENUE</span>
                    <span className="font-semibold uppercase text-acid">
                      {spotlightEvent.venue.name} ({spotlightEvent.venue.city})
                    </span>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="acid"
                  size="lg"
                  onClick={() => setSelectedEvent(spotlightEvent)}
                  aria-label={`Spotlight book ${spotlightEvent.title}`}
                >
                  <span>Reserve — {formatCurrency(spotlightEvent.ticket_price_inr)}</span>
                  <span aria-hidden="true">→</span>
                </Button>
              </div>
            </div>

            <div className="relative flex flex-col items-center justify-center overflow-hidden bg-ink-secondary p-6 sm:p-10 lg:col-span-5">
              <svg
                aria-hidden="true"
                viewBox="0 0 400 400"
                className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
              >
                <circle
                  cx="200"
                  cy="200"
                  r="180"
                  fill="none"
                  stroke="#F4EFE6"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
                <circle cx="200" cy="200" r="130" fill="none" stroke="#FF4D1C" strokeWidth="1" />
                <line x1="0" y1="200" x2="400" y2="200" stroke="#F4EFE6" strokeWidth="0.5" />
                <line x1="200" y1="0" x2="200" y2="400" stroke="#F4EFE6" strokeWidth="0.5" />
              </svg>

              <button
                type="button"
                onClick={() => setSelectedEvent(spotlightEvent)}
                className="group relative w-full max-w-[320px] cursor-pointer text-left select-none"
                aria-label={`Open ticket reservation for ${spotlightEvent.title}`}
              >
                <div
                  aria-hidden="true"
                  className="vinyl-disc absolute top-1/2 -right-10 hidden h-44 w-44 -translate-y-1/2 items-center justify-center rounded-full border-2 border-stone-700 bg-ink shadow-2xl sm:flex"
                >
                  <div className="flex h-36 w-36 items-center justify-center rounded-full border border-stone-800">
                    <div className="flex h-24 w-24 items-center justify-center rounded-full border border-stone-800">
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-canvas bg-vermilion">
                        <div className="h-3 w-3 rounded-full bg-ink" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 border-2 border-canvas bg-canvas p-5 text-ink shadow-2xl transition-transform group-hover:-translate-x-2">
                  <div className="flex items-center justify-between border-b-2 border-ink pb-2.5">
                    <span className="font-mono text-[11px] font-bold">
                      PRESSING // {spotlightEvent.ticket_code}
                    </span>
                    <span className="bg-ink px-2 py-0.5 font-mono text-[10px] font-bold text-acid">
                      ON SALE
                    </span>
                  </div>

                  <div className="py-4">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                      {spotlightEvent.venue.name}, {spotlightEvent.venue.city}
                    </span>
                    <p className="mt-1 font-editorial text-3xl leading-none text-ink">
                      {spotlightEvent.title}
                    </p>
                    <p className="mt-2 font-mono text-xs font-bold text-accent">
                      {featuredDates.monthShort} {featuredDates.dayOfMonth} //{" "}
                      {formatCurrency(spotlightEvent.ticket_price_inr)}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t-2 border-dashed border-ink/25 pt-3 font-mono text-[10px]">
                    <span className="uppercase">
                      HOLDER: <strong>{user?.name ?? "PATRON"}</strong>
                    </span>
                    <span className="font-bold underline group-hover:text-accent">
                      BOOK NOW →
                    </span>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </aside>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-accent">
            02 // CURATED PROGRAMME
          </span>
          <h1 className="mt-1 font-editorial text-4xl leading-none text-ink sm:text-5xl">
            Upcoming Events
          </h1>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadFeed(filters)}
          disabled={isLoading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </div>

      <EventFiltersBar
        filters={filters}
        venues={venues}
        categoryCounts={categoryCounts}
        resultCount={!isLoading && !error ? events.length : undefined}
        onApply={(next) => setFilters(next)}
        onReset={() => setFilters(INITIAL_EVENT_FILTERS)}
        isLoading={isLoading}
      />

      {error ? (
        <ErrorBanner
          title="Could not load events"
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={() => void loadFeed(filters)}>
              Try again
            </Button>
          }
        />
      ) : null}

      {isLoading ? (
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !error && events.length === 0 ? (
        <EmptyState
          title={filtersApplied ? "No matching events found" : "No upcoming events found"}
          description={
            filtersApplied
              ? "Try adjusting your search query, venue, category, or max price."
              : "There are no upcoming events scheduled right now. Host one or check back soon."
          }
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          action={
            filtersApplied ? (
              <Button
                variant="secondary"
                onClick={() => setFilters(INITIAL_EVENT_FILTERS)}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : !error ? (
        <ul className="grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <li key={event.id}>
              <EventCard event={event} onBook={(chosen) => setSelectedEvent(chosen)} />
            </li>
          ))}
        </ul>
      ) : null}

      <BookingModal
        event={selectedEvent}
        token={token}
        holderName={user?.name}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </section>
  );
}
