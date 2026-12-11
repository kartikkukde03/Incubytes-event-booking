import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink">
      <Navbar />
      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8 focus:outline-none"
      >
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <span className="font-medium text-ink-muted">
            StagePass Box Office
          </span>
          <span>Live seat inventory &amp; instant ticket passes</span>
        </div>
      </footer>
    </div>
  );
}
