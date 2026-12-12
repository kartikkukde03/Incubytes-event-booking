import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it } from "vitest";
import { AuthProvider } from "../../context/AuthContext";
import { BoxOfficeProvider } from "../../context/BoxOfficeContext";
import { Navbar } from "./Navbar";

describe("Navbar", () => {
  afterEach(() => {
    localStorage.clear();
  });

  it("shows Sign in and Create account links when logged out", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <BoxOfficeProvider>
            <Navbar />
          </BoxOfficeProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create account" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "My Bookings" })).not.toBeInTheDocument();
  });

  it("hides Admin link and Host Event for standard users, and shows them for admins", () => {
    localStorage.setItem(
      "stagepass_auth",
      JSON.stringify({
        token: "jwt-user",
        user: {
          id: 1,
          name: "Maya",
          email: "maya@example.com",
          role: "user",
          created_at: "2026-12-01T00:00:00Z",
        },
      }),
    );

    const { unmount } = render(
      <MemoryRouter>
        <AuthProvider>
          <BoxOfficeProvider>
            <Navbar />
          </BoxOfficeProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Events" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My Bookings" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Host Event" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Admin" })).not.toBeInTheDocument();
    unmount();

    localStorage.setItem(
      "stagepass_auth",
      JSON.stringify({
        token: "jwt-admin",
        user: {
          id: 2,
          name: "Grace",
          email: "grace@example.com",
          role: "admin",
          created_at: "2026-12-01T00:00:00Z",
        },
      }),
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <BoxOfficeProvider>
            <Navbar />
          </BoxOfficeProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole("link", { name: "Admin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Host Event" })).toBeInTheDocument();
    expect(screen.getByText("Grace")).toBeInTheDocument();
  });
});
