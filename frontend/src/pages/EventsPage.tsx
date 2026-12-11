import { RefreshCw, Ticket } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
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
} from "../components/events/EventFiltersBar";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorBanner, SkeletonCard } from "../components/ui/StatusFeedback";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { EventItem } from "../types/api";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export function EventsPage() {
  useDocumentTitle("Upcoming Events");
  const { token } = useAuth();
  const { notify } = useToast();

  const [filters, setFilters] = useState<EventFilterValues>(INITIAL_EVENT_FILTERS);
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

  const filtersApplied = hasActiveEventFilters(filters);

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

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-3 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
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

        <div className="flex items-center gap-3">
          {!isLoading && !error ? (
            <span className="rounded-full border border-border bg-surface px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-ink-muted">
              {events.length} {events.length === 1 ? "event" : "events"}
            </span>
          ) : null}
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadEvents(filters)}
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      <EventFiltersBar
        filters={filters}
        onApply={(next) => setFilters(next)}
        onReset={() => setFilters(INITIAL_EVENT_FILTERS)}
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
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading events">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !error && events.length === 0 ? (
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
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </section>
  );
}
