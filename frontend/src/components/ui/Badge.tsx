import type { ReactNode } from "react";

export type BadgeTone =
  | "neutral"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "ink"
  | "acid";

interface BadgeProps {
  tone?: BadgeTone;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-surface-muted text-ink border-ink",
  accent: "bg-accent text-white border-ink",
  success: "bg-acid text-ink border-ink",
  warning: "bg-amber-200 text-ink border-ink",
  danger: "bg-danger-soft text-danger border-danger",
  ink: "bg-ink text-canvas border-ink",
  acid: "bg-acid text-ink border-ink",
};

export function Badge({
  tone = "neutral",
  icon,
  className = "",
  children,
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide leading-tight ${toneClasses[tone]} ${className}`}
    >
      {icon ? <span aria-hidden="true">{icon}</span> : null}
      <span>{children}</span>
    </span>
  );
}
