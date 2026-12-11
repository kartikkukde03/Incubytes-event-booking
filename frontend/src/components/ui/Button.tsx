import { Loader2 } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "acid";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  loadingText?: string;
  children: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white border-2 border-ink hover:bg-ink hover:text-canvas zine-shadow-sm disabled:bg-stone-300 disabled:text-stone-600 disabled:border-stone-400 disabled:shadow-none",
  secondary:
    "bg-surface text-ink border-2 border-ink hover:bg-acid zine-shadow-sm disabled:bg-surface-muted disabled:text-ink-subtle disabled:border-stone-400 disabled:shadow-none",
  ghost:
    "bg-transparent text-ink border-2 border-transparent hover:border-ink hover:bg-surface-muted disabled:text-ink-subtle",
  danger:
    "bg-danger text-white border-2 border-ink hover:bg-red-800 zine-shadow-sm disabled:bg-stone-300 disabled:text-stone-600 disabled:shadow-none",
  acid:
    "bg-acid text-ink border-2 border-ink hover:bg-vermilion hover:text-white zine-shadow-sm disabled:bg-stone-300 disabled:text-stone-600 disabled:shadow-none",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 py-1.5 text-xs gap-1.5",
  md: "min-h-11 px-4 py-2 text-xs sm:text-sm gap-2",
  lg: "min-h-12 px-5 py-3 text-sm gap-2",
};

export function Button({
  variant = "primary",
  size = "md",
  isLoading = false,
  loadingText,
  disabled,
  type = "button",
  className = "",
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || isLoading);

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      className={`inline-flex items-center justify-center font-display font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer active:translate-y-0.5 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...rest}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>{loadingText ?? children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
