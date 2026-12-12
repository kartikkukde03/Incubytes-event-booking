import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useBoxOffice } from "../../context/BoxOfficeContext";
import { useToast } from "../../context/ToastContext";
import { formatCurrency } from "../../utils/formatters";
import { HostEventModal } from "../events/HostEventModal";
import { Navbar } from "./Navbar";

export function AppShell() {
  const { token, isAuthenticated, isAdmin } = useAuth();
  const {
    hostModalOpen,
    closeHostModal,
    bumpFeedVersion,
    telemetryEvents,
    featuredHeadlineEvent,
  } = useBoxOffice();
  const { notify } = useToast();
  const navigate = useNavigate();

  const tickerItems =
    isAuthenticated && telemetryEvents.length > 0
      ? telemetryEvents.slice(0, 4).map(
          (ev) =>
            `${ev.title.toUpperCase()} [${ev.ticket_code}] // ${ev.venue.city.toUpperCase()} • ${ev.available_tickets} TICKETS LEFT • ${formatCurrency(ev.ticket_price_inr)}`,
        )
      : isAuthenticated && featuredHeadlineEvent
        ? [
            `HEADLINER: ${featuredHeadlineEvent.title.toUpperCase()} [${featuredHeadlineEvent.ticket_code}] — ${featuredHeadlineEvent.available_tickets} TICKETS LEFT`,
          ]
        : [
            "STAGEPASS INDIA BOX OFFICE // LIVE DATABASE TELEMETRY",
            "SIGN IN TO BROWSE UPCOMING SHOWS AND RESERVE TICKETS",
          ];

  return (
    <div className="flex min-h-dvh flex-col bg-canvas text-ink selection:bg-acid selection:text-ink">
      <div className="film-grain" aria-hidden="true" />

      <div
        aria-hidden="true"
        className="overflow-hidden border-b border-stone-800 bg-ink py-2 text-canvas select-none"
      >
        <div className="animate-marquee flex items-center gap-8 font-mono text-[11px] uppercase tracking-widest">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-8">
              <span className="inline-flex items-center gap-2 font-semibold text-acid">
                <span className="h-2 w-2 rounded-full bg-acid" />
                BOX OFFICE // LIVE
              </span>
              {tickerItems.map((item, idx) => (
                <span key={`${dup}-${idx}`} className="inline-flex items-center gap-8">
                  <span>{item}</span>
                  <span className="text-vermilion">✦</span>
                </span>
              ))}
            </div>
          ))}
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
            <span className="text-stone-300">LIVE CULTURE &amp; COLLECTOR BOX OFFICE</span>
          </div>
          <span className="text-stone-400">DATABASE-BACKED QUANTITY INVENTORY</span>
        </div>
      </footer>

      {isAdmin ? (
        <HostEventModal
          open={hostModalOpen}
          token={token}
          onClose={closeHostModal}
          onCreated={(created) => {
            bumpFeedVersion();
            notify(`Published "${created.title}" (${created.ticket_code}).`, "success");
            navigate("/");
          }}
        />
      ) : null}
    </div>
  );
}
