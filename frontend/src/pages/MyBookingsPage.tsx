import { useDocumentTitle } from "../utils/useDocumentTitle";

export function MyBookingsPage() {
  useDocumentTitle("My Bookings");

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-ink sm:text-4xl">My Bookings</h1>
      <p className="text-sm text-ink-muted">
        Ticket passes and cancellation actions will be implemented in the bookings stage.
      </p>
    </section>
  );
}
