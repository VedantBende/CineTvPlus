import cron from 'node-cron';
import mongoose from 'mongoose';
import logger from './logger.js';

/**
 * Performs a lightweight ping to MongoDB to verify the connection is active.
 * @returns {Promise<{success: boolean, message: string}>}
 */
export async function checkDatabaseHealth() {
  try {
    if (mongoose.connection.readyState !== 1) {
      return { success: false, message: 'Database disconnected' };
    }

    await mongoose.connection.db.admin().command({ ping: 1 });
    return { success: true, message: 'Database connected' };
  } catch (error) {
    logger.error('MongoDB health check failed', { error: error.message });
    return {
      success: false,
      message: process.env.NODE_ENV === 'production' ? 'Database health check failed' : error.message,
    };
  }
}

export function initDatabaseKeepAlive() {
  logger.info('Scheduling MongoDB keep-alive check (every 24h)');
  return cron.schedule('0 0 * * *', async () => {
    const health = await checkDatabaseHealth();
    if (health.success) {
      logger.info('MongoDB keep-alive ping succeeded');
    }
  });
}
