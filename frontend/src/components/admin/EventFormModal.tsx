import { useEffect, useId, useState, type FormEvent } from "react";
import { ApiError } from "../../api/client";
import { createEvent, updateEvent } from "../../api/events";
import type { EventCreateRequest, EventItem } from "../../types/api";
import { toDateTimeLocalInputValue } from "../../utils/formatters";
import { Button } from "../ui/Button";
import { InputField } from "../ui/Input";
import { Modal } from "../ui/Modal";
import { ErrorBanner } from "../ui/StatusFeedback";

const BASE_CATEGORIES = [
  "concert",
  "conference",
  "sports",
  "theatre",
  "workshop",
  "festival",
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

  const [eventCode, setEventCode] = useState("");
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("concert");
  const [eventDatetime, setEventDatetime] = useState("");
  const [ticketPrice, setTicketPrice] = useState("0");
  const [seatsAvailable, setSeatsAvailable] = useState("50");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    setIsSubmitting(false);
    if (event) {
      setEventCode(event.event_code);
      setName(event.name);
      setVenue(event.venue);
      setCategory(event.category.toLowerCase());
      setEventDatetime(toDateTimeLocalInputValue(event.event_datetime));
      setTicketPrice(String(event.ticket_price));
      setSeatsAvailable(String(event.seats_available));
    } else {
      setEventCode("");
      setName("");
      setVenue("");
      setCategory("concert");
      setEventDatetime("");
      setTicketPrice("0");
      setSeatsAvailable("50");
    }
  }, [event, open]);

  const categories =
    event && !BASE_CATEGORIES.includes(event.category.toLowerCase())
      ? [...BASE_CATEGORIES, event.category.toLowerCase()]
      : BASE_CATEGORIES;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Admin authentication token is missing.");
      return;
    }

    if (!eventCode.trim() || !name.trim() || !venue.trim() || !eventDatetime) {
      setError("Please fill in all required event details.");
      return;
    }

    const parsedDate = new Date(eventDatetime);
    if (Number.isNaN(parsedDate.getTime())) {
      setError("Enter a valid event date and time.");
      return;
    }

    const price = Number(ticketPrice);
    const seats = Number(seatsAvailable);
    if (Number.isNaN(price) || price < 0) {
      setError("Ticket price must be 0 or greater.");
      return;
    }
    if (!Number.isInteger(seats) || seats < 0) {
      setError("Seats available must be a whole number of 0 or greater.");
      return;
    }

    const payload: EventCreateRequest = {
      event_code: eventCode.trim().toUpperCase(),
      name: name.trim(),
      venue: venue.trim(),
      category: category.trim().toLowerCase(),
      event_datetime: parsedDate.toISOString(),
      ticket_price: price,
      seats_available: seats,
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
        err instanceof ApiError
          ? err.message
          : "Unable to save event. Please try again.",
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
          ? `Editing ${event.event_code}`
          : "Publish an upcoming event to the box office schedule."
      }
      maxWidthClass="max-w-xl"
      lightDismiss={!isSubmitting}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? <ErrorBanner message={error} /> : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <InputField
            label="Event code"
            name="eventCode"
            required
            maxLength={50}
            autoCorrect="off"
            spellCheck={false}
            placeholder="CONF-2027"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
          />

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={categorySelectId}
              className="font-mono text-xs font-bold uppercase tracking-wider text-ink"
            >
              Category
              <span className="ml-1 text-accent" aria-hidden="true">
                *
              </span>
            </label>
            <select
              id={categorySelectId}
              name="category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="min-h-11 w-full border-2 border-ink bg-surface px-3.5 py-2 font-mono text-xs font-semibold uppercase text-ink focus:bg-acid/10"
            >
              {categories.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>
        </div>

        <InputField
          label="Event name"
          name="name"
          required
          maxLength={200}
          placeholder="Midnight Jazz Quartet"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <InputField
          label="Venue"
          name="venue"
          required
          maxLength={200}
          placeholder="Civic Opera House"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-1">
            <InputField
              label="Ticket price ($)"
              name="ticketPrice"
              type="number"
              min={0}
              step="0.01"
              required
              value={ticketPrice}
              onChange={(e) => setTicketPrice(e.target.value)}
            />
          </div>
          <div className="sm:col-span-1">
            <InputField
              label="Seats available"
              name="seatsAvailable"
              type="number"
              min={0}
              step={1}
              required
              value={seatsAvailable}
              onChange={(e) => setSeatsAvailable(e.target.value)}
            />
          </div>
          <div className="sm:col-span-1">
            <InputField
              label="Date & time"
              name="eventDatetime"
              type="datetime-local"
              required
              value={eventDatetime}
              onChange={(e) => setEventDatetime(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:justify-end">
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
