import type { VenueItem } from "../types/api";
import { apiRequest } from "./client";

export function listVenues(token: string): Promise<VenueItem[]> {
  return apiRequest<VenueItem[]>("/api/venues", { token });
}
