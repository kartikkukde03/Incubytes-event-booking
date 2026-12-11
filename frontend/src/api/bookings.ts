import type { BookingCreateRequest, BookingDetailItem, BookingItem } from "../types/api";
import { apiRequest } from "./client";

export function bookEventTickets(
  token: string,
  eventId: number,
  payload: BookingCreateRequest,
): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/api/events/${eventId}/book`, {
    method: "POST",
    token,
    body: payload,
  });
}

export function getMyBookings(token: string): Promise<BookingDetailItem[]> {
  return apiRequest<BookingDetailItem[]>("/api/bookings/me", { token });
}

export function cancelBooking(token: string, bookingId: number): Promise<BookingItem> {
  return apiRequest<BookingItem>(`/api/bookings/${bookingId}/cancel`, {
    method: "POST",
    token,
  });
}
