import { google } from 'googleapis';
import { isValidEmail, hasCRLF } from './validation.js';
import logger from './logger.js';

let cachedGmailClient = null;
let cachedCredKey = '';

function getGmailClient() {
  const { GMAIL_USER, GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN } = process.env;
  if (!GMAIL_USER || !GMAIL_CLIENT_ID || !GMAIL_CLIENT_SECRET || !GMAIL_REFRESH_TOKEN) {
    return null;
  }

  const credKey = `${GMAIL_USER}:${GMAIL_CLIENT_ID}:${GMAIL_REFRESH_TOKEN}`;
  if (cachedGmailClient && cachedCredKey === credKey) {
    return cachedGmailClient;
  }

  const oauth2Client = new google.auth.OAuth2(
    GMAIL_CLIENT_ID,
    GMAIL_CLIENT_SECRET,
    'https://developers.google.com/oauthplayground'
  );
  oauth2Client.setCredentials({ refresh_token: GMAIL_REFRESH_TOKEN });
  cachedGmailClient = google.gmail({
    version: 'v1',
    auth: oauth2Client,
    timeout: 10000,
  });
  cachedCredKey = credKey;
  return cachedGmailClient;
}

/**
 * Send an email using the Gmail REST API (HTTPS/443).
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML body
 * @returns {Promise<{success: boolean, data?: object, error?: string}>}
 */
export async function sendEmail(to, subject, html) {
  try {
    const { GMAIL_USER } = process.env;
    const gmail = getGmailClient();

    if (!gmail) {
      logger.warn('Gmail API credentials incomplete; email not sent');
      return { success: false, error: 'Gmail API not configured' };
    }

    if (!isValidEmail(to)) {
      logger.warn('Blocked email send due to invalid recipient format');
      return { success: false, error: 'Invalid recipient email' };
    }

    if (hasCRLF(subject) || hasCRLF(GMAIL_USER)) {
      logger.warn('Blocked email send due to invalid header characters');
      return { success: false, error: 'Invalid email header characters' };
    }

    const utf8Subject = `=?utf-8?B?${Buffer.from(String(subject)).toString('base64')}?=`;
    const messageParts = [
      `From: "CineTv+" <${GMAIL_USER.trim()}>`,
      `To: ${to.trim()}`,
      `Content-Type: text/html; charset=utf-8`,
      `MIME-Version: 1.0`,
      `Subject: ${utf8Subject}`,
      '',
      String(html ?? ''),
    ];
    const message = messageParts.join('\r\n');

    const encodedMessage = Buffer.from(message)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');

    const res = await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw: encodedMessage },
    });

    logger.info('Notification email dispatched', { messageId: res.data?.id });
    return { success: true, data: res.data };
  } catch (err) {
    logger.error('Gmail API send failed', {
      error: err.message,
      expiredToken: Boolean(err.message?.includes('invalid_grant')),
    });
    return { success: false, error: 'Email delivery failed' };
  }
}
