import cron from 'node-cron';
import User from '../models/User.js';
import { sendEmail } from './email.js';
import { getStatusEmailContent } from './emailTemplates.js';
import { isValidEmail } from './validation.js';
import logger from './logger.js';

let isExpiryJobRunning = false;

export const startCronJobs = () => {
  const task = cron.schedule('* * * * *', async () => {
    if (isExpiryJobRunning) {
      logger.warn('Skipping overlapping access revocation cron run');
      return;
    }

    isExpiryJobRunning = true;
    try {
      const now = new Date();
      const expiredUsers = await User.find({
        status: 'approved',
        isPermanent: false,
        expiresAt: { $ne: null, $lte: now },
      })
        .select('_id name email accessDuration expiresAt isPermanent')
        .limit(200);

      if (expiredUsers.length > 0) {
        const userIds = expiredUsers.map((u) => u._id);

        const result = await User.updateMany(
          {
            _id: { $in: userIds },
            status: 'approved',
            isPermanent: false,
            expiresAt: { $ne: null, $lte: now },
          },
          {
            $set: {
              status: 'revoked',
              revokedReason: 'auto-expired',
              lastRevokedAt: now,
              accessDuration: null,
              expiresAt: null,
              isPermanent: false,
            },
          }
        );

        logger.info('Expired access revocation check completed', {
          revokedCount: result.modifiedCount,
        });

        for (const user of expiredUsers) {
          const userForEmail = { ...user.toObject(), revokedReason: 'auto-expired' };
          const emailContent = getStatusEmailContent('revoked', user.name, userForEmail);
          if (emailContent && isValidEmail(user.email)) {
            sendEmail(user.email, emailContent.subject, emailContent.html).catch((err) => {
              logger.error('Failed to dispatch auto-expiry email', {
                userId: String(user._id),
                error: err.message,
              });
            });
          }
        }
      }
    } catch (error) {
      logger.error('Error during access revocation cron', { error: error.message });
    } finally {
      isExpiryJobRunning = false;
    }
  });

  return task;
};
