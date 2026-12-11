import { Calendar, Clock, MapPin, RefreshCw, Ticket } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import { listUpcomingEvents, searchEvents } from "../api/events";
import { BookingModal } from "../components/events/BookingModal";
import { EventCard } from "../components/events/EventCard";
import {
  EventFiltersBar,
  hasActiveEventFilters,
  INITIAL_EVENT_FILTERS,
  toEventSearchParams,
  type EventFilterValues,
  type EventSortOption,
} from "../components/events/EventFiltersBar";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorBanner, SkeletonCard } from "../components/ui/StatusFeedback";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { EventItem } from "../types/api";
import {
  formatCurrency,
  formatEventDateTime,
  getEventBookingState,
} from "../utils/formatters";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export function EventsPage() {
  useDocumentTitle("Upcoming Events");
  const { token } = useAuth();
  const { notify } = useToast();

  const [filters, setFilters] = useState<EventFilterValues>(INITIAL_EVENT_FILTERS);
  const [sortBy, setSortBy] = useState<EventSortOption>("date-asc");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(
    async (activeFilters: EventFilterValues) => {
      if (!token) {
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        const data = hasActiveEventFilters(activeFilters)
          ? await searchEvents(token, toEventSearchParams(activeFilters))
          : await listUpcomingEvents(token);
        setEvents(data);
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
    [token],
  );

  useEffect(() => {
    void loadEvents(filters);
  }, [filters, loadEvents]);

  const filtersApplied =
    hasActiveEventFilters(filters) || availableOnly || sortBy !== "date-asc";

  const visibleEvents = useMemo(() => {
    const filtered = availableOnly
      ? events.filter((item) => item.seats_available > 0)
      : events;

    const sorted = [...filtered];
    if (sortBy === "price-asc") {
      sorted.sort((a, b) => a.ticket_price - b.ticket_price);
    } else if (sortBy === "price-desc") {
      sorted.sort((a, b) => b.ticket_price - a.ticket_price);
    } else if (sortBy === "seats-asc") {
      sorted.sort((a, b) => a.seats_available - b.seats_available);
    } else {
      sorted.sort(
        (a, b) =>
          new Date(a.event_datetime).getTime() - new Date(b.event_datetime).getTime(),
      );
    }
    return sorted;
  }, [availableOnly, events, sortBy]);

  const featuredEvent = useMemo(() => {
    if (filtersApplied) {
      return null;
    }
    return (
      visibleEvents.find((item) => getEventBookingState(item).bookable) ?? null
    );
  }, [filtersApplied, visibleEvents]);

  const featuredDates = featuredEvent
    ? formatEventDateTime(featuredEvent.event_datetime)
    : null;

  const handleBooked = (eventId: number, ticketsBooked: number) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === eventId
          ? { ...item, seats_available: Math.max(0, item.seats_available - ticketsBooked) }
          : item,
      ),
    );
    setSelectedEvent((prev) =>
      prev && prev.id === eventId
        ? { ...prev, seats_available: Math.max(0, prev.seats_available - ticketsBooked) }
        : prev,
    );
    notify(
      `Reserved ${ticketsBooked} ${ticketsBooked === 1 ? "ticket" : "tickets"}.`,
      "success",
    );
  };

  const handleResetAll = () => {
    setFilters(INITIAL_EVENT_FILTERS);
    setAvailableOnly(false);
    setSortBy("date-asc");
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
            Box Office Schedule
          </p>
          <h1 className="text-3xl font-semibold text-ink sm:text-4xl">
            Upcoming Events
          </h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Reserve verified seats for concerts, conferences, theatre, and live sports.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadEvents(filters)}
          disabled={isLoading}
          className="self-start sm:self-auto"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          <span>Refresh</span>
        </Button>
      </div>

      {!isLoading && !error && featuredEvent && featuredDates ? (
        <aside
          aria-label="Featured upcoming event"
          className="relative overflow-hidden rounded-3xl border border-stone-800 bg-ink text-white shadow-[var(--shadow-editorial)]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle at 82% 25%, #C2410C 0%, transparent 50%), radial-gradient(circle at 15% 85%, #EA580C 0%, transparent 45%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 bottom-0 hidden w-1/2 opacity-10 lg:block"
          >
            <svg viewBox="0 0 400 400" className="h-full w-full object-cover">
              <circle
                cx="280"
                cy="200"
                r="170"
                fill="none"
                stroke="#FDBA74"
                strokeWidth="1.5"
                strokeDasharray="6 6"
              />
              <circle cx="280" cy="200" r="120" fill="none" stroke="#FFFFFF" strokeWidth="1" />
              <circle cx="280" cy="200" r="70" fill="none" stroke="#C2410C" strokeWidth="2" />
            </svg>
          </div>

          <div className="relative flex flex-col justify-between gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:p-10">
            <div className="max-w-2xl space-y-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-mono text-xs font-semibold uppercase tracking-wide text-white">
                  Up Next
                </span>
                <span className="rounded-md border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-xs text-stone-200">
                  {featuredEvent.event_code}
                </span>
                <span className="rounded-full border border-emerald-400/30 bg-emerald-500/20 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-300">
                  {featuredEvent.seats_available} open seats
                </span>
              </div>

              <p className="font-display text-2xl font-bold leading-tight text-canvas sm:text-4xl">
                {featuredEvent.name}
              </p>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-stone-300 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  {featuredEvent.venue}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  {featuredDates.dateLabel}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  {featuredDates.timeLabel}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-white/5 p-5 sm:flex-row sm:items-center lg:flex-col lg:items-end">
              <div className="lg:text-right">
                <span className="block text-xs font-medium uppercase tracking-wider text-stone-400">
                  Ticket Price
                </span>
                <span className="font-display text-3xl font-bold tabular-nums text-white">
                  {formatCurrency(featuredEvent.ticket_price)}
                </span>
              </div>
              <Button
                type="button"
                size="md"
                onClick={() => setSelectedEvent(featuredEvent)}
                aria-label={`Spotlight book ${featuredEvent.name}`}
              >
                <Ticket className="h-4 w-4" aria-hidden="true" />
                <span>Select Seats &amp; Book</span>
              </Button>
            </div>
          </div>
        </aside>
      ) : null}

      <EventFiltersBar
        filters={filters}
        sortBy={sortBy}
        onSortChange={setSortBy}
        availableOnly={availableOnly}
        onAvailableOnlyChange={setAvailableOnly}
        resultCount={!isLoading && !error ? visibleEvents.length : undefined}
        onApply={(next) => setFilters(next)}
        onReset={handleResetAll}
        isLoading={isLoading}
      />

      {error ? (
        <ErrorBanner
          title="Could not load events"
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={() => void loadEvents(filters)}>
              Try again
            </Button>
          }
        />
      ) : null}

      {isLoading ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !error && visibleEvents.length === 0 ? (
        <EmptyState
          title={filtersApplied ? "No matching events found" : "No upcoming events found"}
          description={
            filtersApplied
              ? "Try broadening your search terms, category, date window, or price range."
              : "There are no upcoming events scheduled right now. Check back soon for new listings."
          }
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          action={
            filtersApplied ? (
              <Button variant="secondary" onClick={handleResetAll}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : !error ? (
        <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {visibleEvents.map((event) => (
            <li key={event.id}>
              <EventCard event={event} onBook={(chosen) => setSelectedEvent(chosen)} />
            </li>
          ))}
        </ul>
      ) : null}

      <BookingModal
        event={selectedEvent}
        token={token}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </section>
  );
}
