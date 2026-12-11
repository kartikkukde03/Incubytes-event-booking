import type { LoginRequest, RegisterRequest, TokenResponse, User } from "../types/api";
import { apiRequest } from "./client";

export function registerUser(payload: RegisterRequest): Promise<User> {
  return apiRequest<User>("/api/auth/register", {
    method: "POST",
    body: payload,
  });
}

export function loginUser(payload: LoginRequest): Promise<TokenResponse> {
  return apiRequest<TokenResponse>("/api/auth/login", {
    method: "POST",
    body: payload,
  });
}
