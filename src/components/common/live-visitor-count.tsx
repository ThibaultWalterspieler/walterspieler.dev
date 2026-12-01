"use client";

import { FC, useSyncExternalStore } from "react";

import {
  getLiveVisitorCount,
  subscribeToLiveVisitorCount,
} from "@/components/common/live-visitor-count-store";
import {
  LIVE_VISITOR_WINDOW_MINUTES,
  liveVisitorLabel,
} from "@/lib/live-visitors";

const getServerCount = () => null;

const windowText = `in the last ${LIVE_VISITOR_WINDOW_MINUTES} minutes`;

const LiveVisitorCount: FC = () => {
  const count = useSyncExternalStore(
    subscribeToLiveVisitorCount,
    getLiveVisitorCount,
    getServerCount,
  );

  // The box keeps its size while the count is unknown, so the menu does not
  // move when it arrives. No aria-live: a number that changes every minute
  // should not interrupt a screen reader.
  return (
    <div className="text-muted flex h-10 items-center text-sm tabular-nums">
      {count !== null && (
        <span
          className="animate-in fade-in flex items-center gap-2 duration-250"
          title={`Visitors ${windowText}`}
        >
          <span aria-hidden className="relative flex size-2">
            {/* Keyed by the count, so the halo plays once each time it changes. */}
            <span
              className="bg-accent animate-live-halo absolute inset-0 rounded-full"
              key={count}
            />
            <span className="bg-accent relative size-2 rounded-full" />
          </span>
          <span>
            {liveVisitorLabel(count)}
            <span className="sr-only"> on the site {windowText}</span>
          </span>
        </span>
      )}
    </div>
  );
};

export default LiveVisitorCount;
