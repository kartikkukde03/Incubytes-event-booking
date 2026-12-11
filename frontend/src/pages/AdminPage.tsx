import { useDocumentTitle } from "../utils/useDocumentTitle";

export function AdminPage() {
  useDocumentTitle("Admin Console");

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-semibold text-ink sm:text-4xl">Box Office Admin</h1>
      <p className="text-sm text-ink-muted">
        Event creation, editing, deletion, and seat allocation will be implemented in the admin stage.
      </p>
    </section>
  );
}
