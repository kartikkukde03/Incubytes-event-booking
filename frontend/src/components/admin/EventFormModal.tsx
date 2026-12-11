import { useEffect, useId, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { createEvent, updateEvent } from "../../api/events";
import { listVenues } from "../../api/venues";
import type { EventCategory, EventCreateRequest, EventItem, VenueItem } from "../../types/api";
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

interface EventFormModalProps {
  open: boolean;
  event: EventItem | null;
  token: string | null;
  onClose: () => void;
  onSaved: (savedEvent: EventItem, isEdit: boolean) => void;
}

export function EventFormModal({
  open,
  event,
  token,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const isEdit = Boolean(event);
  const categorySelectId = useId();
  const venueSelectId = useId();

  const [venues, setVenues] = useState<VenueItem[]>([]);
  const [ticketCode, setTicketCode] = useState("");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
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

    if (event) {
      setTicketCode(event.ticket_code);
      setTitle(event.title);
      setSubtitle(event.subtitle);
      setCategory((event.category as EventCategory) || "Concert");
      setVenueId(String(event.venue_id));
      setEventDate(event.event_date);
      setEventTime(event.event_time);
      setTicketPriceInr(String(event.ticket_price_inr));
      setTotalTickets(String(event.total_tickets));
      setBannerTag(event.banner_tag);
      setIsFeatured(event.is_featured);
    } else {
      setTicketCode("");
      setTitle("");
      setSubtitle("");
      setCategory("Concert");
      setVenueId("");
      setEventDate("");
      setEventTime("08:00 PM");
      setTicketPriceInr("1499");
      setTotalTickets("100");
      setBannerTag("LIVE // ON SALE");
      setIsFeatured(false);
    }

    if (token) {
      listVenues(token)
        .then((list) => {
          setVenues(list);
          if (!event && list.length > 0) {
            setVenueId(String(list[0].id));
          }
        })
        .catch(() => {
          // Leave existing venue if edit mode
        });
    }
  }, [event, open, token]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Admin authentication token is missing.");
      return;
    }

    if (!ticketCode.trim() || !title.trim() || !venueId || !eventDate || !eventTime.trim()) {
      setError("Please fill in all required event details.");
      return;
    }

    const price = Number(ticketPriceInr);
    const total = Number(totalTickets);
    if (!Number.isInteger(price) || price < 0) {
      setError("Ticket price (₹) must be a whole number of 0 or greater.");
      return;
    }
    if (!Number.isInteger(total) || total < 0) {
      setError("Total tickets must be a whole number of 0 or greater.");
      return;
    }

    const payload: EventCreateRequest = {
      ticket_code: ticketCode.trim().toUpperCase(),
      title: title.trim(),
      subtitle: subtitle.trim(),
      category,
      venue_id: Number(venueId),
      event_date: eventDate,
      event_time: eventTime.trim(),
      ticket_price_inr: price,
      total_tickets: total,
      banner_tag: bannerTag.trim() || "LIVE // ON SALE",
      is_featured: isFeatured,
    };

    setIsSubmitting(true);
    try {
      const saved = event
        ? await updateEvent(token, event.id, payload)
        : await createEvent(token, payload);
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to save event. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Update event" : "Create new event"}
      subtitle={
        isEdit && event
          ? `Editing ${event.ticket_code}`
          : "Publish an upcoming event to the box office schedule."
      }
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
            placeholder="Diljit Dosanjh"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <InputField
            label="Subtitle"
            name="subtitle"
            maxLength={300}
            placeholder="India Tour"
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
            placeholder="DDJ-0032"
            value={ticketCode}
            onChange={(e) => setTicketCode(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={categorySelectId}
              className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Category
            </label>
            <select
              id={categorySelectId}
              name="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="min-h-11 w-full border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold uppercase text-ink"
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={venueSelectId}
              className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Venue
            </label>
            <select
              id={venueSelectId}
              name="venueId"
              required
              value={venueId}
              onChange={(e) => setVenueId(e.target.value)}
              className="min-h-11 w-full border-2 border-ink bg-surface px-3 py-2 font-mono text-xs font-bold text-ink"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} ({v.city})
                </option>
              ))}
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
            min={0}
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
            loadingText={isEdit ? "Saving..." : "Creating..."}
          >
            {isEdit ? "Save changes" : "Create event"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
