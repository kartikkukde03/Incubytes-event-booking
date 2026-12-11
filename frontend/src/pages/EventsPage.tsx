import { useDocumentTitle } from "../utils/useDocumentTitle";

export function EventsPage() {
  useDocumentTitle("Upcoming Events");

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-ink sm:text-4xl">Upcoming Events</h1>
      <p className="text-sm text-ink-muted">
        Event discovery, filtering, and booking modal will be implemented next.
      </p>
    </section>
  );
}
