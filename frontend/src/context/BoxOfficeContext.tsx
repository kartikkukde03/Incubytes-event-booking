import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { EventItem } from "../types/api";

interface BoxOfficeContextValue {
  feedVersion: number;
  bumpFeedVersion: () => void;
  hostModalOpen: boolean;
  openHostModal: () => void;
  closeHostModal: () => void;
  telemetryEvents: EventItem[];
  featuredHeadlineEvent: EventItem | null;
  setLiveFeedSnapshot: (events: EventItem[], featured: EventItem | null) => void;
}

const BoxOfficeContext = createContext<BoxOfficeContextValue | null>(null);

export function BoxOfficeProvider({ children }: { children: ReactNode }) {
  const [feedVersion, setFeedVersion] = useState(0);
  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [telemetryEvents, setTelemetryEvents] = useState<EventItem[]>([]);
  const [featuredHeadlineEvent, setFeaturedHeadlineEvent] = useState<EventItem | null>(null);

  const bumpFeedVersion = useCallback(() => {
    setFeedVersion((prev) => prev + 1);
  }, []);

  const openHostModal = useCallback(() => {
    setHostModalOpen(true);
  }, []);

  const closeHostModal = useCallback(() => {
    setHostModalOpen(false);
  }, []);

  const setLiveFeedSnapshot = useCallback(
    (events: EventItem[], featured: EventItem | null) => {
      setTelemetryEvents(events);
      setFeaturedHeadlineEvent(featured);
    },
    [],
  );

  const value = useMemo(
    () => ({
      feedVersion,
      bumpFeedVersion,
      hostModalOpen,
      openHostModal,
      closeHostModal,
      telemetryEvents,
      featuredHeadlineEvent,
      setLiveFeedSnapshot,
    }),
    [
      bumpFeedVersion,
      closeHostModal,
      featuredHeadlineEvent,
      feedVersion,
      hostModalOpen,
      openHostModal,
      setLiveFeedSnapshot,
      telemetryEvents,
    ],
  );

  return <BoxOfficeContext.Provider value={value}>{children}</BoxOfficeContext.Provider>;
}

export function useBoxOffice(): BoxOfficeContextValue {
  const context = useContext(BoxOfficeContext);
  if (!context) {
    throw new Error("useBoxOffice must be used within a BoxOfficeProvider");
  }
  return context;
}
