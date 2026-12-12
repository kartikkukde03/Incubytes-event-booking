import { LogOut, Menu, Plus, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useBoxOffice } from "../../context/BoxOfficeContext";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { openHostModal } = useBoxOffice();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate("/login");
  };

  const handleHostClick = () => {
    setMobileMenuOpen(false);
    openHostModal();
  };

  const zineNavClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 px-4 py-1.5 font-display text-xs sm:text-sm font-bold uppercase tracking-wider transition-all ${
      isActive ? "bg-ink text-canvas" : "text-ink hover:bg-ink/10"
    }`;

  const mobileNavClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 px-3.5 py-2.5 font-display text-xs font-bold uppercase tracking-wider transition-colors ${
      isActive ? "bg-ink text-canvas" : "text-ink hover:bg-surface-muted"
    }`;

  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-40 border-b-2 border-ink bg-canvas/95 backdrop-blur-md">
      <a href="#main-content" className="visually-hidden skip-link">
        Skip to main content
      </a>

      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? "/" : "/login"}
          className="group inline-flex items-center gap-3.5 text-ink no-underline"
        >
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center border-2 border-ink bg-ink text-canvas transition-colors group-hover:bg-accent"
          >
            <svg
              className="h-6 w-6"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="9" />
              <circle cx="12" cy="12" r="3" fill="currentColor" />
              <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="flex items-center gap-2">
              <span className="font-display text-xl font-extrabold uppercase tracking-tight text-ink">
                StagePass
              </span>
              <span className="bg-accent px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                INDIA
              </span>
            </span>
            <span className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.22em] text-ink-muted">
              Avant-Garde Box Office
            </span>
          </span>
        </Link>

        {isAuthenticated && user ? (
          <>
            <nav
              aria-label="Primary"
              className="hidden items-center gap-1.5 border-2 border-ink bg-surface-muted p-1 zine-shadow-sm md:flex"
            >
              <NavLink to="/" end className={zineNavClass}>
                Events
              </NavLink>
              <NavLink to="/bookings" className={zineNavClass}>
                My Bookings
              </NavLink>
              {isAdmin ? (
                <NavLink to="/admin" className={zineNavClass}>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Admin
                </NavLink>
              ) : null}
            </nav>

            <div className="hidden items-center gap-2.5 md:flex">
              {isAdmin ? (
                <Button variant="acid" size="sm" onClick={handleHostClick}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Host Event</span>
                </Button>
              ) : null}

              <div className="flex items-center gap-2.5 border-2 border-ink bg-ink px-3 py-1.5 text-canvas">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 items-center justify-center bg-acid font-display text-xs font-extrabold text-ink"
                >
                  {userInitial}
                </span>
                <span className="font-mono text-xs font-bold tracking-wide">{user.name}</span>
                {isAdmin ? <Badge tone="acid">Admin</Badge> : null}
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
              className="flex h-11 w-11 items-center justify-center border-2 border-ink bg-surface text-ink zine-shadow-sm md:hidden cursor-pointer"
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
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `inline-flex min-h-10 items-center px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider border-2 border-ink transition-colors ${
                  isActive ? "bg-ink text-canvas" : "bg-surface text-ink hover:bg-acid"
                }`
              }
            >
              Sign in
            </NavLink>
            <NavLink
              to="/register"
              className="inline-flex min-h-10 items-center justify-center border-2 border-ink bg-accent px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-white zine-shadow-sm transition-colors hover:bg-ink"
            >
              Create account
            </NavLink>
          </nav>
        )}
      </div>

      {isAuthenticated && user && mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="border-t-2 border-ink bg-surface px-4 py-4 md:hidden"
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

          {isAdmin ? (
            <div className="mt-3">
              <Button variant="acid" size="sm" className="w-full" onClick={handleHostClick}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Host Event</span>
              </Button>
            </div>
          ) : null}

          <div className="mt-4 flex items-center justify-between border-t-2 border-ink/20 pt-4">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center bg-ink font-display text-xs font-bold text-acid"
              >
                {userInitial}
              </span>
              <span className="font-mono text-xs font-bold text-ink">{user.name}</span>
              {isAdmin ? <Badge tone="acid">Admin</Badge> : null}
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
