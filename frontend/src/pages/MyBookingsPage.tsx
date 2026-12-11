import { Plus, RefreshCw, Ticket } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { getMyBookings } from "../api/bookings";
import { ApiError } from "../api/client";
import { BookingTicketCard } from "../components/bookings/BookingTicketCard";
import { CancelBookingDialog } from "../components/bookings/CancelBookingDialog";
import { Button } from "../components/ui/Button";
import { EmptyState, ErrorBanner, SkeletonCard } from "../components/ui/StatusFeedback";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { BookingDetailItem } from "../types/api";
import { useDocumentTitle } from "../utils/useDocumentTitle";

type BookingFilterTab = "all" | "confirmed" | "cancelled";

export function MyBookingsPage() {
  useDocumentTitle("My Bookings");
  const { token } = useAuth();
  const { notify } = useToast();

  const [bookings, setBookings] = useState<BookingDetailItem[]>([]);
  const [activeTab, setActiveTab] = useState<BookingFilterTab>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<BookingDetailItem | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) {
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await getMyBookings(token);
      setBookings(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load your bookings. Please try again.",
      );
    } finally {
      setIsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const counts = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const cancelled = bookings.filter((b) => b.status === "cancelled").length;
    return { all: bookings.length, confirmed, cancelled };
  }, [bookings]);

  const visibleBookings = useMemo(() => {
    if (activeTab === "all") return bookings;
    return bookings.filter((b) => b.status === activeTab);
  }, [activeTab, bookings]);

  const handleCancelled = (bookingId: number) => {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === bookingId ? { ...item, status: "cancelled" } : item,
      ),
    );
    notify(`Booking #${bookingId} cancelled and seats returned.`, "success");
  };

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-border bg-surface p-6 shadow-[var(--shadow-editorial)] sm:flex-row sm:items-center">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
            Digital Wallet
          </p>
          <h1 className="mt-0.5 text-2xl font-bold text-ink sm:text-3xl">
            My Bookings &amp; Passes
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Review confirmed tickets, booking totals, and cancel upcoming passes before the event begins.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-center">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void loadBookings()}
            disabled={isLoading}
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Refresh</span>
          </Button>
          <Link
            to="/"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-stone-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Book Another Event</span>
          </Link>
        </div>
      </div>

      {!isLoading && !error && bookings.length > 0 ? (
        <div role="group" aria-label="Filter bookings by status" className="flex flex-wrap gap-2">
          {(
            [
              { key: "all", label: `All (${counts.all})` },
              { key: "confirmed", label: `Confirmed (${counts.confirmed})` },
              { key: "cancelled", label: `Cancelled (${counts.cancelled})` },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-10 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors cursor-pointer ${
                  selected
                    ? "border-ink bg-ink text-white shadow-2xs"
                    : "border-border-strong bg-surface text-ink-muted hover:bg-surface-muted hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      ) : null}

      {error ? (
        <ErrorBanner
          title="Could not load bookings"
          message={error}
          action={
            <Button variant="secondary" size="sm" onClick={() => void loadBookings()}>
              Try again
            </Button>
          }
        />
      ) : null}

      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-2" aria-label="Loading bookings">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : !error && bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't reserved tickets for any events yet. Explore upcoming shows and grab your pass."
          icon={<Ticket className="h-6 w-6" aria-hidden="true" />}
          action={
            <Link
              to="/"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Browse upcoming events
            </Link>
          }
        />
      ) : !error && visibleBookings.length === 0 ? (
        <EmptyState
          title={`No ${activeTab} bookings`}
          description={`You do not have any ${activeTab} bookings right now.`}
          action={
            <Button variant="secondary" onClick={() => setActiveTab("all")}>
              Show all bookings
            </Button>
          }
        />
      ) : !error ? (
        <ul className="grid gap-6 lg:grid-cols-2">
          {visibleBookings.map((booking) => (
            <li key={booking.id}>
              <BookingTicketCard
                booking={booking}
                onRequestCancel={(chosen) => setBookingToCancel(chosen)}
              />
            </li>
          ))}
        </ul>
      ) : null}

      <CancelBookingDialog
        booking={bookingToCancel}
        token={token}
        onClose={() => setBookingToCancel(null)}
        onCancelled={handleCancelled}
      />
    </section>
  );
}
