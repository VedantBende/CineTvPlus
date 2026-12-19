import express from 'express';
import { isValidNumericId, parsePositiveInt, isSafeHttpUrl } from '../utils/validation.js';
import logger from '../utils/logger.js';

const router = express.Router();

const VALID_MEDIA_TYPES = ['movie', 'tv', 'anime'];
const VALID_LANGS = ['sub', 'dub'];
const VALID_SERVERS = ['otaku1', 'otaku2', 'otaku3'];

export function buildAnimeEmbedUrl({ otakuId, type, episode, lang = 'sub', server = 'otaku1' }) {
  if (!isValidNumericId(otakuId)) {
    return { status: 400, error: 'Invalid otakuId: must be numeric' };
  }
  if (!VALID_MEDIA_TYPES.includes(type)) {
    return { status: 400, error: 'Invalid media type' };
  }
  if (!VALID_LANGS.includes(lang)) {
    return { status: 400, error: 'Invalid lang parameter (must be sub or dub)' };
  }
  if (!VALID_SERVERS.includes(server)) {
    return { status: 400, error: 'Invalid server parameter' };
  }

  const epNum = episode === undefined || episode === null || episode === '' ? 1 : parsePositiveInt(episode);
  if (!epNum) {
    return { status: 400, error: 'Invalid episode parameter: must be a positive integer' };
  }

  const safeId = encodeURIComponent(String(otakuId).trim());
  const safeLang = encodeURIComponent(lang);

  let baseUrl = '';
  let origin = null;

  if (server === 'otaku2') {
    baseUrl = process.env.OTAKU_2_URL;
    origin = isSafeHttpUrl(process.env.OTAKU_ORIGIN) ? new URL(process.env.OTAKU_ORIGIN).origin : null;
  } else if (server === 'otaku3') {
    baseUrl = process.env.OTAKU_3_URL;
    origin = isSafeHttpUrl(process.env.OTAKU_ORIGIN) ? new URL(process.env.OTAKU_ORIGIN).origin : null;
  } else {
    baseUrl = process.env.OTAKU_1_URL;
  }

  if (!baseUrl || baseUrl === 'disabled' || !isSafeHttpUrl(baseUrl)) {
    return { status: 503, error: 'Anime streaming source is disabled or unconfigured' };
  }

  const trimmedBase = baseUrl.replace(/\/+$/, '');
  const url =
    server === 'otaku1'
      ? `${trimmedBase}/stream/ani/${safeId}/${type === 'movie' ? 1 : epNum}/${safeLang}`
      : `${trimmedBase}/${safeId}/${epNum}/${safeLang}`;

  if (!origin) {
    try {
      origin = new URL(trimmedBase).origin;
    } catch {
      origin = null;
    }
  }

  return { status: 200, url, origin, otakuId: String(otakuId).trim() };
}

/**
 * GET /api/anime/embed
 */
router.get('/embed', (req, res) => {
  try {
    const result = buildAnimeEmbedUrl({
      otakuId: req.query.otakuId,
      type: req.query.type,
      episode: req.query.episode,
      lang: typeof req.query.lang === 'string' ? req.query.lang : 'sub',
      server: typeof req.query.server === 'string' ? req.query.server : 'otaku1',
    });

    if (result.status !== 200) {
      return res.status(result.status).json({ success: false, error: result.error });
    }

    return res.json({
      success: true,
      url: result.url,
      origin: result.origin,
      otakuId: result.otakuId,
    });
  } catch (error) {
    logger.error('Anime embed resolution error', { error: error.message });
    return res.status(500).json({ success: false, error: 'Internal server error resolving anime embed' });
  }
});

export default router;
