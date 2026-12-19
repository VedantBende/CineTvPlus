import { ClerkExpressRequireAuth } from '@clerk/clerk-sdk-node';
import User from '../models/User.js';
import logger from '../utils/logger.js';

// 1. Verify Clerk JWT cryptographically (adapter isolates SDK for clean @clerk/express swap)
export const requireAuth = (req, res, next) => {
  return ClerkExpressRequireAuth()(req, res, (err) => {
    if (err) {
      logger.warn('Clerk authentication failed', {
        path: req.path,
        status: err.status || err.statusCode || 401,
      });
      err.status = err.status || err.statusCode || 401;
      return next(err);
    }
    if (!req.auth?.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
  });
};

// 2. Load corresponding MongoDB user record
export const requireMongoUser = async (req, res, next) => {
  try {
    if (!req.auth?.userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await User.findOne({ clerkUserId: req.auth.userId });
    if (!user) {
      return res.status(404).json({ error: 'User not found. Please sign out and back in.' });
    }

    req.user = user;
    next();
  } catch (error) {
    logger.error('Mongo user lookup failed', { error: error.message });
    res.status(500).json({ error: 'Internal server error' });
  }
};

// 3. Admin Role Guard
export const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// 4. Approved Account Guard (with exact timestamp expiry check)
export const requireApproved = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  if (req.user.role === 'admin') {
    return next();
  }
  if (req.user.status !== 'approved') {
    return res.status(403).json({
      error: `Access denied. Status: ${req.user.status}`,
      status: req.user.status,
    });
  }

  if (!req.user.isPermanent && req.user.expiresAt && new Date(req.user.expiresAt) < new Date()) {
    return res.status(403).json({
      error: 'Access expired',
      status: 'revoked',
      revokedReason: 'auto-expired',
    });
  }

  next();
};
