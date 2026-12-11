import { Outlet } from "react-router-dom";
import { Navbar } from "./Navbar";

export function AppShell() {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink selection:bg-acid selection:text-ink">
      <div className="film-grain" aria-hidden="true" />

      <div
        aria-hidden="true"
        className="overflow-hidden border-b border-stone-800 bg-ink py-2 text-canvas select-none"
      >
        <div className="animate-marquee flex items-center gap-8 font-mono text-[11px] uppercase tracking-widest">
          <div className="flex items-center gap-8">
            <span className="inline-flex items-center gap-2 font-semibold text-acid">
              <span className="h-2 w-2 rounded-full bg-acid" />
              BOX OFFICE TELEMETRY // LIVE INVENTORY
            </span>
            <span>CONCERTS • CONFERENCES • SPORTS • THEATRE</span>
            <span className="text-vermilion">✦</span>
            <span>ATOMIC SEAT RESERVATIONS &amp; INSTANT PASSES</span>
            <span className="text-vermilion">✦</span>
            <span>STAGEPASS // COLLECTOR BOX OFFICE EDITION</span>
            <span className="text-vermilion">✦</span>
          </div>
          <div className="flex items-center gap-8">
            <span className="inline-flex items-center gap-2 font-semibold text-acid">
              <span className="h-2 w-2 rounded-full bg-acid" />
              BOX OFFICE TELEMETRY // LIVE INVENTORY
            </span>
            <span>CONCERTS • CONFERENCES • SPORTS • THEATRE</span>
            <span className="text-vermilion">✦</span>
            <span>ATOMIC SEAT RESERVATIONS &amp; INSTANT PASSES</span>
            <span className="text-vermilion">✦</span>
            <span>STAGEPASS // COLLECTOR BOX OFFICE EDITION</span>
            <span className="text-vermilion">✦</span>
          </div>
        </div>
      </div>

      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 focus:outline-none"
      >
        <Outlet />
      </main>

      <footer className="mt-14 border-t-2 border-ink bg-ink text-canvas">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 font-mono text-xs sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <span className="bg-accent px-2 py-0.5 font-bold text-white">STAGEPASS</span>
            <span className="text-stone-300">AVANT-GARDE LIVE CULTURE &amp; BOX OFFICE</span>
          </div>
          <span className="text-stone-400">VERIFIED REAL-TIME SEAT INVENTORY</span>
        </div>
      </footer>
    </div>
  );
}
