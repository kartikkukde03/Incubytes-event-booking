import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, apiRequest, extractApiErrorMessage } from "./client";

describe("api client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("extracts readable errors from string details and FastAPI 422 arrays", () => {
    expect(extractApiErrorMessage({ detail: "Event code already exists" })).toBe(
      "Event code already exists",
    );
    expect(
      extractApiErrorMessage({
        detail: [
          { loc: ["body", "password"], msg: "String should have at least 8 characters" },
        ],
      }),
    ).toBe("password: String should have at least 8 characters");
    expect(extractApiErrorMessage(null, "Fallback message")).toBe("Fallback message");
  });

  it("attaches Bearer token when provided and parses JSON response", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: "healthy" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const data = await apiRequest<{ status: string }>("/health", { token: "jwt-123" });

    expect(data).toEqual({ status: "healthy" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [requestUrl, requestInit] = fetchMock.mock.calls[0];
    expect(requestUrl).toBe("/health");
    expect(new Headers(requestInit.headers).get("Authorization")).toBe("Bearer jwt-123");
  });

  it("triggers onUnauthorized callback and throws ApiError on 401", async () => {
    const onUnauthorized = vi.fn();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Invalid or expired authentication token" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await expect(
      apiRequest("/api/events", { token: "expired", onUnauthorized }),
    ).rejects.toThrow(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });
});
