// Must execute FIRST before any other module reads process.env
import './config/env.js';

import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import connectDB from './config/db.js';
import { validateEnv } from './config/validateEnv.js';
import { getCacheStats } from './services/tmdbService.js';
import authRoutes from './routes/auth.routes.js';
import adminRoutes from './routes/admin.routes.js';
import favoritesRoutes from './routes/favorites.routes.js';
import historyRoutes from './routes/history.routes.js';
import tmdbRoutes from './routes/tmdb.routes.js';
import continueWatchingRoutes from './routes/continueWatching.routes.js';
import animeRoutes from './routes/anime.routes.js';
import { requireAuth, requireMongoUser, requireApproved } from './middleware/auth.middleware.js';
import { initDatabaseKeepAlive, checkDatabaseHealth } from './utils/dbHealth.js';
import { startCronJobs } from './utils/cronJobs.js';
import {
  globalLimiter,
  authLimiter,
  adminLimiter,
  tmdbLimiter,
  dbWriteLimiter,
} from './middleware/rateLimiter.middleware.js';
import { isSafeHttpUrl } from './utils/validation.js';
import logger from './utils/logger.js';

const app = express();
const PORT = process.env.PORT || 5000;
const isProduction = process.env.NODE_ENV === 'production';

// Trust first reverse proxy hop (Render) so rate limiters see real client IP
app.set('trust proxy', 1);

// Filter valid HTTP/HTTPS origins only (exclude 'disabled' / undefined)
const filterValidUrls = (list) => list.filter((u) => typeof u === 'string' && isSafeHttpUrl(u));

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'", ...filterValidUrls([process.env.TMDB_BASE_URL])],
        frameSrc: [
          "'self'",
          ...filterValidUrls([
            process.env.PLAYER_ALPHA_BASE_URL,
            process.env.PLAYER_ALPHA_WILDCARD_URL,
            process.env.PLAYER_BETA_BASE_URL,
            process.env.PLAYER_GAMMA_BASE_URL,
          ]),
        ],
        frameAncestors: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    frameguard: { action: 'sameorigin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    xXssProtection: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Permissions-Policy header not emitted by default in Helmet
app.use((req, res, next) => {
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// Strict CORS allowlist (localhost & devtunnels allowed strictly outside production)
const allowedOrigins = [
  process.env.FRONTEND_URL,
  'https://cinetvplus.vercel.app',
  ...(!isProduction ? ['http://localhost:3000', /\.devtunnels\.ms$/] : []),
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));

// Lightweight request logging (no query secrets, no body PII)
app.use((req, res, next) => {
  logger.info('HTTP request', { method: req.method, path: req.path });
  next();
});

// Root wake endpoint for Render load balancer
app.get('/', (req, res) => {
  res.status(200).send('CineTv+ API: Active');
});

app.use(globalLimiter);

// Database-aware health endpoint (returns 503 if MongoDB is disconnected)
app.get('/api/health', async (req, res) => {
  const dbHealth = await checkDatabaseHealth();
  const statusCode = dbHealth.success ? 200 : 503;

  if (isProduction) {
    return res.status(statusCode).json({
      ok: dbHealth.success,
      database: dbHealth.success ? 'connected' : 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }

  return res.status(statusCode).json({
    ok: dbHealth.success,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    database: dbHealth,
    cache: getCacheStats(),
  });
});

// Mounted API routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/admin', adminLimiter, adminRoutes);
app.use('/api/favorites', dbWriteLimiter, favoritesRoutes);
app.use('/api/history', dbWriteLimiter, historyRoutes);
app.use('/api/continue-watching', dbWriteLimiter, continueWatchingRoutes);

// Protect metadata & embed routes behind authenticated approved user access
app.use('/api/tmdb', tmdbLimiter, requireAuth, requireMongoUser, requireApproved, tmdbRoutes);
app.use('/api/anime', tmdbLimiter, requireAuth, requireMongoUser, requireApproved, animeRoutes);

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
  });
});

// Centralized Error Handler (respects .status and .statusCode, hides internals in prod)
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  logger.error('Unhandled request error', {
    status,
    path: req.path,
    error: err.message,
  });
  res.status(status).json({
    error: isProduction && status >= 500 ? 'Something went wrong!' : err.message || 'Request failed',
    ...(process.env.NODE_ENV === 'development' && status >= 500 ? { stack: err.stack } : {}),
  });
});

let server;
let keepAliveTask;
let expiryTask;

async function startServer() {
  validateEnv();
  await connectDB();

  keepAliveTask = initDatabaseKeepAlive();
  expiryTask = startCronJobs();

  server = app.listen(PORT, () => {
    logger.info('CineTv+ backend listening', {
      port: Number(PORT),
      environment: process.env.NODE_ENV || 'development',
    });
  });
}

async function shutdown(signal) {
  logger.info('Graceful shutdown initiated', { signal });
  if (keepAliveTask) keepAliveTask.stop();
  if (expiryTask) expiryTask.stop();

  const forceExit = setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
  if (typeof forceExit.unref === 'function') forceExit.unref();

  if (server) {
    server.close(async () => {
      try {
        await mongoose.connection.close(false);
        logger.info('HTTP server and MongoDB connection closed cleanly');
        process.exit(0);
      } catch (err) {
        logger.error('Error closing MongoDB connection', { error: err.message });
        process.exit(1);
      }
    });
  } else {
    process.exit(0);
  }
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// Start automatically only when executed directly (allows importing app in tests)
const isMainModule =
  typeof process.argv[1] === 'string' &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  startServer().catch((err) => {
    logger.error('Fatal backend startup error', { error: err.message });
    process.exit(1);
  });
}

export { app, startServer };
export default app;
