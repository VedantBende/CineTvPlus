import express from 'express';
import { requireAuth, requireMongoUser, requireApproved } from '../middleware/auth.middleware.js';
import WatchHistory, { computeWatchProgress } from '../models/WatchHistory.js';
import { isValidMediaId, parsePositiveInt, parseNonNegativeNumber } from '../utils/validation.js';
import logger from '../utils/logger.js';

const router = express.Router();
const VALID_MEDIA_TYPES = ['movie', 'tv', 'anime'];

router.use(requireAuth, requireMongoUser, requireApproved);

// Get in-progress watch history items
router.get('/', async (req, res) => {
  try {
    const history = await WatchHistory.find({
      userId: req.user._id,
      completed: false,
      progress: { $gt: 1 },
    })
      .sort({ lastWatchedAt: -1 })
      .limit(20);

    res.json({ history });
  } catch (error) {
    logger.error('Error fetching watch history', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Update progress scoped by (userId, mediaId, season, episode)
router.post('/update', async (req, res) => {
  try {
    const { mediaId, mediaType, season, episode, currentTime, duration } = req.body ?? {};

    if ((typeof mediaId !== 'string' && typeof mediaId !== 'number') || !isValidMediaId(String(mediaId))) {
      return res.status(400).json({ error: 'Valid mediaId is required' });
    }
    if (!VALID_MEDIA_TYPES.includes(mediaType)) {
      return res.status(400).json({ error: 'Invalid mediaType' });
    }

    const safeCurrentTime = parseNonNegativeNumber(currentTime);
    if (safeCurrentTime === null) {
      return res.status(400).json({ error: 'Valid non-negative currentTime is required' });
    }

    const safeDuration = duration === undefined || duration === null ? 0 : parseNonNegativeNumber(duration);
    if (safeDuration === null) {
      return res.status(400).json({ error: 'Invalid duration' });
    }

    const isEpisodic = mediaType === 'tv' || mediaType === 'anime';
    const seasonNum = isEpisodic ? parsePositiveInt(season) : null;
    const episodeNum = isEpisodic ? parsePositiveInt(episode) : null;

    const filter = {
      userId: req.user._id,
      mediaId: String(mediaId).trim(),
      season: seasonNum,
      episode: episodeNum,
    };

    const computed = safeDuration > 0 ? computeWatchProgress(safeCurrentTime, safeDuration) : null;
    const updateFields = {
      userId: req.user._id,
      mediaId: String(mediaId).trim(),
      mediaType,
      season: seasonNum,
      episode: episodeNum,
      currentTime: safeCurrentTime,
      lastWatchedAt: new Date(),
    };
    if (safeDuration > 0) {
      updateFields.duration = safeDuration;
      updateFields.progress = computed.progress;
      updateFields.completed = computed.completed;
    }

    let history;
    try {
      history = await WatchHistory.findOneAndUpdate(
        filter,
        { $set: updateFields },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true }
      );
    } catch (err) {
      if (err?.code === 11000) {
        history = await WatchHistory.findOneAndUpdate(
          filter,
          { $set: updateFields },
          { returnDocument: 'after', runValidators: true }
        );
      } else {
        throw err;
      }
    }

    res.json({ message: 'Progress updated', history });
  } catch (error) {
    logger.error('Error updating watch progress', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Get specific progress for an item (supports ?season=&episode=)
router.get('/:mediaId', async (req, res) => {
  try {
    const { mediaId } = req.params;
    if (!isValidMediaId(mediaId)) {
      return res.status(400).json({ error: 'Invalid mediaId' });
    }

    const seasonNum = parsePositiveInt(req.query.season);
    const episodeNum = parsePositiveInt(req.query.episode);
    const filter = {
      userId: req.user._id,
      mediaId: mediaId.trim(),
      season: seasonNum,
      episode: episodeNum,
    };

    const history = await WatchHistory.findOne(filter);
    res.json({ progress: history || null });
  } catch (error) {
    logger.error('Error fetching specific progress', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
