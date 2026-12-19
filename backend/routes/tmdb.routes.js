/**
 * TMDB Proxy Routes — Validated & Hardened
 */

import express from 'express';
import {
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
} from '../services/tmdbService.js';
import logger from '../utils/logger.js';

const router = express.Router();

const TRENDING_MEDIA_TYPES = ['movie', 'tv', 'all'];
const ITEM_MEDIA_TYPES = ['movie', 'tv'];
const VALID_TIME_WINDOWS = ['day', 'week'];

function validateId(id) {
  return typeof id === 'string' && /^\d+$/.test(id);
}

function parseValidatedPage(rawPage) {
  if (rawPage === undefined || rawPage === null || rawPage === '') return 1;
  if (typeof rawPage !== 'string' && typeof rawPage !== 'number') return null;
  const str = String(rawPage).trim();
  if (!/^\d+$/.test(str)) return null;
  const p = Number(str);
  return Number.isInteger(p) && p >= 1 && p <= 500 ? p : null;
}

function sendError(res, status, message) {
  return res.status(status).json({ success: false, error: message });
}

function handleTmdbError(res, error, context) {
  const upstreamStatus = error.response?.status;
  logger.error(`TMDB proxy error (${context})`, {
    upstreamStatus,
    error: error.message,
  });

  if (upstreamStatus === 404) {
    return sendError(res, 404, 'Requested media not found');
  }
  if (upstreamStatus === 429) {
    return sendError(res, 429, 'Upstream metadata rate limit exceeded. Please try again shortly.');
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return sendError(res, 504, 'Metadata service request timed out. Please try again.');
  }
  // Never forward upstream 401/403 (would masquerade as user session expiry!)
  return sendError(res, 502, 'Unable to reach metadata service right now.');
}

// GET /api/tmdb/trending/:mediaType/:timeWindow
router.get('/trending/:mediaType/:timeWindow', async (req, res) => {
  try {
    const { mediaType, timeWindow } = req.params;
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);

    if (!TRENDING_MEDIA_TYPES.includes(mediaType)) {
      return sendError(res, 400, "Invalid media type. Must be 'movie', 'tv', or 'all'.");
    }
    if (!VALID_TIME_WINDOWS.includes(timeWindow)) {
      return sendError(res, 400, "Invalid time window. Must be 'day' or 'week'.");
    }
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await fetchAnimeDiscover(mediaType, 'trending', page)
      : await fetchTrending(mediaType, timeWindow, page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'trending');
  }
});

// GET /api/tmdb/:mediaType/popular
router.get('/:mediaType/popular', async (req, res) => {
  try {
    const { mediaType } = req.params;
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);

    const allowed = isAnime ? TRENDING_MEDIA_TYPES : ITEM_MEDIA_TYPES;
    if (!allowed.includes(mediaType)) {
      return sendError(res, 400, "Invalid media type. Must be 'movie' or 'tv'.");
    }
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await fetchAnimeDiscover(mediaType, 'popular', page)
      : await fetchPopular(mediaType, page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'popular');
  }
});

// GET /api/tmdb/:mediaType/top_rated
router.get('/:mediaType/top_rated', async (req, res) => {
  try {
    const { mediaType } = req.params;
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);

    const allowed = isAnime ? TRENDING_MEDIA_TYPES : ITEM_MEDIA_TYPES;
    if (!allowed.includes(mediaType)) {
      return sendError(res, 400, "Invalid media type. Must be 'movie' or 'tv'.");
    }
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await fetchAnimeDiscover(mediaType, 'top_rated', page)
      : await fetchTopRated(mediaType, page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'top_rated');
  }
});

// GET /api/tmdb/movie/now_playing
router.get('/movie/now_playing', async (req, res) => {
  try {
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await fetchAnimeDiscover('movie', 'now_playing', page)
      : await fetchNowPlaying(page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'now_playing');
  }
});

// GET /api/tmdb/movie/upcoming
router.get('/movie/upcoming', async (req, res) => {
  try {
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await fetchAnimeDiscover('movie', 'upcoming', page)
      : await fetchUpcoming(page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'upcoming');
  }
});

// GET /api/tmdb/search/multi
router.get('/search/multi', async (req, res) => {
  try {
    const rawQuery = req.query.query;
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);

    if (typeof rawQuery !== 'string' || !rawQuery.trim()) {
      return sendError(res, 400, 'Search query is required');
    }
    const query = rawQuery.trim();
    if (query.length > 100) {
      return sendError(res, 400, 'Search query too long (max 100 characters)');
    }
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await searchAnimeMulti(query, page)
      : await searchMulti(query, page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'search');
  }
});

// GET /api/tmdb/discover/:mediaType
router.get('/discover/:mediaType', async (req, res) => {
  try {
    const { mediaType } = req.params;
    const { providerId } = req.query;
    const isAnime = req.query.anime === 'true';
    const page = parseValidatedPage(req.query.page);

    const allowed = isAnime ? TRENDING_MEDIA_TYPES : ITEM_MEDIA_TYPES;
    if (!allowed.includes(mediaType)) {
      return sendError(res, 400, "Invalid media type. Must be 'movie' or 'tv'.");
    }
    if (!validateId(typeof providerId === 'string' ? providerId : '')) {
      return sendError(res, 400, 'Valid numeric providerId is required');
    }
    if (!page) {
      return sendError(res, 400, 'Invalid page number. Must be an integer between 1 and 500.');
    }

    const data = isAnime
      ? await discoverAnimeByProvider(mediaType, providerId, page)
      : await discoverByProvider(mediaType, providerId, page);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'discover');
  }
});

// GET /api/tmdb/:mediaType/:id
router.get('/:mediaType/:id', async (req, res) => {
  try {
    const { mediaType, id } = req.params;

    if (!ITEM_MEDIA_TYPES.includes(mediaType)) {
      return sendError(res, 400, "Invalid media type. Must be 'movie' or 'tv'.");
    }
    if (!validateId(id)) {
      return sendError(res, 400, 'Invalid TMDB ID: must be numeric');
    }

    const data = await fetchDetails(mediaType, id);
    return res.json(data);
  } catch (error) {
    return handleTmdbError(res, error, 'details');
  }
});

export default router;
