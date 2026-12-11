import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink selection:bg-orange-200 selection:text-ink">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 focus:outline-none"
      >
        <Outlet />
      </main>
      <footer className="mt-8 border-t border-border/90 bg-surface/60">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold text-ink">StagePass</span>
            <span aria-hidden="true">•</span>
            <span>Official Box Office &amp; Verified Seat Reservations</span>
          </div>
          <span className="font-mono text-[11px] uppercase tracking-wider text-ink-subtle">
            Live Seat Inventory
          </span>
        </div>
      </footer>
    </div>
  );
}
