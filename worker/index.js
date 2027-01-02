/* Free-Tier Cloudflare Edge Worker API for Devansh Mishra Digital Identity
   Handles /api/github (15-min edge-cached live GitHub stats) & /api/health,
   while static assets are served directly at zero Worker CPU overhead. */

const GITHUB_USER = 'devansh4ttt';
const CACHE_TTL_SECONDS = 900;

function jsonResponse(payload, status = 200, maxAge = 0) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store',
  });
  return new Response(JSON.stringify(payload), { status, headers });
}

async function handleGithubStats(request, ctx) {
  const cache = caches.default;
  const cacheKey = new Request(new URL('/api/github?v=4', request.url).toString(), {
    method: 'GET',
  });

  const cached = await cache.match(cacheKey);
  if (cached) return cached;

  const ghHeaders = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'devansh-world-portfolio/4.0',
  };

  try {
    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USER}`, { headers: ghHeaders }),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=6`, {
        headers: ghHeaders,
      }),
    ]);

    if (!profileRes.ok || !reposRes.ok) {
      return jsonResponse({ ok: false, fallback: true, reason: 'upstream_limit' }, 200, 120);
    }

    const profile = await profileRes.json();
    const repos = await reposRes.json();

    const latestRepos = Array.isArray(repos)
      ? repos
          .filter((r) => r && !r.fork)
          .slice(0, 4)
          .map((r) => ({
            name: String(r.name || ''),
            description: String(r.description || 'Public repository by Devansh Mishra.'),
            language: String(r.language || 'Web'),
            stars: Number(r.stargazers_count || 0),
            url: String(r.html_url || `https://github.com/${GITHUB_USER}`),
            pushedAt: String(r.pushed_at || r.updated_at || ''),
          }))
      : [];

    const payload = {
      ok: true,
      handle: GITHUB_USER,
      publicRepos: Number(profile.public_repos || latestRepos.length),
      followers: Number(profile.followers || 0),
      edgeColo: String(request.cf?.colo || 'EDGE'),
      fetchedAt: new Date().toISOString(),
      latestRepos,
    };

    const res = jsonResponse(payload, 200, CACHE_TTL_SECONDS);
    ctx.waitUntil(cache.put(cacheKey, res.clone()));
    return res;
  } catch {
    return jsonResponse({ ok: false, fallback: true, reason: 'network_error' }, 200, 60);
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === '/api/github' && request.method === 'GET') {
      return handleGithubStats(request, ctx);
    }

    if (url.pathname === '/api/health' && request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          edge: String(request.cf?.colo || 'EDGE'),
          version: '6.0.0',
          timestamp: new Date().toISOString(),
        },
        200,
        0
      );
    }

    if (env && env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not Found', { status: 404 });
  },
};
