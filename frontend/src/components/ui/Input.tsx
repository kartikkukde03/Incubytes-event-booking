import { AlertCircle } from "lucide-react";
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string | null;
  rightElement?: ReactNode;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(function InputField(
  {
    label,
    hint,
    error,
    rightElement,
    id: providedId,
    className = "",
    required,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
        >
          {label}
          {required ? (
            <span className="ml-1 text-accent" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
        {rightElement}
      </div>

      {hint ? (
        <p id={hintId} className="font-mono text-[11px] text-ink-subtle">
          {hint}
        </p>
      ) : null}

      <input
        ref={ref}
        id={id}
        required={required}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy}
        className={`min-h-11 w-full border-2 bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-subtle transition-colors ${
          error
            ? "border-danger bg-danger-soft/30 focus:border-danger"
            : "border-ink focus:bg-acid/10"
        } ${className}`}
        {...rest}
      />

      {error ? (
        <p id={errorId} className="flex items-center gap-1.5 text-xs font-semibold text-danger">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </p>
      ) : null}
    </div>
  );
});
