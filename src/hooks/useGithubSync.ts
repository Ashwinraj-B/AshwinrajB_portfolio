import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  GithubApiError,
  fetchGithubProfile,
  fetchGithubRepos,
  type GithubProfile,
  type GithubRepo,
} from "@/lib/github";
import { fetchReadme } from "@/lib/readme";

/** Data is re-checked after 5 minutes, on tab focus, on reconnect and every 10 minutes while open. */
const STALE_MS = 5 * 60 * 1000;
const POLL_MS = 10 * 60 * 1000;
/** A saved copy older than this is not worth showing when GitHub is unreachable. */
const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const CACHE_PREFIX = "portfolio:github:v1:";

type Saved<T> = { data: T; savedAt: number };

function readSaved<T>(key: string): Saved<T> | null {
  try {
    const raw = window.localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const saved = JSON.parse(raw) as Saved<T>;
    if (typeof saved?.savedAt !== "number" || Date.now() - saved.savedAt > CACHE_MAX_AGE_MS) {
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

function writeSaved<T>(key: string, data: T) {
  try {
    window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    /* storage full or blocked: syncing still works without the saved copy */
  }
}

export type GithubQuery<T> = {
  /** Latest data from GitHub, or the last saved copy when GitHub cannot be reached. */
  data: T | undefined;
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  isFetching: boolean;
  /** Time (ms) of the last successful sync, 0 if none. */
  syncedAt: number;
  /** True while showing a saved copy because GitHub could not be reached. */
  fromCache: boolean;
  rateLimited: boolean;
  refetch: () => Promise<unknown>;
};

/**
 * One GitHub-backed query with background refresh and a saved copy.
 * The saved copy is read after mount, so server-rendered and first client HTML always match.
 */
function useGithubQuery<T>(
  kind: string,
  username: string,
  load: (username: string) => Promise<T>,
): GithubQuery<T> {
  const cacheKey = `${kind}:${username.toLowerCase()}`;
  const [saved, setSaved] = useState<Saved<T> | null>(null);
  useEffect(() => {
    setSaved(username ? readSaved<T>(cacheKey) : null);
  }, [cacheKey, username]);

  const q = useQuery({
    queryKey: ["github", kind, username],
    queryFn: async () => {
      const data = await load(username);
      writeSaved(cacheKey, data);
      return data;
    },
    enabled: Boolean(username),
    staleTime: STALE_MS,
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    // One quick retry for a network blip; never hammer GitHub once the quota is gone.
    retry: (count, error) => !(error instanceof GithubApiError && error.rateLimited) && count < 1,
    retryDelay: 2000,
  });

  const live = q.data !== undefined;
  const data = live ? q.data : saved?.data;
  return {
    data,
    isLoading: q.isLoading && !saved,
    isSuccess: data !== undefined,
    isError: q.isError,
    isFetching: q.isFetching,
    syncedAt: live ? q.dataUpdatedAt : (saved?.savedAt ?? 0),
    fromCache: !live && saved !== null,
    rateLimited: q.error instanceof GithubApiError && q.error.rateLimited,
    refetch: q.refetch,
  };
}

export const useGithubProfile = (username: string) =>
  useGithubQuery<GithubProfile>("profile", username, fetchGithubProfile);

export const useGithubRepos = (username: string) =>
  useGithubQuery<GithubRepo[]>("repos", username, fetchGithubRepos);

/** The profile README (github.com/<user>/<user>); `null` means the user has none. */
export const useGithubAbout = (username: string) =>
  useGithubQuery<string | null>("about", username, (u) => fetchReadme({ owner: u, repo: u }));

export type GithubSync = {
  syncedAt: number;
  fromCache: boolean;
  rateLimited: boolean;
  isFetching: boolean;
  /** Re-reads the profile, repositories, About text and every README right now. */
  refresh: () => void;
};

/** Combines the GitHub queries into one status for a "synced" indicator and refresh button. */
export function useGithubSync(parts: GithubQuery<unknown>[]): GithubSync {
  const queryClient = useQueryClient();
  const withData = parts.filter((p) => p.syncedAt > 0);
  const refresh = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ["github"] });
    void queryClient.invalidateQueries({ queryKey: ["readme"] });
  }, [queryClient]);
  return {
    syncedAt: withData.length ? Math.min(...withData.map((p) => p.syncedAt)) : 0,
    fromCache: parts.some((p) => p.fromCache),
    rateLimited: parts.some((p) => p.rateLimited),
    isFetching: parts.some((p) => p.isFetching),
    refresh,
  };
}
