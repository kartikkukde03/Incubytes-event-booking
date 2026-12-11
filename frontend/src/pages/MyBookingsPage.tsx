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
import { useBoxOffice } from "../context/BoxOfficeContext";
import { useToast } from "../context/ToastContext";
import type { BookingDetailItem } from "../types/api";
import { useDocumentTitle } from "../utils/useDocumentTitle";

type BookingFilterTab = "all" | "CONFIRMED" | "CANCELLED";

export function MyBookingsPage() {
  useDocumentTitle("My Bookings");
  const { token, user } = useAuth();
  const { bumpFeedVersion } = useBoxOffice();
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
    const confirmed = bookings.filter((b) => b.status === "CONFIRMED").length;
    const cancelled = bookings.filter((b) => b.status === "CANCELLED").length;
    return { all: bookings.length, confirmed, cancelled };
  }, [bookings]);

  const visibleBookings = useMemo(() => {
    if (activeTab === "all") return bookings;
    return bookings.filter((b) => b.status === activeTab);
  }, [activeTab, bookings]);

  const handleCancelled = (bookingId: number) => {
    setBookings((prev) =>
      prev.map((item) =>
        item.id === bookingId ? { ...item, status: "CANCELLED" } : item,
      ),
    );
    bumpFeedVersion();
    notify("Booking cancelled and tickets returned to box office.", "success");
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-2 border-ink bg-ink p-6 text-canvas zine-shadow sm:flex-row sm:items-center sm:p-8">
        <div>
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-acid">
            COLLECTOR ARCHIVE // HOLDER: {user?.name ?? "PATRON"}
          </span>
          <h1 className="mt-1 font-editorial text-4xl leading-none text-canvas sm:text-5xl">
            My Ticket Stub Vault
          </h1>
          <p className="mt-2 font-mono text-xs text-stone-300">
            Flip any pass to view archival details, or cancel confirmed passes to restore tickets.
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
            className="inline-flex min-h-10 items-center justify-center gap-1.5 border-2 border-canvas bg-accent px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-acid hover:text-ink"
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
              { key: "CONFIRMED", label: `Confirmed (${counts.confirmed})` },
              { key: "CANCELLED", label: `Cancelled (${counts.cancelled})` },
            ] as const
          ).map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveTab(tab.key)}
                className={`min-h-10 border-2 border-ink px-4 py-1.5 font-mono text-xs font-bold uppercase transition-colors cursor-pointer ${
                  selected
                    ? "bg-ink text-canvas zine-shadow-sm"
                    : "bg-surface text-ink hover:bg-acid"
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
        <div className="grid gap-8 lg:grid-cols-2" aria-label="Loading bookings">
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
              className="inline-flex min-h-11 items-center justify-center border-2 border-ink bg-accent px-5 py-2.5 font-display text-xs font-bold uppercase tracking-wider text-white zine-shadow-sm transition-colors hover:bg-ink"
            >
              Browse upcoming events
            </Link>
          }
        />
      ) : !error && visibleBookings.length === 0 ? (
        <EmptyState
          title={`No ${activeTab.toLowerCase()} bookings`}
          description={`You do not have any ${activeTab.toLowerCase()} bookings right now.`}
          action={
            <Button variant="secondary" onClick={() => setActiveTab("all")}>
              Show all bookings
            </Button>
          }
        />
      ) : !error ? (
        <ul className="grid gap-8 lg:grid-cols-2">
          {visibleBookings.map((booking) => (
            <li key={booking.id}>
              <BookingTicketCard
                booking={booking}
                holderName={user?.name}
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
