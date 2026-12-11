import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/ui/StatusFeedback";
import { useDocumentTitle } from "../utils/useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle("Page Not Found");

  return (
    <EmptyState
      title="Page not found"
      description="The route you requested doesn't exist in StagePass."
      icon={<Compass className="h-6 w-6" aria-hidden="true" />}
      action={
        <Link
          to="/"
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
        >
          Go to Events
        </Link>
      }
    />
  );
}
