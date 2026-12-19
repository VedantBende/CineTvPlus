import logger from '../utils/logger.js';

const REQUIRED_VARS = ['MONGODB_URI', 'CLERK_SECRET_KEY', 'TMDB_API_KEY'];

const RECOMMENDED_PROD_VARS = ['FRONTEND_URL'];

const OPTIONAL_EMAIL_VARS = [
  'GMAIL_USER',
  'GMAIL_CLIENT_ID',
  'GMAIL_CLIENT_SECRET',
  'GMAIL_REFRESH_TOKEN',
];

export function validateEnv() {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]?.trim());

  if (process.env.NODE_ENV === 'production') {
    for (const key of RECOMMENDED_PROD_VARS) {
      if (!process.env[key]?.trim()) {
        missing.push(key);
      }
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variable(s): ${missing.join(', ')}`);
  }

  const missingEmail = OPTIONAL_EMAIL_VARS.filter((key) => !process.env[key]?.trim());
  if (missingEmail.length > 0 && missingEmail.length < OPTIONAL_EMAIL_VARS.length) {
    logger.warn('Incomplete Gmail API configuration; email notifications will be disabled', {
      missingKeys: missingEmail,
    });
  }
}
