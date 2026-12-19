import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateExpiryDate, isValidDuration, VALID_DURATIONS } from '../utils/dateUtils.js';
import {
  isValidEmail,
  hasCRLF,
  escapeHtml,
  parseBoolFlag,
  parsePositiveInt,
  parseNonNegativeNumber,
  isValidMediaId,
  isValidNumericId,
  isSafeHttpUrl,
} from '../utils/validation.js';
import { getStatusEmailContent } from '../utils/emailTemplates.js';
import { buildAnimeEmbedUrl } from '../routes/anime.routes.js';
import { filterAnimeResults, injectMediaType } from '../services/tmdbService.js';
import { computeWatchProgress } from '../models/WatchHistory.js';

test('dateUtils validates allowlisted durations and rejects invalid strings', () => {
  for (const d of VALID_DURATIONS) {
    assert.equal(isValidDuration(d), true);
  }
  assert.equal(isValidDuration('999x'), false);
  assert.equal(isValidDuration(''), false);
  assert.equal(isValidDuration(null), false);
  assert.equal(calculateExpiryDate('permanent'), null);
  assert.equal(calculateExpiryDate('invalid'), null);

  const iso = calculateExpiryDate('24h');
  assert.ok(iso);
  assert.ok(new Date(iso).getTime() > Date.now() + 23 * 3600 * 1000);
});

test('validation rejects NoSQL objects, CRLF, and malformed IDs/emails', () => {
  assert.equal(isValidEmail('user@example.com'), true);
  assert.equal(isValidEmail('user@example.com\r\nBcc: evil@x.com'), false);
  assert.equal(isValidEmail('not-an-email'), false);
  assert.equal(hasCRLF('normal subject'), false);
  assert.equal(hasCRLF('evil\nheader'), true);
  assert.equal(isValidMediaId('550'), true);
  assert.equal(isValidMediaId({ $ne: '' }), false);
  assert.equal(isValidMediaId('../etc/passwd'), false);
  assert.equal(isValidNumericId('12345'), true);
  assert.equal(isValidNumericId('123abc'), false);
  assert.equal(parseBoolFlag('true'), true);
  assert.equal(parseBoolFlag('false'), false);
  assert.equal(parseBoolFlag(false), false);
  assert.equal(parseBoolFlag('invalid'), null);
  assert.equal(parsePositiveInt('3'), 3);
  assert.equal(parsePositiveInt('0'), null);
  assert.equal(parseNonNegativeNumber(0), 0);
  assert.equal(parseNonNegativeNumber(-5), null);
  assert.equal(isSafeHttpUrl('https://example.com'), true);
  assert.equal(isSafeHttpUrl('disabled'), false);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
});

test('emailTemplates HTML-escapes user names & durations and reads FRONTEND_URL dynamically', () => {
  const prevUrl = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = 'http://localhost:3000';
  try {
    const mail = getStatusEmailContent('approved', '<img src=x onerror=alert(1)>', {
      isPermanent: false,
      expiresAt: '2030-01-01T00:00:00.000Z',
      accessDuration: '<b>bad</b>',
    });
    assert.ok(mail.html.includes('&lt;img src=x onerror=alert(1)&gt;'));
    assert.ok(!mail.html.includes('<img src=x'));
    assert.ok(mail.html.includes('&lt;b&gt;bad&lt;/b&gt;'));
    assert.ok(mail.html.includes('href="http://localhost:3000/"'));
    assert.equal(escapeHtml(`"a'&<b`), '&quot;a&#39;&amp;&lt;b');
  } finally {
    if (prevUrl === undefined) delete process.env.FRONTEND_URL;
    else process.env.FRONTEND_URL = prevUrl;
  }
});

test('buildAnimeEmbedUrl validates parameters and blocks disabled/missing origins', () => {
  const badId = buildAnimeEmbedUrl({ otakuId: '../evil', type: 'anime' });
  assert.equal(badId.status, 400);

  const badLang = buildAnimeEmbedUrl({ otakuId: '123', type: 'anime', lang: 'xx' });
  assert.equal(badLang.status, 400);

  const badEp = buildAnimeEmbedUrl({ otakuId: '123', type: 'anime', episode: '-1' });
  assert.equal(badEp.status, 400);

  const prev = process.env.OTAKU_1_URL;
  process.env.OTAKU_1_URL = 'disabled';
  try {
    const disabled = buildAnimeEmbedUrl({ otakuId: '123', type: 'anime', server: 'otaku1' });
    assert.equal(disabled.status, 503);

    process.env.OTAKU_1_URL = 'https://anime.example.test';
    const ok = buildAnimeEmbedUrl({
      otakuId: '123',
      type: 'anime',
      episode: '4',
      lang: 'dub',
      server: 'otaku1',
    });
    assert.equal(ok.status, 200);
    assert.equal(ok.url, 'https://anime.example.test/stream/ani/123/4/dub');
    assert.equal(ok.origin, 'https://anime.example.test');
  } finally {
    if (prev === undefined) delete process.env.OTAKU_1_URL;
    else process.env.OTAKU_1_URL = prev;
  }
});

test('tmdbService pure helpers never mutate shared cached objects', () => {
  const cached = {
    page: 1,
    results: [
      { id: 1, original_language: 'en', genre_ids: [28] },
      { id: 2, original_language: 'ja', genre_ids: [16, 28] },
    ],
  };
  const filtered = filterAnimeResults(cached);
  assert.equal(filtered.results.length, 1);
  assert.equal(filtered.results[0].id, 2);
  // Original cached array must stay intact!
  assert.equal(cached.results.length, 2);

  const typed = injectMediaType(cached, 'tv');
  assert.equal(typed.results[0].media_type, 'tv');
  assert.equal(cached.results[0].media_type, undefined);
});

test('computeWatchProgress clamps currentTime > duration cleanly to [0, 100]', () => {
  assert.deepEqual(computeWatchProgress(150, 100), { progress: 100, completed: true });
  assert.deepEqual(computeWatchProgress(-10, 100), { progress: 0, completed: false });
  assert.deepEqual(computeWatchProgress(50, 100), { progress: 50, completed: false });
  assert.deepEqual(computeWatchProgress(90, 100), { progress: 90, completed: true });
  assert.deepEqual(computeWatchProgress(25, 0), { progress: 0, completed: false });
});
