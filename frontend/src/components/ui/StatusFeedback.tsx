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
      className="flex flex-col gap-3 rounded-2xl border border-red-300 bg-danger-soft p-4 text-danger sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-0.5 text-sm">
          {title ? <p className="font-semibold">{title}</p> : null}
          <p className="text-red-900">{message}</p>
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
      className="flex flex-col gap-3 rounded-2xl border border-emerald-300 bg-success-soft p-4 text-success sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3 text-sm font-medium">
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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-surface-muted text-ink-muted">
        {icon ?? <Ticket className="h-6 w-6" aria-hidden="true" />}
      </div>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="rounded-2xl border border-border bg-surface p-5 shadow-2xs"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="h-5 w-20 animate-pulse rounded-full bg-surface-muted" />
        <div className="h-5 w-24 animate-pulse rounded-full bg-surface-muted" />
      </div>
      <div className="mt-4 h-7 w-3/4 animate-pulse rounded-lg bg-surface-muted" />
      <div className="mt-2 h-4 w-1/2 animate-pulse rounded-lg bg-surface-muted" />
      <div className="mt-6 flex items-center justify-between border-t border-border pt-4">
        <div className="h-6 w-20 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-10 w-28 animate-pulse rounded-xl bg-surface-muted" />
      </div>
    </div>
  );
}
