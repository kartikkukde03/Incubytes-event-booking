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
    <section className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-ink p-6 text-canvas zine-shadow sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-acid">
            ADMIN OPERATIONS // INVENTORY LEDGER
          </span>
          <h1 className="mt-1 font-editorial text-4xl leading-none text-canvas sm:text-5xl">
            Box Office Admin
          </h1>
          <p className="mt-2 font-mono text-xs text-stone-300">
            Create, update, and delete events, and expand seat allocations on active listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <Button
            variant="secondary"
            size="md"
            onClick={() => void loadEvents()}
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Button variant="acid" size="md" onClick={openCreateModal}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New event</span>
          </Button>
        </div>
      </div>

      <dl className="grid gap-5 sm:grid-cols-3">
        <div className="border-2 border-ink bg-surface p-5 zine-shadow-sm">
          <dt className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted">
            Upcoming Events
          </dt>
          <dd className="mt-2 font-display text-3xl font-extrabold tabular-nums text-ink">
            {metrics.totalEvents}
          </dd>
        </div>
        <div className="border-2 border-ink bg-surface p-5 zine-shadow-sm">
          <dt className="font-mono text-xs font-bold uppercase tracking-wider text-ink-muted">
            Seats Available
          </dt>
          <dd className="mt-2 font-display text-3xl font-extrabold tabular-nums text-ink">
            {metrics.totalSeats}
          </dd>
        </div>
        <div className="border-2 border-ink bg-acid p-5 zine-shadow-sm">
          <dt className="font-mono text-xs font-bold uppercase tracking-wider text-ink">
            Sold Out
          </dt>
          <dd className="mt-2 font-display text-3xl font-extrabold tabular-nums text-ink">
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
        <div className="grid gap-5 sm:grid-cols-2" aria-label="Loading events">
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
        <div className="overflow-x-auto border-2 border-ink bg-surface zine-shadow">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <caption className="sr-only">Upcoming events inventory and actions</caption>
            <thead className="border-b-2 border-ink bg-ink font-mono text-xs uppercase tracking-wider text-canvas">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-bold">
                  Event
                </th>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Schedule &amp; Venue
                </th>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Price
                </th>
                <th scope="col" className="px-4 py-3.5 font-bold">
                  Seats
                </th>
                <th scope="col" className="px-5 py-3.5 text-right font-bold">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-ink/15">
              {events.map((event) => {
                const dateParts = formatEventDateTime(event.event_datetime);
                return (
                  <tr key={event.id} className="hover:bg-canvas/70">
                    <th scope="row" className="px-5 py-4 align-top font-normal">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="border border-ink bg-surface-muted px-2 py-0.5 font-mono text-xs font-bold text-ink">
                          {event.event_code}
                        </span>
                        <Badge tone="neutral">{event.category}</Badge>
                      </div>
                      <p className="mt-1.5 font-editorial text-2xl leading-tight text-ink">
                        {event.name}
                      </p>
                    </th>
                    <td className="px-4 py-4 align-top text-ink-muted">
                      <p className="font-semibold text-ink">{event.venue}</p>
                      <p className="mt-0.5 font-mono text-xs">{dateParts.fullLabel}</p>
                    </td>
                    <td className="px-4 py-4 align-top font-mono text-base font-bold tabular-nums text-ink">
                      {formatCurrency(event.ticket_price)}
                    </td>
                    <td className="px-4 py-4 align-top">
                      <Badge
                        tone={
                          event.seats_available === 0
                            ? "danger"
                            : event.seats_available <= 5
                              ? "warning"
                              : "acid"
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
                          variant="danger"
                          size="sm"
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
