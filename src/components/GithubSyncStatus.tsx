import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

import { cn } from "@/lib/utils";
import type { GithubSync } from "@/hooks/useGithubSync";

function ago(from: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - from) / 1000));
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} d ago`;
}

/** A quiet "synced with GitHub" line with a refresh button. */
export function GithubSyncStatus({ sync, className }: { sync: GithubSync; className?: string }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  if (!sync.syncedAt && !sync.isFetching) return null;

  const when = sync.syncedAt && now ? ago(sync.syncedAt, now) : "";
  let message = sync.isFetching ? "Syncing with GitHub…" : `Synced with GitHub ${when}`.trim();
  if (!sync.isFetching && sync.fromCache) {
    message = sync.rateLimited
      ? `GitHub is limiting requests right now. Showing the copy from ${when}.`
      : `GitHub could not be reached. Showing the copy from ${when}.`;
  }

  return (
    <p
      className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}
      role="status"
      aria-live="polite"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={sync.refresh}
        disabled={sync.isFetching}
        aria-label="Refresh from GitHub"
        title="Refresh from GitHub"
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-60"
      >
        <RefreshCw className={cn("h-3.5 w-3.5", sync.isFetching && "animate-spin")} aria-hidden />
      </button>
    </p>
  );
}
