import type {
  AddSeatsRequest,
  EventCreateRequest,
  EventItem,
  EventSearchParams,
} from "../types/api";
import { apiRequest } from "./client";

export function listUpcomingEvents(token: string): Promise<EventItem[]> {
  return apiRequest<EventItem[]>("/api/events", { token });
}

export function searchEvents(
  token: string,
  params: EventSearchParams,
): Promise<EventItem[]> {
  const query = new URLSearchParams();

  if (params.name?.trim()) query.set("name", params.name.trim());
  if (params.venue?.trim()) query.set("venue", params.venue.trim());
  if (params.category?.trim()) query.set("category", params.category.trim());
  if (params.start_date) query.set("start_date", params.start_date);
  if (params.end_date) query.set("end_date", params.end_date);
  if (params.min_price !== undefined && String(params.min_price).trim() !== "") {
    query.set("min_price", String(params.min_price));
  }
  if (params.max_price !== undefined && String(params.max_price).trim() !== "") {
    query.set("max_price", String(params.max_price));
  }

  const queryString = query.toString();
  const path = queryString ? `/api/events/search?${queryString}` : "/api/events/search";
  return apiRequest<EventItem[]>(path, { token });
}

export function createEvent(token: string, payload: EventCreateRequest): Promise<EventItem> {
  return apiRequest<EventItem>("/api/events", {
    method: "POST",
    token,
    body: payload,
  });
}

export function updateEvent(
  token: string,
  eventId: number,
  payload: EventCreateRequest,
): Promise<EventItem> {
  return apiRequest<EventItem>(`/api/events/${eventId}`, {
    method: "PUT",
    token,
    body: payload,
  });
}

export function deleteEvent(token: string, eventId: number): Promise<{ message: string }> {
  return apiRequest<{ message: string }>(`/api/events/${eventId}`, {
    method: "DELETE",
    token,
  });
}

export function addEventSeats(
  token: string,
  eventId: number,
  payload: AddSeatsRequest,
): Promise<EventItem> {
  return apiRequest<EventItem>(`/api/events/${eventId}/add-seats`, {
    method: "POST",
    token,
    body: payload,
  });
}
