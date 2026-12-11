import type {
  BookingCreateRequest,
  BookingDetailItem,
  BookingItem,
  PromoCodeItem,
} from "../types/api";
import { apiRequest } from "./client";

export function validatePromoCode(token: string, code: string): Promise<PromoCodeItem> {
  return apiRequest<PromoCodeItem>(
    `/api/promo-codes/${encodeURIComponent(code.trim().toUpperCase())}`,
    { token },
  );
}

export function createBooking(
  token: string,
  payload: BookingCreateRequest,
): Promise<BookingItem> {
  return apiRequest<BookingItem>("/api/bookings", {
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
    method: "PATCH",
    token,
  });
}
