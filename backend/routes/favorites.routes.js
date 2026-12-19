import express from 'express';
import { requireAuth, requireMongoUser, requireApproved } from '../middleware/auth.middleware.js';
import Favorite from '../models/Favorite.js';
import { isValidMediaId, parseBoolFlag } from '../utils/validation.js';
import logger from '../utils/logger.js';

const router = express.Router();
const VALID_MEDIA_TYPES = ['movie', 'tv', 'anime'];

router.use(requireAuth, requireMongoUser, requireApproved);

// Get all favorites (bounded)
router.get('/', async (req, res) => {
  try {
    const isAnime = req.query.anime === 'true';
    const favorites = await Favorite.find({ userId: req.user._id, isAnime })
      .sort({ createdAt: -1 })
      .limit(200);
    res.json({ favorites });
  } catch (error) {
    logger.error('Error fetching favorites', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Add a favorite
router.post('/add', async (req, res) => {
  try {
    const { mediaId, mediaType, title, posterPath, isAnime = false } = req.body ?? {};

    if ((typeof mediaId !== 'string' && typeof mediaId !== 'number') || !isValidMediaId(String(mediaId))) {
      return res.status(400).json({ error: 'Valid mediaId is required' });
    }
    if (!VALID_MEDIA_TYPES.includes(mediaType)) {
      return res.status(400).json({ error: 'Valid mediaType is required' });
    }

    const isAnimeFlag = parseBoolFlag(isAnime);
    if (isAnimeFlag === null) {
      return res.status(400).json({ error: 'Invalid isAnime flag' });
    }

    const safeMediaId = String(mediaId).trim();
    const safeTitle = typeof title === 'string' ? title.trim().slice(0, 300) : '';
    const safePoster = typeof posterPath === 'string' ? posterPath.trim().slice(0, 500) : null;

    const favorite = await Favorite.findOneAndUpdate(
      { userId: req.user._id, mediaId: safeMediaId, isAnime: isAnimeFlag },
      {
        userId: req.user._id,
        mediaId: safeMediaId,
        mediaType,
        title: safeTitle,
        posterPath: safePoster,
        isAnime: isAnimeFlag,
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true }
    );

    res.json({ message: 'Added to favorites', favorite });
  } catch (error) {
    logger.error('Error adding favorite', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Remove a favorite
router.delete('/remove/:mediaId', async (req, res) => {
  try {
    const { mediaId } = req.params;
    if (!isValidMediaId(mediaId)) {
      return res.status(400).json({ error: 'Invalid mediaId' });
    }
    const isAnime = req.query.anime === 'true';
    await Favorite.findOneAndDelete({ userId: req.user._id, mediaId: mediaId.trim(), isAnime });
    res.json({ message: 'Removed from favorites' });
  } catch (error) {
    logger.error('Error removing favorite', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

// Check if a media is in favorites
router.get('/check/:mediaId', async (req, res) => {
  try {
    const { mediaId } = req.params;
    if (!isValidMediaId(mediaId)) {
      return res.status(400).json({ error: 'Invalid mediaId' });
    }
    const isAnime = req.query.anime === 'true';
    const favorite = await Favorite.findOne({ userId: req.user._id, mediaId: mediaId.trim(), isAnime });
    res.json({ isFavorite: Boolean(favorite) });
  } catch (error) {
    logger.error('Error checking favorite', { error: error.message });
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
