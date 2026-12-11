export type UserRole = "user" | "admin" | string;

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
}

export interface EventCreateRequest {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  event_datetime: string;
  ticket_price: number;
  seats_available: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: string | number;
  max_price?: string | number;
}

export interface AddSeatsRequest {
  seats: number;
}

export type BookingStatus = "confirmed" | "cancelled" | string;

export interface BookingCreateRequest {
  tickets: number;
}

export interface BookingItem {
  id: number;
  user_id: number;
  event_id: number;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
}

export interface BookingDetailItem extends BookingItem {
  event: EventItem;
}

export interface FastApiValidationError {
  loc?: Array<string | number>;
  msg: string;
  type?: string;
}

export interface ApiErrorBody {
  detail?: string | FastApiValidationError[];
}
