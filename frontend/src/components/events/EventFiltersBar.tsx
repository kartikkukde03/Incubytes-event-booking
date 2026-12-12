import { Search, X } from "lucide-react";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { VenueItem } from "../../types/api";
import { formatCurrency } from "../../utils/formatters";
import { Button } from "../ui/Button";
import { InputField } from "../ui/Input";

export type EventSortOption = "date-asc" | "featured" | "price-asc" | "price-desc" | "tickets-asc";

export interface EventFilterValues {
  search: string;
  venueId: string;
  category: string;
  startDate: string;
  endDate: string;
  minPrice: string;
  maxPrice: string;
  sort: EventSortOption;
}

export const INITIAL_EVENT_FILTERS: EventFilterValues = {
  search: "",
  venueId: "",
  category: "All",
  startDate: "",
  endDate: "",
  minPrice: "",
  maxPrice: "",
  sort: "date-asc",
};

export function hasActiveEventFilters(filters: EventFilterValues): boolean {
  return Boolean(
    filters.search.trim() ||
      filters.venueId ||
      (filters.category && filters.category !== "All") ||
      filters.startDate.trim() ||
      filters.endDate.trim() ||
      filters.minPrice.trim() ||
      filters.maxPrice.trim() ||
      filters.sort !== "date-asc",
  );
}

interface EventFiltersBarProps {
  filters: EventFilterValues;
  venues: VenueItem[];
  categoryCounts: Record<string, number>;
  resultCount?: number;
  onApply: (nextFilters: EventFilterValues) => void;
  onReset: () => void;
  isLoading: boolean;
}

