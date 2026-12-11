import { AlertCircle, CheckCircle2, Ticket } from "lucide-react";
import type { ReactNode } from "react";

export function ErrorBanner({
  title,
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col gap-3 border-2 border-danger bg-danger-soft p-4 text-danger zine-shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5 text-sm">
          {title ? <p className="font-mono text-xs font-bold uppercase">{title}</p> : null}
          <p className="font-medium text-red-950">{message}</p>
        </div>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SuccessBanner({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex flex-col gap-3 border-2 border-ink bg-acid p-4 text-ink zine-shadow-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3 text-sm font-semibold">
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        <span>{message}</span>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  icon,
  action,
}: {
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center border-2 border-ink bg-surface px-6 py-12 text-center zine-shadow">
      <div className="mb-4 flex h-12 w-12 items-center justify-center border-2 border-ink bg-acid text-ink">
        {icon ?? <Ticket className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h2 className="font-editorial text-3xl text-ink">{title}</h2>
      <p className="mt-2 max-w-md font-mono text-xs text-ink-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="border-2 border-ink bg-surface p-5 zine-shadow"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-20 animate-pulse bg-surface-muted" />
        <div className="h-5 w-24 animate-pulse bg-surface-muted" />
      </div>
      <div className="mt-4 h-8 w-3/4 animate-pulse bg-surface-muted" />
      <div className="mt-2 h-4 w-1/2 animate-pulse bg-surface-muted" />
      <div className="mt-6 flex items-center justify-between border-t-2 border-dashed border-ink/20 pt-4">
        <div className="h-6 w-20 animate-pulse bg-surface-muted" />
        <div className="h-10 w-28 animate-pulse bg-surface-muted" />
      </div>
    </div>
  );
}
