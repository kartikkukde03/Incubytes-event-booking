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

export interface VenueItem {
  id: number;
  name: string;
  city: string;
  venue_type: string;
}

export type EventCategory = "Concert" | "Conference" | "Sports" | "Theatre" | "Comedy";
export type EventStatus = "ACTIVE" | "SOLD_OUT" | "CANCELLED" | string;

export interface EventItem {
  id: number;
  ticket_code: string;
  title: string;
  subtitle: string;
  category: EventCategory | string;
  venue_id: number;
  venue: VenueItem;
  event_date: string;
  event_time: string;
  ticket_price_inr: number;
  total_tickets: number;
  booked_tickets: number;
  available_tickets: number;
  is_featured: boolean;
  banner_tag: string;
  status: EventStatus;
  created_at: string;
}

export interface EventsFeedResponse {
  events: EventItem[];
  category_counts: Record<string, number>;
  featured_event: EventItem | null;
}

export interface EventCreateRequest {
  ticket_code: string;
  title: string;
  subtitle: string;
  category: EventCategory;
  venue_id: number;
  event_date: string;
  event_time: string;
  ticket_price_inr: number;
  total_tickets: number;
  is_featured: boolean;
  banner_tag: string;
}

export interface EventFeedQueryParams {
  search?: string;
  venue_id?: number | string;
  category?: string;
  start_date?: string;
  end_date?: string;
  min_price?: number | string;
  max_price?: number | string;
  sort?: string;
}

export interface AddSeatsRequest {
  seats: number;
}

export type BookingStatus = "CONFIRMED" | "CANCELLED" | string;

export interface BookingCreateRequest {
  event_id: number;
  quantity: number;
  promo_code?: string | null;
}

export interface EventBookRequest {
  tickets: number;
  promo_code?: string | null;
}

export interface BookingItem {
  id: number;
  booking_ref: string;
  user_id: number;
  event_id: number;
  quantity: number;
  unit_price_inr: number;
  promo_code_applied: string | null;
  discount_inr: number;
  convenience_fee_inr: number;
  total_paid_inr: number;
  status: BookingStatus;
  created_at: string;
  available_tickets?: number | null;
}

export interface BookingDetailItem extends BookingItem {
  event: EventItem;
}

export interface PromoCodeItem {
  code: string;
  discount_percent: number;
  max_discount_inr: number;
  is_active: boolean;
}

export interface FastApiValidationError {
  loc?: Array<string | number>;
  msg: string;
  type?: string;
}

export interface ApiErrorBody {
  detail?: string | FastApiValidationError[];
}