export function EventFiltersBar({
  filters,
  venues,
  categoryCounts,
  resultCount,
  onApply,
  onReset,
  isLoading,
}: EventFiltersBarProps) {
  const [draft, setDraft] = useState<EventFilterValues>(filters);
  const venueSelectId = useId();
  const sortSelectId = useId();
  const minPriceId = useId();
  const priceSliderId = useId();
  const startDateId = useId();
  const endDateId = useId();

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onApply(draft);
  };

  const handleImmediateUpdate = (patch: Partial<EventFilterValues>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    onApply(next);
  };

  const handleReset = () => {
    setDraft(INITIAL_EVENT_FILTERS);
    onReset();
  };

  const categories = Object.keys(categoryCounts).length > 0
    ? Object.keys(categoryCounts)
    : ["All"];

  const active = hasActiveEventFilters(filters) || hasActiveEventFilters(draft);
  const sliderVal = draft.maxPrice.trim() ? Number(draft.maxPrice) : 5000;

  return (
    <div className="border-2 border-ink bg-surface p-5 zine-shadow sm:p-6">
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
              name="search"
              type="search"
              autoCorrect="off"
              spellCheck={false}
              placeholder="Title, ticket code (DDJ-0032), city..."
              value={draft.search}
              onChange={(e) => setDraft((prev) => ({ ...prev, search: e.target.value }))}
            />
          </div>

          <div className="flex flex-col gap-1.5 md:col-span-4">
            <label
              htmlFor={venueSelectId}
              className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Venue
            </label>
            <select
              id={venueSelectId}
              name="venueId"
              value={draft.venueId}
              onChange={(e) => handleImmediateUpdate({ venueId: e.target.value })}
              className="min-h-11 w-full border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold text-ink cursor-pointer"
            >
              <option value="">All venues</option>
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.city})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-3 md:justify-end">
            <Button type="submit" size="md" disabled={isLoading}>
              <Search className="h-4 w-4" aria-hidden="true" />
              <span>Search</span>
            </Button>

            {active ? (
              <Button type="button" variant="secondary" size="md" onClick={handleReset}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Clear filters</span>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t-2 border-ink/15 pt-4 lg:flex-row lg:items-center lg:justify-between">
          <div role="group" aria-label="Event category" className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const selected = draft.category === cat;
              const count = categoryCounts[cat] ?? 0;
              return (
                <button
                  key={cat}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleImmediateUpdate({ category: cat })}
                  className={`inline-flex min-h-9 items-center gap-2 border-2 border-ink px-3.5 py-1.5 font-mono text-xs font-bold uppercase transition-all cursor-pointer ${
                    selected
                      ? "bg-ink text-canvas zine-shadow-sm"
                      : "bg-surface text-ink hover:bg-acid"
                  }`}
                >
                  <span>{cat}</span>
                  <span
                    className={`px-1.5 py-0.5 text-[10px] ${
                      selected ? "bg-accent text-white" : "bg-surface-muted text-ink"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 border-2 border-ink bg-surface-muted px-2.5 py-1">
              <label
                htmlFor={startDateId}
                className="font-mono text-[10px] font-bold uppercase text-ink"
              >
                From date
              </label>
              <input
                id={startDateId}
                name="startDate"
                type="date"
                value={draft.startDate}
                onChange={(e) => handleImmediateUpdate({ startDate: e.target.value })}
                className="bg-transparent font-mono text-xs font-bold text-ink focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 border-2 border-ink bg-surface-muted px-2.5 py-1">
              <label
                htmlFor={endDateId}
                className="font-mono text-[10px] font-bold uppercase text-ink"
              >
                To date
              </label>
              <input
                id={endDateId}
                name="endDate"
                type="date"
                value={draft.endDate}
                onChange={(e) => handleImmediateUpdate({ endDate: e.target.value })}
                className="bg-transparent font-mono text-xs font-bold text-ink focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 border-2 border-ink bg-surface-muted px-2.5 py-1">
              <label
                htmlFor={minPriceId}
                className="font-mono text-[10px] font-bold uppercase text-ink"
              >
                Min ₹
              </label>
              <input
                id={minPriceId}
                name="minPrice"
                type="number"
                min={0}
                step={100}
                placeholder="0"
                value={draft.minPrice}
                onChange={(e) => setDraft((prev) => ({ ...prev, minPrice: e.target.value }))}
                className="w-20 bg-transparent font-mono text-xs font-bold text-ink focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2.5 border-2 border-ink bg-surface-muted px-3 py-1.5">
              <label
                htmlFor={priceSliderId}
                className="font-mono text-[10px] font-bold uppercase text-ink"
              >
                MAX:
              </label>
              <input
                id={priceSliderId}
                type="range"
                min={500}
                max={5000}
                step={250}
                value={Number.isNaN(sliderVal) ? 5000 : sliderVal}
                onChange={(e) => {
                  const val = e.target.value;
                  handleImmediateUpdate({ maxPrice: val === "5000" ? "" : val });
                }}
                className="w-24 accent-accent cursor-pointer sm:w-28"
              />
              <span className="font-mono text-xs font-bold text-accent">
                {draft.maxPrice ? formatCurrency(Number(draft.maxPrice)) : "All ₹"}
              </span>
            </div>

            {typeof resultCount === "number" ? (
              <span className="font-mono text-xs font-bold uppercase text-ink-muted">
                {resultCount} {resultCount === 1 ? "event" : "events"}
              </span>
            ) : null}

            <div className="flex items-center gap-2">
              <label
                htmlFor={sortSelectId}
                className="font-mono text-xs font-bold uppercase text-ink-muted"
              >
                Sort:
              </label>
              <select
                id={sortSelectId}
                value={draft.sort}
                onChange={(e) =>
                  handleImmediateUpdate({ sort: e.target.value as EventSortOption })
                }
                className="border-2 border-ink bg-surface px-3 py-1.5 font-mono text-xs font-bold uppercase text-ink cursor-pointer"
              >
                <option value="date-asc">Date: Soonest</option>
                <option value="featured">Featured First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="tickets-asc">Fewest Tickets Left</option>
              </select>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
