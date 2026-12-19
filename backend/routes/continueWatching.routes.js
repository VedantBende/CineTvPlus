import express from 'express';
import { requireAuth, requireMongoUser, requireApproved } from '../middleware/auth.middleware.js';
import ContinueWatching from '../models/ContinueWatching.js';
import { isValidMediaId, parseBoolFlag, parsePositiveInt } from '../utils/validation.js';
import logger from '../utils/logger.js';

const router = express.Router();
const VALID_MEDIA_TYPES = ['movie', 'tv', 'anime'];

router.use(requireAuth, requireMongoUser, requireApproved);

// GET / — Fetch continue watching items for the authenticated user
router.get('/', async (req, res) => {
  try {
    const isAnime = req.query.anime === 'true';
    const query = { userId: req.user._id, isAnime: isAnime ? true : { $ne: true } };

    const items = await ContinueWatching.find(query)
      .sort({ updatedAt: -1 })
      .limit(20);

    res.json({ items });
  } catch (error) {
    logger.error('Error fetching continue watching', { error: error.message });
    res.status(500).json({ error: 'Failed to fetch continue watching list' });
  }
});

// POST / — Add or update a continue watching item (upsert)
router.post('/', async (req, res) => {
  try {
    const { mediaId, mediaType, title, posterPath, backdropPath, season, episode, isAnime = false } = req.body ?? {};

    if ((typeof mediaId !== 'string' && typeof mediaId !== 'number') || !isValidMediaId(String(mediaId))) {
      return res.status(400).json({ error: 'Valid mediaId is required' });
    }
    if (!VALID_MEDIA_TYPES.includes(mediaType)) {
      return res.status(400).json({ error: 'Invalid mediaType' });
    }

    const isAnimeFlag = parseBoolFlag(isAnime);
    if (isAnimeFlag === null) {
      return res.status(400).json({ error: 'Invalid isAnime flag' });
    }

    const safeMediaId = String(mediaId).trim();
    const filter = {
      userId: req.user._id,
      mediaId: safeMediaId,
      isAnime: isAnimeFlag ? true : { $ne: true },
    };

    const safeTitle =
      typeof title === 'string' && title.trim()
        ? title.trim().slice(0, 300)
        : (title?.english || title?.romaji || title?.native || 'Unknown Title').toString().slice(0, 300);

    const updateDoc = {
      userId: req.user._id,
      mediaId: safeMediaId,
      mediaType,
      title: safeTitle,
      posterPath: typeof posterPath === 'string' ? posterPath.trim().slice(0, 500) : null,
      backdropPath: typeof backdropPath === 'string' ? backdropPath.trim().slice(0, 500) : null,
      season: parsePositiveInt(season),
      episode: parsePositiveInt(episode),
      isAnime: isAnimeFlag,
    };

    let item;
    try {
      item = await ContinueWatching.findOneAndUpdate(
        filter,
        updateDoc,
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true }
      );
    } catch (err) {
      // Idempotent retry on concurrent upsert race against unique index
      if (err?.code === 11000) {
        item = await ContinueWatching.findOneAndUpdate(
          filter,
          updateDoc,
          { returnDocument: 'after', runValidators: true }
        );
      } else {
        throw err;
      }
    }

    res.json({ message: 'Continue watching updated', item });
  } catch (error) {
    logger.error('Error upserting continue watching', { error: error.message });
    res.status(500).json({ error: 'Failed to update continue watching' });
  }
});

// DELETE /clear/all — Clear all continue watching history for the active mode
router.delete('/clear/all', async (req, res) => {
  try {
    const isAnime = req.query.anime === 'true';
    const query = { userId: req.user._id, isAnime: isAnime ? true : { $ne: true } };
    await ContinueWatching.deleteMany(query);
    res.json({ message: 'Watch history cleared' });
  } catch (error) {
    logger.error('Error clearing watch history', { error: error.message });
    res.status(500).json({ error: 'Failed to clear watch history' });
  }
});

// DELETE /:mediaId — Remove a single item
router.delete('/:mediaId', async (req, res) => {
  try {
    const { mediaId } = req.params;
    if (!isValidMediaId(mediaId)) {
      return res.status(400).json({ error: 'Invalid mediaId' });
    }
    const isAnime = req.query.anime === 'true';
    const query = { userId: req.user._id, mediaId: mediaId.trim(), isAnime: isAnime ? true : { $ne: true } };
    await ContinueWatching.findOneAndDelete(query);
    res.json({ message: 'Removed from continue watching' });
  } catch (error) {
    logger.error('Error removing continue watching item', { error: error.message });
    res.status(500).json({ error: 'Failed to remove item' });
  }
});

// PATCH /:mediaId/touch — Bump updatedAt to promote item to position 1
router.patch('/:mediaId/touch', async (req, res) => {
  try {
    const { mediaId } = req.params;
    if (!isValidMediaId(mediaId)) {
      return res.status(400).json({ error: 'Invalid mediaId' });
    }

    const isAnimeFlag = parseBoolFlag(req.body?.isAnime);
    if (isAnimeFlag === null) {
      return res.status(400).json({ error: 'Invalid isAnime flag' });
    }

    const query = { userId: req.user._id, mediaId: mediaId.trim(), isAnime: isAnimeFlag ? true : { $ne: true } };
    const item = await ContinueWatching.findOneAndUpdate(
      query,
      { $set: { updatedAt: new Date() } },
      { returnDocument: 'after' }
    );

    if (!item) {
      return res.status(404).json({ error: 'Item not found in continue watching' });
    }

    res.json({ message: 'Item promoted to top', item });
  } catch (error) {
    logger.error('Error touching continue watching item', { error: error.message });
    res.status(500).json({ error: 'Failed to touch item' });
  }
});

export default router;
