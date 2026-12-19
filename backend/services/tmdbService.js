/**
 * TMDB Service — Hardened API client
 *
 * - DNS-over-HTTPS bypass with singleton keep-alive HTTPS agents & deduplication
 * - Bounded in-memory TTL cache (node-cache) with clone-safe filtering
 * - Bounded retry with IP refresh on network/TLS failures
 */

import https from 'https';
import axios from 'axios';
import NodeCache from 'node-cache';
import logger from '../utils/logger.js';

const dnsCache = new Map(); // hostname -> { ip, expiry }

const DOH_ENDPOINTS = [
  { url: 'https://8.8.8.8/resolve', host: 'dns.google' },
  { url: 'https://1.1.1.1/dns-query', host: 'cloudflare-dns.com' },
];

const TMDB_HOSTNAME = 'api.themoviedb.org';
const TMDB_FALLBACK_IP = '13.225.89.10';

// Singleton keep-alive agents for TCP/TLS session reuse
const dohAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 4,
  rejectUnauthorized: true,
});

const tmdbAgent = new https.Agent({
  keepAlive: true,
  maxSockets: 16,
  servername: TMDB_HOSTNAME,
  rejectUnauthorized: true,
});

let tmdbResolvedIp = null;
let pendingDohPromise = null;

async function resolveViaDoH(hostname) {
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiry > Date.now()) {
    return cached.ip;
  }

  for (const { url, host } of DOH_ENDPOINTS) {
    try {
      const resp = await axios.get(url, {
        params: { name: hostname, type: 'A' },
        headers: {
          Accept: 'application/dns-json',
          Host: host,
        },
        timeout: 4000,
        httpsAgent: dohAgent,
      });

      const answers = resp.data?.Answer;
      if (Array.isArray(answers) && answers.length > 0) {
        const aRecord = answers.find((a) => a.type === 1 && typeof a.data === 'string');
        if (aRecord) {
          const ip = aRecord.data;
          const ttl = Math.max(Number(aRecord.TTL) || 300, 300);
          dnsCache.set(hostname, { ip, expiry: Date.now() + ttl * 1000 });
          logger.info('DoH resolved TMDB host', { host: hostname, ttl });
          return ip;
        }
      }
    } catch (err) {
      logger.warn('DoH endpoint lookup failed', { endpoint: host, error: err.message });
    }
  }

  if (hostname === TMDB_HOSTNAME) {
    logger.warn('Using fallback IP for api.themoviedb.org');
    return TMDB_FALLBACK_IP;
  }

  throw new Error(`DNS-over-HTTPS failed to resolve: ${hostname}`);
}

async function ensureTmdbIp(forceRefresh = false) {
  const cached = dnsCache.get(TMDB_HOSTNAME);
  if (!forceRefresh && tmdbResolvedIp && cached && cached.expiry > Date.now()) {
    return tmdbResolvedIp;
  }

  if (forceRefresh) {
    dnsCache.delete(TMDB_HOSTNAME);
    tmdbResolvedIp = null;
  }

  if (!pendingDohPromise) {
    pendingDohPromise = resolveViaDoH(TMDB_HOSTNAME)
      .then((ip) => {
        tmdbResolvedIp = ip;
        return ip;
      })
      .finally(() => {
        pendingDohPromise = null;
      });
  }

  return pendingDohPromise;
}

// Periodic background IP refresh (unref so it never blocks graceful shutdown or tests)
const refreshTimer = setInterval(() => {
  ensureTmdbIp(true).catch((err) => {
    logger.warn('Background TMDB IP refresh failed', { error: err.message });
  });
}, 5 * 60 * 1000);
if (typeof refreshTimer.unref === 'function') {
  refreshTimer.unref();
}

// ─── BOUNDED CACHE SETUP ───────────────────────────────────────
const MAX_CACHE_KEYS = 500;

const cache = new NodeCache({
  stdTTL: 600,
  checkperiod: 120,
  useClones: false, // Read-only convention; callers MUST NOT mutate cached objects
  maxKeys: MAX_CACHE_KEYS,
});

function setCacheSafe(key, value, ttl) {
  try {
    cache.set(key, value, ttl);
  } catch (err) {
    if (err?.errorcode === 'ECACHEFULL') {
      const keys = cache.keys();
      if (keys.length > 0) {
        // Evict oldest 10% slice to avoid unbounded heap growth or thrashing
        const dropCount = Math.max(1, Math.floor(MAX_CACHE_KEYS * 0.1));
        cache.del(keys.slice(0, dropCount));
      }
      try {
        cache.set(key, value, ttl);
      } catch {
        // Skip caching gracefully under extreme churn
      }
    }
  }
}

const CACHE_TTLS = {
  list: 600,
  detail: 3600,
  search: 300,
};

function getTmdbRequestConfig(ip, path, params = {}) {
  const apiKey = process.env.TMDB_API_KEY;
  return {
    url: `https://${ip}/3${path}`,
    method: 'get',
    params: { ...params, api_key: apiKey },
    headers: {
      Accept: 'application/json',
      'User-Agent': 'CineTvPlus/1.0 (Backend Proxy)',
      Host: TMDB_HOSTNAME,
    },
    httpsAgent: tmdbAgent,
    timeout: 5000,
  };
}

