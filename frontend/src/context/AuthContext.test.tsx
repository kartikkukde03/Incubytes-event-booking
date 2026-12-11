import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "./AuthContext";

function AuthProbe() {
  const { user, token, isAuthenticated, isAdmin, login, register, logout } = useAuth();

  return (
    <div>
      <p data-testid="auth-state">
        {isAuthenticated ? `${user?.name} (${user?.role}) [${token}]` : "anonymous"}
      </p>
      <p data-testid="admin-flag">{isAdmin ? "admin" : "standard"}</p>
      <button type="button" onClick={() => login({ email: "ada@example.com", password: "password123" })}>
        Trigger Login
      </button>
      <button
        type="button"
        onClick={() =>
          register({ name: "Ada Lovelace", email: "ada@example.com", password: "password123" })
        }
      >
        Trigger Register
      </button>
      <button type="button" onClick={() => logout()}>
        Trigger Logout
      </button>
    </div>
  );
}

describe("AuthContext", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("logs in, persists token and user, and clears on logout", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            access_token: "token-abc",
            token_type: "bearer",
            user: {
              id: 1,
              name: "Ada Lovelace",
              email: "ada@example.com",
              role: "admin",
              created_at: "2026-12-01T00:00:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    expect(screen.getByTestId("auth-state")).toHaveTextContent("anonymous");

    await user.click(screen.getByRole("button", { name: "Trigger Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent(
        "Ada Lovelace (admin) [token-abc]",
      );
    });
    expect(screen.getByTestId("admin-flag")).toHaveTextContent("admin");
    expect(localStorage.getItem("stagepass_auth")).toContain("token-abc");

    await user.click(screen.getByRole("button", { name: "Trigger Logout" }));
    expect(screen.getByTestId("auth-state")).toHaveTextContent("anonymous");
    expect(localStorage.getItem("stagepass_auth")).toBeNull();
  });

  it("auto-authenticates user immediately after successful registration", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 2,
            name: "Ada Lovelace",
            email: "ada@example.com",
            role: "user",
            created_at: "2026-12-01T00:00:00Z",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: "reg-token",
            token_type: "bearer",
            user: {
              id: 2,
              name: "Ada Lovelace",
              email: "ada@example.com",
              role: "user",
              created_at: "2026-12-01T00:00:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Trigger Register" }));

    await waitFor(() => {
      expect(screen.getByTestId("auth-state")).toHaveTextContent(
        "Ada Lovelace (user) [reg-token]",
      );
    });
    expect(screen.getByTestId("admin-flag")).toHaveTextContent("standard");
  });
});
