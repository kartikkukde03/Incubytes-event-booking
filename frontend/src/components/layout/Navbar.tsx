import { LogOut, Menu, ShieldCheck, Ticket, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate("/login");
  };

  const pillNavClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition-all ${
      isActive
        ? "bg-ink text-white shadow-xs"
        : "text-ink-muted hover:text-ink"
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors ${
      isActive
        ? "bg-ink text-white"
        : "text-ink-muted hover:bg-surface-muted hover:text-ink"
    }`;

  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-30 border-b border-border/90 bg-canvas/95 backdrop-blur-md">
      <a href="#main-content" className="visually-hidden skip-link">
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? "/" : "/login"}
          className="group inline-flex items-center gap-3 text-ink no-underline"
        >
          <span
            aria-hidden="true"
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-white shadow-xs transition-colors group-hover:bg-accent-hover"
          >
            <Ticket className="h-5 w-5" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-ink">
              StagePass
            </span>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
              Box Office
            </span>
          </span>
        </Link>

        {isAuthenticated && user ? (
          <>
            <nav
              aria-label="Primary"
              className="hidden items-center gap-1 rounded-full border border-border bg-stone-200/60 p-1 md:flex"
            >
              <NavLink to="/" end className={pillNavClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={pillNavClass}>
                My Bookings
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={pillNavClass}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Admin
                </NavLink>
              ) : null}
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              <div className="flex items-center gap-2 rounded-full border border-border bg-surface py-1.5 pl-2 pr-3 shadow-2xs">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft font-display text-xs font-bold text-accent"
                >
                  {userInitial}
                </span>
                <span className="text-sm font-medium text-ink">{user.name}</span>
                {isAdmin ? <Badge tone="accent">Admin</Badge> : null}
              </div>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              className="flex h-11 w-11 items-center justify-center rounded-xl border border-border-strong bg-surface text-ink md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </>
        ) : (
          <nav aria-label="Account" className="flex items-center gap-2">
            <NavLink to="/login" className={pillNavClass}>
              Sign in
            </NavLink>
            <NavLink
              to="/register"
              className="inline-flex min-h-10 items-center justify-center rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
            >
              Create account
            </NavLink>
          </nav>
        )}
      </div>

      {isAuthenticated && user && mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="border-t border-border bg-surface px-4 py-4 md:hidden"
        >
          <nav aria-label="Mobile Primary" className="flex flex-col gap-1.5">
            <NavLink
              to="/"
              end
              className={mobileNavClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              Events
            </NavLink>
            <NavLink
              to="/bookings"
              className={mobileNavClass}
              onClick={() => setMobileMenuOpen(false)}
            >
              My Bookings
            </NavLink>
            {isAdmin ? (
              <NavLink
                to="/admin"
                className={mobileNavClass}
                onClick={() => setMobileMenuOpen(false)}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Admin
              </NavLink>
            ) : null}
          </nav>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-accent-soft font-display text-xs font-bold text-accent"
              >
                {userInitial}
              </span>
              <span className="text-sm font-semibold text-ink">{user.name}</span>
              {isAdmin ? <Badge tone="accent">Admin</Badge> : null}
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Sign out
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
