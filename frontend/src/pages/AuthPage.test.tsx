import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "../context/AuthContext";
import { ToastProvider } from "../context/ToastContext";
import { AuthPage } from "./AuthPage";

function renderAuthRoute(initialEntry: "/login" | "/register") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />
            <Route path="/" element={<h1>Upcoming Events Home</h1>} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}

describe("AuthPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("validates login fields on submit and displays server 401 errors", async () => {
    const user = userEvent.setup();
    renderAuthRoute("/login");

    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Invalid email or password" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    await user.type(screen.getByLabelText(/Email/i), "ada@example.com");
    await user.type(screen.getByLabelText(/^Password/i), "wrongpass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  });

  it("logs in successfully and redirects to the events homepage", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            access_token: "jwt-ok",
            token_type: "bearer",
            user: {
              id: 1,
              name: "Ada Lovelace",
              email: "ada@example.com",
              role: "user",
              created_at: "2026-12-01T00:00:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      ),
    );

    renderAuthRoute("/login");
    await user.type(screen.getByLabelText(/Email/i), "ada@example.com");
    await user.type(screen.getByLabelText(/^Password/i), "password123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Upcoming Events Home" })).toBeInTheDocument();
    });
  });

  it("validates registration password length, toggles password visibility, and creates account", async () => {
    const user = userEvent.setup();
    renderAuthRoute("/register");

    const passwordInput = screen.getByLabelText(/^Password/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleBtn = screen.getByRole("button", { name: "Show password" });
    await user.click(toggleBtn);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(toggleBtn).toHaveAttribute("aria-pressed", "true");

    await user.type(screen.getByLabelText(/Full name/i), "Grace Hopper");
    await user.type(screen.getByLabelText(/Email/i), "grace@example.com");
    await user.type(passwordInput, "short");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    expect(screen.getByText("Password must be at least 8 characters.")).toBeInTheDocument();

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: 5,
            name: "Grace Hopper",
            email: "grace@example.com",
            role: "user",
            created_at: "2026-12-01T00:00:00Z",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            access_token: "jwt-grace",
            token_type: "bearer",
            user: {
              id: 5,
              name: "Grace Hopper",
              email: "grace@example.com",
              role: "user",
              created_at: "2026-12-01T00:00:00Z",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    await user.clear(passwordInput);
    await user.type(passwordInput, "compiler123");
    await user.click(screen.getByRole("button", { name: "Create account" }));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Upcoming Events Home" })).toBeInTheDocument();
    });
  });
});