async function tmdbFetch(path, params = {}, options = {}) {
  const { cacheTTL = CACHE_TTLS.list, cacheKey: customCacheKey } = options;
  const cacheKey = customCacheKey || `tmdb:${path}:${JSON.stringify(params)}`;

  const cached = cache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let currentIp = await ensureTmdbIp();
  const MAX_RETRIES = 2; // Worst case: 3 * 5s + 1.5s = 16.5s
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        const delay = 500 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      const response = await axios(getTmdbRequestConfig(currentIp, path, params));
      setCacheSafe(cacheKey, response.data, cacheTTL);
      return response.data;
    } catch (error) {
      lastError = error;

      // Do not retry non-429 4xx client errors from TMDB
      if (
        error.response &&
        error.response.status >= 400 &&
        error.response.status < 500 &&
        error.response.status !== 429
      ) {
        throw error;
      }

      // Refresh resolved IP on network/TLS failure before retrying
      if (!error.response && attempt < MAX_RETRIES) {
        try {
          currentIp = await ensureTmdbIp(true);
        } catch {
          // Retain currentIp if DoH fails temporarily
        }
      }

      logger.warn('TMDB fetch attempt failed', {
        path,
        attempt: attempt + 1,
        status: error.response?.status,
        error: error.message,
      });
    }
  }

  throw lastError;
}

// ─── PURE HELPERS (Exported for Unit Tests) ────────────────────
export function filterAnimeResults(data) {
  if (!data || !Array.isArray(data.results)) return data;
  return {
    ...data,
    results: data.results.filter(
      (item) => item?.original_language === 'ja' && Array.isArray(item.genre_ids) && item.genre_ids.includes(16)
    ),
  };
}

export function injectMediaType(data, mediaType) {
  if (!data || !Array.isArray(data.results)) return data;
  return {
    ...data,
    results: data.results.map((item) => ({ ...item, media_type: mediaType })),
  };
}

// ─── PUBLIC API ────────────────────────────────────────────────

export async function fetchTrending(mediaType, timeWindow = 'week', page = 1) {
  return tmdbFetch(`/trending/${mediaType}/${timeWindow}`, { page }, {
    cacheTTL: CACHE_TTLS.list,
  });
}

export async function fetchPopular(mediaType, page = 1) {
  return tmdbFetch(`/${mediaType}/popular`, { language: 'en-US', page }, {
    cacheTTL: CACHE_TTLS.list,
  });
}

export async function fetchTopRated(mediaType, page = 1) {
  return tmdbFetch(`/${mediaType}/top_rated`, { language: 'en-US', page }, {
    cacheTTL: CACHE_TTLS.list,
  });
}

export async function fetchNowPlaying(page = 1) {
  return tmdbFetch('/movie/now_playing', { language: 'en-US', page }, {
    cacheTTL: CACHE_TTLS.list,
  });
}

export async function fetchUpcoming(page = 1) {
  return tmdbFetch('/movie/upcoming', { language: 'en-US', page }, {
    cacheTTL: CACHE_TTLS.list,
  });
}

export async function fetchDetails(mediaType, id) {
  return tmdbFetch(
    `/${mediaType}/${id}`,
    { language: 'en-US', append_to_response: 'credits,videos' },
    { cacheTTL: CACHE_TTLS.detail }
  );
}

export async function searchMulti(query, page = 1) {
  return tmdbFetch('/search/multi', { language: 'en-US', query, page }, {
    cacheTTL: CACHE_TTLS.search,
  });
}

export async function discoverByProvider(mediaType, providerId, page = 1) {
  return tmdbFetch(
    `/discover/${mediaType}`,
    {
      language: 'en-US',
      page,
      with_watch_providers: providerId,
      with_watch_monetization_types: 'flatrate',
      watch_region: 'US',
      sort_by: 'popularity.desc',
    },
    { cacheTTL: CACHE_TTLS.list }
  );
}

export async function fetchAnimeDiscover(mediaType, category, page = 1) {
  let sortBy = 'popularity.desc';
  if (category === 'top_rated') sortBy = 'vote_average.desc';
  else if (category === 'now_playing' || category === 'upcoming') sortBy = 'primary_release_date.desc';

  const targetType = mediaType === 'all' ? 'tv' : mediaType;
  const data = await tmdbFetch(
    `/discover/${targetType}`,
    {
      language: 'en-US',
      page,
      with_genres: '16',
      with_original_language: 'ja',
      sort_by: sortBy,
      'vote_count.gte': category === 'top_rated' ? 200 : 0,
    },
    { cacheTTL: CACHE_TTLS.list }
  );

  // Never mutate cached object in place
  return injectMediaType(data, targetType);
}

export async function searchAnimeMulti(query, page = 1) {
  const data = await tmdbFetch('/search/multi', { language: 'en-US', query, page }, {
    cacheTTL: CACHE_TTLS.search,
  });

  // Never mutate cached object in place (would corrupt standard searchMulti!)
  return filterAnimeResults(data);
}

export async function discoverAnimeByProvider(mediaType, providerId, page = 1) {
  const targetType = mediaType === 'all' ? 'tv' : mediaType;
  return tmdbFetch(
    `/discover/${targetType}`,
    {
      language: 'en-US',
      page,
      with_watch_providers: providerId,
      with_watch_monetization_types: 'flatrate',
      watch_region: 'US',
      sort_by: 'popularity.desc',
      with_genres: '16',
      with_original_language: 'ja',
    },
    { cacheTTL: CACHE_TTLS.list }
  );
}

export function getCacheStats() {
  const stats = cache.getStats();
  return {
    keys: cache.keys().length,
    maxKeys: MAX_CACHE_KEYS,
    hits: stats.hits,
    misses: stats.misses,
  };
}

export default {
  fetchTrending,
  fetchPopular,
  fetchTopRated,
  fetchNowPlaying,
  fetchUpcoming,
  fetchDetails,
  searchMulti,
  discoverByProvider,
  fetchAnimeDiscover,
  searchAnimeMulti,
  discoverAnimeByProvider,
  getCacheStats,
};
