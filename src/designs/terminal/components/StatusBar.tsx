"use client";

import { useEffect, useState } from "react";
import { usePortfolioData } from "@/lib/portfolio-data";

export default function StatusBar() {
  const { config } = usePortfolioData();
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const tick = () =>
      setTime(new Date().toLocaleTimeString("en-US", { timeZone: "Asia/Kolkata", hour12: false }));
    const initial = setTimeout(tick, 0);
    const interval = setInterval(tick, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="flex items-center gap-3 border-t border-[var(--t-border)] px-4 py-1.5 terminal-code text-xs text-[var(--t-muted-3)] flex-shrink-0 select-none">
      <span>~/portfolio</span>
      {config.currently_doing && (
        <span className="hidden sm:inline min-w-0 truncate">
          ▸ {config.currently_doing}
        </span>
      )}
      {time && (
        <span aria-hidden="true" className="ml-auto tabular-nums hidden min-[420px]:inline">
          {time} IST
        </span>
      )}
    </div>
  );
}
