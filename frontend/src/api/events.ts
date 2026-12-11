import type {
  AddSeatsRequest,
  EventCreateRequest,
  EventFeedQueryParams,
  EventItem,
  EventsFeedResponse,
} from "../types/api";
import { apiRequest } from "./client";

export function listEventsFeed(
  token: string,
  params: EventFeedQueryParams = {},
): Promise<EventsFeedResponse> {
  const query = new URLSearchParams();

  if (params.search?.trim()) query.set("search", params.search.trim());
  if (params.venue_id !== undefined && String(params.venue_id).trim() !== "") {
    query.set("venue_id", String(params.venue_id));
  }
  if (params.category?.trim() && params.category.trim().toLowerCase() !== "all") {
    query.set("category", params.category.trim());
  }
  if (params.max_price !== undefined && String(params.max_price).trim() !== "") {
    query.set("max_price", String(params.max_price));
  }
  if (params.sort?.trim()) {
    query.set("sort", params.sort.trim());
  }

  const queryString = query.toString();
  const path = queryString ? `/api/events?${queryString}` : "/api/events";
  return apiRequest<EventsFeedResponse>(path, { token });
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
