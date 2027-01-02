import { useEffect, useState } from 'react';

export interface LiveRepoItem {
  name: string;
  description: string;
  language: string;
  stars: number;
  url: string;
  pushedAt: string;
}

export interface GithubStatsPayload {
  ok: boolean;
  handle: string;
  publicRepos: number;
  followers: number;
  edgeColo: string;
  fetchedAt: string;
  latestRepos: LiveRepoItem[];
}

let cachedPayload: GithubStatsPayload | null = null;

export function useGithubStats() {
  const [data, setData] = useState<GithubStatsPayload | null>(cachedPayload);
  const [loading, setLoading] = useState<boolean>(!cachedPayload);

  useEffect(() => {
    if (cachedPayload) return;
    const ctrl = new AbortController();

    fetch('./api/github', { signal: ctrl.signal, headers: { Accept: 'application/json' } })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: GithubStatsPayload | null) => {
        if (json && json.ok) {
          cachedPayload = json;
          setData(json);
        }
      })
      .catch(() => {
        /* Silent graceful fallback when offline or in local static preview */
      })
      .finally(() => setLoading(false));

    return () => ctrl.abort();
  }, []);

  return { stats: data, loading };
}
