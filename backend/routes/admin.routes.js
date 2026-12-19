import express from 'express';
import { clerkClient } from '@clerk/clerk-sdk-node';
import { requireAuth, requireMongoUser, requireAdmin } from '../middleware/auth.middleware.js';
import User from '../models/User.js';
import ContinueWatching from '../models/ContinueWatching.js';
import Favorite from '../models/Favorite.js';
import WatchHistory from '../models/WatchHistory.js';
import { sendEmail } from '../utils/email.js';
import { getStatusEmailContent } from '../utils/emailTemplates.js';
import { calculateExpiryDate, isValidDuration } from '../utils/dateUtils.js';
import { isValidEmail, isValidObjectId, parsePositiveInt } from '../utils/validation.js';
import logger from '../utils/logger.js';

const router = express.Router();

// Protect all admin routes
router.use(requireAuth, requireMongoUser, requireAdmin);

const validateUserIdParam = (req, res, next) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ error: 'Invalid user ID format' });
  }
  next();
};

function applyAccessDuration(user, accessDuration) {
  if (accessDuration === undefined || accessDuration === null || accessDuration === 'permanent') {
    user.accessDuration = 'permanent';
    user.expiresAt = null;
    user.isPermanent = true;
    return true;
  }

  if (!isValidDuration(accessDuration)) {
    return false;
  }

  const expiry = calculateExpiryDate(accessDuration);
  if (!expiry) {
    return false;
  }

  user.accessDuration = accessDuration;
  user.expiresAt = expiry;
  user.isPermanent = false;
  return true;
}

// Get users (supports optional pagination while keeping { users } compatible)
router.get('/users', async (req, res) => {
  try {
    const page = parsePositiveInt(req.query.page) || 1;
    const requestedLimit = parsePositiveInt(req.query.limit) || 200;
    const limit = Math.min(requestedLimit, 500);
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find().sort({ createdAt: -1 }).select('-preferences').skip(skip).limit(limit),
      User.countDocuments(),
    ]);

    res.json({
      users,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    logger.error('Error fetching admin users', { error: error.message });
    res.status(500).json({ error: 'Server error fetching users' });
  }
});

// Approve user
router.patch('/users/:id/approve', validateUserIdParam, async (req, res) => {
  try {
    const { accessDuration } = req.body ?? {};
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (!applyAccessDuration(user, accessDuration)) {
      return res.status(400).json({ error: 'Invalid access duration' });
    }

    user.status = 'approved';
    await user.save();

    res.json({ message: 'User approved', user });

    const emailContent = getStatusEmailContent('approved', user.name, user);
    if (emailContent && isValidEmail(user.email)) {
      sendEmail(user.email, emailContent.subject, emailContent.html).catch((err) => {
        logger.error('Background approval email failed', { userId: String(user._id), error: err.message });
      });
    }
  } catch (error) {
    logger.error('Error approving user', { error: error.message });
    res.status(500).json({ error: 'Server error approving user' });
  }
});

// Modify/Extend user access
router.patch('/users/:id/extend', validateUserIdParam, async (req, res) => {
  try {
    const { accessDuration } = req.body ?? {};
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.status !== 'approved') {
      return res.status(400).json({ error: 'Can only modify access for approved users' });
    }

    if (!applyAccessDuration(user, accessDuration)) {
      return res.status(400).json({ error: 'Invalid access duration' });
    }

    await user.save();
    res.json({ message: 'User access modified', user });
  } catch (error) {
    logger.error('Error modifying user access', { error: error.message });
    res.status(500).json({ error: 'Server error modifying user access' });
  }
});

// Reject user (cannot target admins or self)
router.patch('/users/:id/reject', validateUserIdParam, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'admin' || user._id.equals(req.user._id)) {
      return res.status(403).json({ error: 'Cannot reject admin users or your own account' });
    }

    user.status = 'rejected';
    await user.save();

    res.json({ message: 'User rejected', user });

    const emailContent = getStatusEmailContent('rejected', user.name);
    if (emailContent && isValidEmail(user.email)) {
      sendEmail(user.email, emailContent.subject, emailContent.html).catch((err) => {
        logger.error('Background rejection email failed', { userId: String(user._id), error: err.message });
      });
    }
  } catch (error) {
    logger.error('Error rejecting user', { error: error.message });
    res.status(500).json({ error: 'Server error rejecting user' });
  }
});

// Revoke user (cannot target admins or self)
router.patch('/users/:id/revoke', validateUserIdParam, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'admin' || user._id.equals(req.user._id)) {
      return res.status(403).json({ error: 'Cannot revoke admin users or your own account' });
    }

    user.status = 'revoked';
    user.accessDuration = null;
    user.expiresAt = null;
    user.isPermanent = false;
    user.lastRevokedAt = new Date();
    user.revokedReason = 'admin-revoked';
    await user.save();

    res.json({ message: 'User revoked', user });

    const emailContent = getStatusEmailContent('revoked', user.name);
    if (emailContent && isValidEmail(user.email)) {
      sendEmail(user.email, emailContent.subject, emailContent.html).catch((err) => {
        logger.error('Background revocation email failed', { userId: String(user._id), error: err.message });
      });
    }
  } catch (error) {
    logger.error('Error revoking user', { error: error.message });
    res.status(500).json({ error: 'Server error revoking user' });
  }
});

// Get user activity (bounded)
router.get('/users/:id/activity', validateUserIdParam, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('lastLogin');
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const currentlyWatching = await ContinueWatching.find({ userId: req.params.id })
      .sort({ updatedAt: -1 })
      .limit(50)
      .lean();

    res.json({
      lastLogin: user.lastLogin,
      currentlyWatching,
    });
  } catch (error) {
    logger.error('Error fetching user activity', { error: error.message });
    res.status(500).json({ error: 'Server error fetching user activity' });
  }
});

// Delete user and cascade associated documents
router.delete('/users/:id', validateUserIdParam, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    if (user.role === 'admin' || user._id.equals(req.user._id)) {
      return res.status(403).json({ error: 'Cannot delete admin users or your own account' });
    }

    await Promise.all([
      ContinueWatching.deleteMany({ userId: user._id }),
      Favorite.deleteMany({ userId: user._id }),
      WatchHistory.deleteMany({ userId: user._id }),
    ]);

    await clerkClient.users.deleteUser(user.clerkUserId);
    await User.findByIdAndDelete(user._id);

    logger.info('Admin deleted user with cascade cleanup', { userId: String(user._id) });
    res.json({ message: 'User and associated data deleted successfully' });
  } catch (error) {
    logger.error('Error deleting user', { error: error.message });
    res.status(500).json({ error: 'Server error deleting user' });
  }
});

export default router;
