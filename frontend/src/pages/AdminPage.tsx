import { Edit3, Plus, RefreshCw, Ticket, Trash2, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import { listUpcomingEvents } from "../api/events";
import { AddSeatsModal } from "../components/admin/AddSeatsModal";
import { DeleteEventDialog } from "../components/admin/DeleteEventDialog";
import { EventFormModal } from "../components/admin/EventFormModal";
import { Badge } from "../components/ui/Badge";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorBanner, SkeletonCard } from "../components/ui/StatusFeedback";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { EventItem } from "../types/api";
import { formatCurrency, formatEventDateTime } from "../utils/formatters";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export function AdminPage() {
  useDocumentTitle("Admin Console");
  const { token } = useAuth();
  const { notify } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsTarget, setSeatsTarget] = useState<EventItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async () => {
    if (!token) {
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await listUpcomingEvents(token);
      setEvents(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load events for admin management.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const metrics = useMemo(() => {
    const totalSeats = events.reduce((sum, item) => sum + item.seats_available, 0);
    const soldOutCount = events.filter((item) => item.seats_available === 0).length;
    return {
      totalEvents: events.length,
      totalSeats,
      soldOutCount,
    };
  }, [events]);

  const openCreateModal = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const openEditModal = (event: EventItem) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSaved = (savedEvent: EventItem, isEdit: boolean) => {
    setEvents((prev) => {
      const updated = isEdit
        ? prev.map((item) => (item.id === savedEvent.id ? savedEvent : item))
        : [...prev, savedEvent];
      return [...updated].sort(
        (a, b) =>
          new Date(a.event_datetime).getTime() - new Date(b.event_datetime).getTime(),
      );
    });
    notify(
      isEdit
        ? `Updated ${savedEvent.name}.`
        : `Created ${savedEvent.name} (${savedEvent.event_code}).`,
      "success",
    );
  };

  const handleSeatsAdded = (updatedEvent: EventItem, addedCount: number) => {
    setEvents((prev) =>
      prev.map((item) => (item.id === updatedEvent.id ? updatedEvent : item)),
    );
    notify(`Added ${addedCount} seats to ${updatedEvent.name}.`, "success");
  };

  const handleDeleted = (eventId: number) => {
    setEvents((prev) => prev.filter((item) => item.id !== eventId));
    notify("Event deleted.", "success");
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
            Admin Operations
          </p>
          <h1 className="text-3xl font-semibold text-ink sm:text-4xl">
            Box Office Admin
          </h1>
          <p className="max-w-2xl text-sm text-ink-muted">
            Create, update, and remove upcoming events, and expand seat capacity on active listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="md"
            onClick={() => void loadEvents()}
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button size="md" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New event</span>
          </Button>
        </div>
      </div>

      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
          <dt className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
            Upcoming Events
          </dt>
          <dd className="mt-2 font-mono text-3xl font-bold tabular-nums text-ink">
            {metrics.totalEvents}
          </dd>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
          <dt className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
            Seats Available
          </dt>
          <dd className="mt-2 font-mono text-3xl font-bold tabular-nums text-ink">
            {metrics.totalSeats}
          </dd>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-2xs">
          <dt className="font-mono text-xs uppercase tracking-wider text-ink-subtle">
            Sold Out
          </dt>
          <dd className="mt-2 font-mono text-3xl font-bold tabular-nums text-ink">
            {metrics.soldOutCount}
          </dd>
        </div>
      </dl>

      {error ? (
        <ErrorBanner
          title="Could not load admin schedule"
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={() => void loadEvents()}>
              Try again
            </Button>
          }
        />
      ) : null}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2" aria-label="Loading events">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !error && events.length === 0 ? (
        <EmptyState
          title="No upcoming events scheduled"
          description="Create your first event to start selling tickets on StagePass."
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New event</span>
            </Button>
          }
        />
      ) : !error ? (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface shadow-2xs">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <caption className="sr-only">Upcoming events inventory and actions</caption>
            <thead className="border-b border-border bg-canvas font-mono text-xs uppercase tracking-wider text-ink-subtle">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold">
                  Event
                </th>
                <th scope="col" className="px-4 py-3.5 font-semibold">
                  Schedule &amp; Venue
                </th>
                <th scope="col" className="px-4 py-3.5 font-semibold">
                  Price
                </th>
                <th scope="col" className="px-4 py-3.5 font-semibold">
                  Seats
                </th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((event) => {
                const dateParts = formatEventDateTime(event.event_datetime);
                return (
                  <tr key={event.id} className="hover:bg-canvas/60">
                    <th scope="row" className="px-5 py-4 align-top font-normal">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md border border-border bg-surface-muted px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                          {event.event_code}
                        </span>
                        <Badge tone="neutral" className="capitalize">
                          {event.category}
                        </Badge>
                      </div>
                      <p className="mt-1.5 font-semibold text-ink">{event.name}</p>
                    </th>
                    <td className="px-4 py-4 align-top text-ink-muted">
                      <p className="font-medium text-ink">{event.venue}</p>
                      <p className="mt-0.5 text-xs">{dateParts.fullLabel}</p>
                    </td>
                    <td className="px-4 py-4 align-top font-mono font-semibold tabular-nums text-ink">
                      {formatCurrency(event.ticket_price)}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <Badge
                        tone={
                          event.seats_available === 0
                            ? "danger"
                            : event.seats_available <= 5
                              ? "warning"
                              : "success"
                        }
                      >
                        {event.seats_available === 0
                          ? "Sold out"
                          : `${event.seats_available} left`}
                      </Badge>
                    </td>
                    <td className="px-5 py-4 align-top text-right">
                      <div className="inline-flex flex-wrap justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={`Add seats to ${event.name}`}
                          onClick={() => setSeatsTarget(event)}
                        >
                          <Users className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add seats</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          aria-label={`Edit ${event.name}`}
                          onClick={() => openEditModal(event)}
                        >
                          <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          className="border-red-300 text-danger hover:bg-danger-soft"
                          aria-label={`Delete ${event.name}`}
                          onClick={() => setDeleteTarget(event)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : null}

      <EventFormModal
        open={formOpen}
        event={editingEvent}
        token={token}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <AddSeatsModal
        event={seatsTarget}
        token={token}
        onClose={() => setSeatsTarget(null)}
        onSeatsAdded={handleSeatsAdded}
      />

      <DeleteEventDialog
        event={deleteTarget}
        token={token}
        onClose={() => setDeleteTarget(null)}
        onDeleted={handleDeleted}
      />
    </section>
  );
}
