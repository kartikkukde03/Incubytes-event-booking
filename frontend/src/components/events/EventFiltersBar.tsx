import { Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { EventSearchParams } from "../../types/api";
import { Button } from "../ui/Button";
import { InputField } from "../ui/Input";
import { ErrorBanner } from "../ui/StatusFeedback";

export type EventSortOption = "date-asc" | "price-asc" | "price-desc" | "seats-asc";

export interface EventFilterValues {
  name: string;
  venue: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
}

export const INITIAL_EVENT_FILTERS: EventFilterValues = {
  name: "",
  venue: "",
  category: "",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
};

const CATEGORY_OPTIONS = [
  { label: "All", value: "" },
  { label: "Concert", value: "concert" },
  { label: "Conference", value: "conference" },
  { label: "Sports", value: "sports" },
  { label: "Theatre", value: "theatre" },
];

export function hasActiveEventFilters(filters: EventFilterValues): boolean {
  return Boolean(
    filters.name.trim() ||
      filters.venue.trim() ||
      filters.category.trim() ||
      filters.startDate ||
      filters.endDate ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim(),
  );
}

export function toEventSearchParams(filters: EventFilterValues): EventSearchParams {
  const params: EventSearchParams = {};

  if (filters.name.trim()) params.name = filters.name.trim();
  if (filters.venue.trim()) params.venue = filters.venue.trim();
  if (filters.category.trim()) params.category = filters.category.trim();

  if (filters.startDate) {
    const start = new Date(`${filters.startDate}T00:00:00`);
    if (!Number.isNaN(start.getTime())) {
      params.start_date = start.toISOString();
    }
  }
  if (filters.endDate) {
    const end = new Date(`${filters.endDate}T23:59:59.999`);
    if (!Number.isNaN(end.getTime())) {
      params.end_date = end.toISOString();
    }
  }

  if (filters.minPrice.trim() !== "") params.min_price = filters.minPrice.trim();
  if (filters.maxPrice.trim() !== "") params.max_price = filters.maxPrice.trim();

  return params;
}

interface EventFiltersBarProps {
  filters: EventFilterValues;
  sortBy?: EventSortOption;
  onSortChange?: (nextSort: EventSortOption) => void;
  availableOnly?: boolean;
  onAvailableOnlyChange?: (nextValue: boolean) => void;
  resultCount?: number;
  onApply: (nextFilters: EventFilterValues) => void;
  onReset: () => void;
  isLoading: boolean;
}

export function EventFiltersBar({
  filters,
  sortBy = "date-asc",
  onSortChange,
  availableOnly = false,
  onAvailableOnlyChange,
  resultCount,
  onApply,
  onReset,
  isLoading,
}: EventFiltersBarProps) {
  const [draft, setDraft] = useState<EventFilterValues>(filters);
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(filters.startDate || filters.endDate || filters.minPrice || filters.maxPrice),
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const advancedPanelId = useId();
  const sortSelectId = useId();

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const validateAndApply = (candidate: EventFilterValues) => {
    setValidationError(null);

    if (candidate.minPrice.trim() !== "" && candidate.maxPrice.trim() !== "") {
      const min = Number(candidate.minPrice);
      const max = Number(candidate.maxPrice);
      if (!Number.isNaN(min) && !Number.isNaN(max) && min > max) {
        setValidationError("Minimum price cannot exceed maximum price.");
        return;
      }
    }

    if (candidate.startDate && candidate.endDate && candidate.startDate > candidate.endDate) {
      setValidationError("Start date cannot be after end date.");
      return;
    }

    onApply(candidate);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    validateAndApply(draft);
  };

  const handleCategoryClick = (categoryValue: string) => {
    const nextDraft = { ...draft, category: categoryValue };
    setDraft(nextDraft);
    validateAndApply(nextDraft);
  };

  const handleReset = () => {
    setValidationError(null);
    setDraft(INITIAL_EVENT_FILTERS);
    onReset();
  };

  const active =
    hasActiveEventFilters(filters) ||
    hasActiveEventFilters(draft) ||
    availableOnly ||
    sortBy !== "date-asc";

  return (
    <div className="rounded-3xl border border-border/90 bg-surface p-5 shadow-[var(--shadow-editorial)] sm:p-6">
      <form
        role="search"
        onSubmit={handleSubmit}
        aria-label="Filter upcoming events"
        className="space-y-5"
      >
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <InputField
              label="Search events"
              name="name"
              type="search"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Jazz, summit, theatre..."
              value={draft.name}
              onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div className="md:col-span-4">
            <InputField
              label="Venue"
              name="venue"
              type="text"
              placeholder="Any venue"
              value={draft.venue}
              onChange={(e) => setDraft((prev) => ({ ...prev, venue: e.target.value }))}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-3 md:justify-end">
            <Button
              type="button"
              variant="secondary"
              size="md"
              aria-expanded={showAdvanced}
              aria-controls={advancedPanelId}
              onClick={() => setShowAdvanced((prev) => !prev)}
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>More filters</span>
            </Button>

            <Button type="submit" size="md" disabled={isLoading}>
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Apply filters</span>
            </Button>
          </div>
        </div>

        {showAdvanced ? (
          <div
            id={advancedPanelId}
            className="grid gap-4 rounded-2xl border border-border bg-canvas/70 p-4 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
          >
            <InputField
              label="From date"
              name="startDate"
              type="date"
              value={draft.startDate}
              onChange={(e) => setDraft((prev) => ({ ...prev, startDate: e.target.value }))}
            />
            <InputField
              label="To date"
              name="endDate"
              type="date"
              value={draft.endDate}
              onChange={(e) => setDraft((prev) => ({ ...prev, endDate: e.target.value }))}
            />
            <InputField
              label="Min price ($)"
              name="minPrice"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={draft.minPrice}
              onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
            />
            <InputField
              label="Max price ($)"
              name="maxPrice"
              type="number"
              min={0}
              step="0.01"
              inputMode="decimal"
              placeholder="500.00"
              value={draft.maxPrice}
              onChange={(e) => setDraft((prev) => ({ ...prev, maxPrice: e.target.value }))}
            />
            {onAvailableOnlyChange ? (
              <label className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink select-none">
                <input
                  type="checkbox"
                  checked={availableOnly}
                  onChange={(e) => onAvailableOnlyChange(e.target.checked)}
                  className="h-4 w-4 accent-accent cursor-pointer"
                />
                <span>Available seats only</span>
              </label>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Event category" className="flex flex-wrap items-center gap-2">
            {CATEGORY_OPTIONS.map((option) => {
              const selected = draft.category === option.value;
              return (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleCategoryClick(option.value)}
                  className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    selected
                      ? "border-ink bg-ink text-white shadow-2xs"
                      : "border-border-strong bg-surface text-ink-muted hover:border-ink-muted hover:text-ink"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {typeof resultCount === "number" ? (
              <span className="font-mono text-xs font-medium text-ink-muted">
                {resultCount} {resultCount === 1 ? "event" : "events"}
              </span>
            ) : null}

            {onSortChange ? (
              <div className="flex items-center gap-2">
                <label htmlFor={sortSelectId} className="text-xs font-medium text-ink-muted">
                  Sort:
                </label>
                <select
                  id={sortSelectId}
                  value={sortBy}
                  onChange={(e) => onSortChange(e.target.value as EventSortOption)}
                  className="rounded-xl border border-border-strong bg-canvas/60 px-3 py-1.5 text-xs font-semibold text-ink focus:border-accent cursor-pointer"
                >
                  <option value="date-asc">Date: Soonest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="seats-asc">Fewest Seats Left</option>
                </select>
              </div>
            ) : null}

            {active ? (
              <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Clear filters</span>
              </Button>
            ) : null}
          </div>
        </div>

        {validationError ? <ErrorBanner message={validationError} /> : null}
      </form>
    </div>
  );
}
