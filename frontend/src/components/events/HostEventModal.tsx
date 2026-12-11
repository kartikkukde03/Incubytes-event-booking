import { useEffect, useId, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { createEvent } from "../../api/events";
import { listVenues } from "../../api/venues";
import type { EventCategory, EventItem, VenueItem } from "../../types/api";
import { Button } from "../ui/Button";
import { InputField } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

const CATEGORIES: EventCategory[] = [
  "Concert",
  "Conference",
  "Sports",
  "Theatre",
  "Comedy",
];

interface HostEventModalProps {
  open: boolean;
  token: string | null;
  onClose: () => void;
  onCreated: (createdEvent: EventItem) => void;
}

export function HostEventModal({
  open,
  token,
  onClose,
  onCreated,
}: HostEventModalProps) {
  const categoryId = useId();
  const venueIdField = useId();

  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [venuesLoading, setVenuesLoading] = useState(false);

  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [ticketCode, setTicketCode] = useState("");
  const [category, setCategory] = useState<EventCategory>("Concert");
  const [venueId, setVenueId] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("08:00 PM");
  const [ticketPriceInr, setTicketPriceInr] = useState("1499");
  const [totalTickets, setTotalTickets] = useState("100");
  const [bannerTag, setBannerTag] = useState("LIVE // ON SALE");
  const [isFeatured, setIsFeatured] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    setIsSubmitting(false);
    setTitle("");
    setSubtitle("");
    setTicketCode("");
    setCategory("Concert");
    setEventDate("");
    setEventTime("08:00 PM");
    setTicketPriceInr("1499");
    setTotalTickets("100");
    setBannerTag("LIVE // ON SALE");
    setIsFeatured(false);

    if (!token) {
      return;
    }
    setVenuesLoading(true);
    listVenues(token)
      .then((data) => {
        setVenues(data);
        setVenueId(data.length > 0 ? String(data[0].id) : "");
      })
      .catch((err) => {
        setError(
          err instanceof ApiError ? err.message : "Unable to load venues from server.",
        );
      })
      .finally(() => setVenuesLoading(false));
  }, [open, token]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Please sign in to host an event.");
      return;
    }
    if (
      !title.trim() ||
      !ticketCode.trim() ||
      !venueId ||
      !eventDate ||
      !eventTime.trim() ||
      !bannerTag.trim()
    ) {
      setError("Please complete all required event fields.");
      return;
    }

    const price = Number(ticketPriceInr);
    const total = Number(totalTickets);
    if (!Number.isInteger(price) || price < 0) {
      setError("Ticket price (₹) must be a whole number of 0 or greater.");
      return;
    }
    if (!Number.isInteger(total) || total < 1) {
      setError("Total tickets must be a whole number of at least 1.");
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createEvent(token, {
        title: title.trim(),
        subtitle: subtitle.trim(),
        ticket_code: ticketCode.trim().toUpperCase(),
        category,
        venue_id: Number(venueId),
        event_date: eventDate,
        event_time: eventTime.trim(),
        ticket_price_inr: price,
        total_tickets: total,
        banner_tag: bannerTag.trim(),
        is_featured: isFeatured,
      });
      onCreated(created);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to publish event. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Host New Event"
      subtitle="Publish directly to the StagePass Box Office schedule"
      maxWidthClass="max-w-2xl"
      lightDismiss={!isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? <ErrorBanner message={error} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Event Title"
            name="title"
            required
            maxLength={200}
            placeholder="Prateek Kuhad — Silhouettes Tour"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <InputField
            label="Subtitle / Tour Name"
            name="subtitle"
            maxLength={300}
            placeholder="Live India Arena Run"
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <InputField
            label="Ticket Code"
            name="ticketCode"
            required
            maxLength={50}
            autoCorrect="off"
            spellCheck={false}
            placeholder="PK-0901"
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={categoryId}
              className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Category
              <span className="ml-1 text-accent" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id={categoryId}
              name="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="min-h-11 w-full border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold uppercase text-ink"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={venueIdField}
              className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Venue
              <span className="ml-1 text-accent" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id={venueIdField}
              name="venueId"
              required
              disabled={venuesLoading || venues.length === 0}
              value={venueId}
              onChange={(e) => setVenueId(e.target.value)}
              className="min-h-11 w-full border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold text-ink disabled:bg-surface-muted"
            >
              {venues.length === 0 ? (
                <option value="">{venuesLoading ? "Loading venues..." : "No venues"}</option>
              ) : (
                venues.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.city})
                  </option>
                ))
              )}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <InputField
            label="Event Date"
            name="eventDate"
            type="date"
            required
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
          />
          <InputField
            label="Show Time"
            name="eventTime"
            required
            maxLength={30}
            placeholder="08:00 PM"
            value={eventTime}
            onChange={(e) => setEventTime(e.target.value)}
          />
          <InputField
            label="Ticket Price (₹)"
            name="ticketPriceInr"
            type="number"
            min={0}
            step={1}
            required
            value={ticketPriceInr}
            onChange={(e) => setTicketPriceInr(e.target.value)}
          />
          <InputField
            label="Total Tickets"
            name="totalTickets"
            type="number"
            min={1}
            step={1}
            required
            value={totalTickets}
            onChange={(e) => setTotalTickets(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-12 sm:items-end">
          <div className="sm:col-span-7">
            <InputField
              label="Banner Tag"
              name="bannerTag"
              required
              maxLength={120}
              placeholder="MUMBAI // OPENING NIGHT"
              value={bannerTag}
              onChange={(e) => setBannerTag(e.target.value)}
            />
          </div>

          <div className="sm:col-span-5">
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 border-2 border-ink bg-surface px-3.5 py-2 font-mono text-xs font-bold uppercase text-ink select-none">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-accent cursor-pointer"
              />
              <span>Featured Headliner</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t-2 border-ink/15 pt-4 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={isSubmitting}
            loadingText="Publishing..."
          >
            Publish Event
          </Button>
        </div>
      </form>
    </Modal>
  );
}
