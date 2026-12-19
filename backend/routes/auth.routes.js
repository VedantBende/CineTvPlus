import express from 'express';
import { clerkClient } from '@clerk/clerk-sdk-node';
import { requireAuth } from '../middleware/auth.middleware.js';
import User from '../models/User.js';
import ContinueWatching from '../models/ContinueWatching.js';
import Favorite from '../models/Favorite.js';
import WatchHistory from '../models/WatchHistory.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Synchronize authenticated Clerk user to MongoDB using authoritative Clerk claims
router.post('/sync', requireAuth, async (req, res) => {
  try {
    const { userId } = req.auth;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication failed' });
    }

    // Fast path: update lastLogin atomically for existing user
    const existing = await User.findOneAndUpdate(
      { clerkUserId: userId },
      { $set: { lastLogin: new Date() } },
      { returnDocument: 'after' }
    );
    if (existing) {
      return res.json({ user: existing });
    }

    // New user: fetch authoritative verified email & name from Clerk (never trust req.body identity)
    const clerkUser = await clerkClient.users.getUser(userId);
    const primaryEmail =
      clerkUser.emailAddresses?.find((e) => e.id === clerkUser.primaryEmailAddressId)?.emailAddress ||
      clerkUser.emailAddresses?.[0]?.emailAddress;

    if (!primaryEmail) {
      return res.status(400).json({ error: 'A verified email address is required for account sync' });
    }

    const displayName =
      [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ').trim() ||
      clerkUser.username ||
      'User';

    let user;
    try {
      user = await User.create({
        clerkUserId: userId,
        email: primaryEmail.toLowerCase().trim(),
        name: displayName,
        status: 'pending',
        role: 'user',
        lastLogin: new Date(),
      });
      logger.info('New user profile created via Clerk sync', { userId: String(user._id) });
    } catch (createErr) {
      // Handle concurrent first-login E11000 race cleanly
      if (createErr?.code === 11000) {
        const raceUser = await User.findOne({ clerkUserId: userId });
        if (raceUser) {
          return res.json({ user: raceUser });
        }
        return res.status(409).json({ error: 'An account with this email already exists' });
      }
      throw createErr;
    }

    return res.json({ user });
  } catch (error) {
    logger.error('Error syncing user', { error: error.message });
    return res.status(500).json({ error: 'Server error during account sync' });
  }
});

// Delete authenticated user and cascade all associated MongoDB records
router.delete('/delete', requireAuth, async (req, res) => {
  try {
    const { userId } = req.auth;
    if (!userId) {
      return res.status(401).json({ error: 'Authentication failed' });
    }

    const mongoUser = await User.findOne({ clerkUserId: userId });
    if (mongoUser) {
      await Promise.all([
        ContinueWatching.deleteMany({ userId: mongoUser._id }),
        Favorite.deleteMany({ userId: mongoUser._id }),
        WatchHistory.deleteMany({ userId: mongoUser._id }),
      ]);
    }

    await clerkClient.users.deleteUser(userId);

    if (mongoUser) {
      await User.findByIdAndDelete(mongoUser._id);
    }

    logger.info('User self-deleted with cascade cleanup', {
      mongoUserId: mongoUser ? String(mongoUser._id) : null,
    });
    return res.json({ message: 'User deleted successfully' });
  } catch (error) {
    logger.error('Error deleting user', { error: error.message });
    return res.status(500).json({ error: 'Failed to delete user' });
  }
});

export default router;
