/**
 * Player Configuration & URL Builders
 *
 * Centralized config for all supported video players.
 * Uses ENV-based URLs with strict validation and per-server sandbox rules.
 */

const STORAGE_KEY = 'cinetv_selected_player';
const STORAGE_VERSION_KEY = 'cinetv_player_schema_version';
const SERVER_PICKER_SEEN_KEY = 'cinetv_server_picker_seen';
const STORAGE_VERSION = '2';

const LEGACY_PLAYER_MAP = {
  beta: 'alpha',
  gamma: 'beta',
  delta: 'gamma',
};

const ALPHA_MOVIE = import.meta.env.VITE_PLAYER_ALPHA_MOVIE;
const ALPHA_TV = import.meta.env.VITE_PLAYER_ALPHA_TV;
const BETA_MOVIE = import.meta.env.VITE_PLAYER_BETA_MOVIE;
const BETA_TV = import.meta.env.VITE_PLAYER_BETA_TV;
const GAMMA_MOVIE = import.meta.env.VITE_PLAYER_GAMMA_MOVIE;
const GAMMA_TV = import.meta.env.VITE_PLAYER_GAMMA_TV;

const isConfiguredUrl = (url) =>
  typeof url === 'string' &&
  url.trim().length > 0 &&
  url.trim() !== 'disabled' &&
  /^https?:\/\//i.test(url.trim());

const isValidPositiveId = (val) => /^\d+$/.test(String(val ?? '').trim());

const getOriginSafe = (url) => {
  if (!isConfiguredUrl(url)) return null;
  try {
    return new URL(url.trim()).origin;
  } catch {
    return null;
  }
};

// Note: sandbox omitted on third-party stream embeds per explicit user choice (provider compatibility)

export const PLAYERS = {
  alpha: {
    id: 'alpha',
    label: 'Server Alpha',
    description: 'Premium Quality',
    origin: getOriginSafe(ALPHA_MOVIE) || getOriginSafe(ALPHA_TV),
    getUrl: (tmdbId, mediaType, season, episode, options = {}) => {
      if (!isValidPositiveId(tmdbId)) return null;
      const base = mediaType === 'tv' ? ALPHA_TV : ALPHA_MOVIE;
      if (!isConfiguredUrl(base)) return null;

      let url;
      if (mediaType === 'tv') {
        if (!isValidPositiveId(season) || !isValidPositiveId(episode)) return null;
        url = `${base.replace(/\/+$/, '')}/${tmdbId}/${season}/${episode}`;
      } else {
        url = `${base.replace(/\/+$/, '')}/${tmdbId}`;
      }

      let queryString = 'server=MbPly-[Multi-Lang]&sub=en&lang=hi';
      if (options.one_server) {
        queryString += '&one_server=true';
      }
      return `${url}?${queryString}`;
    },
  },

  beta: {
    id: 'beta',
    label: 'Server Beta',
    description: 'FHD · Fast',
    origin: getOriginSafe(import.meta.env.VITE_PLAYER_BETA_ORIGIN) || getOriginSafe(BETA_MOVIE),
    getUrl: (tmdbId, mediaType, season, episode, { autoplay = true, resumeTime = 0 } = {}) => {
      if (!isValidPositiveId(tmdbId)) return null;
      const isTv = mediaType === 'tv' && isValidPositiveId(season) && isValidPositiveId(episode);
      const base = isTv ? BETA_TV : BETA_MOVIE;
      if (!isConfiguredUrl(base)) return null;

      const url = isTv
        ? `${base.replace(/\/+$/, '')}/${tmdbId}/${season}/${episode}`
        : `${base.replace(/\/+$/, '')}/${tmdbId}`;

      const params = ['theme=e50914'];
      if (autoplay) params.push('autoPlay=true');
      if (resumeTime && Number(resumeTime) > 10) {
        params.push(`startTime=${Math.floor(Number(resumeTime))}`);
      }
      return `${url}?${params.join('&')}`;
    },
  },

  gamma: {
    id: 'gamma',
    label: 'Server Gamma',
    description: 'Standard · Fast',
    origin: getOriginSafe(import.meta.env.VITE_PLAYER_GAMMA_ORIGIN) || getOriginSafe(GAMMA_MOVIE),
    getUrl: (tmdbId, mediaType, season, episode) => {
      if (!isValidPositiveId(tmdbId)) return null;
      if (mediaType === 'tv') {
        if (!isValidPositiveId(season) || !isValidPositiveId(episode)) return null;
        if (!isConfiguredUrl(GAMMA_TV)) return null;
        return `${GAMMA_TV.replace(/\/+$/, '')}/${tmdbId}/${season}/${episode}`;
      }
      if (!isConfiguredUrl(GAMMA_MOVIE)) return null;
      return `${GAMMA_MOVIE.replace(/\/+$/, '')}/${tmdbId}`;
    },
  },

  otaku1: {
    id: 'otaku1',
    label: 'Otaku Server 1',
    description: 'Stable Anime Source (Sub/Dub)',
    getUrl: () => null,
  },

  otaku2: {
    id: 'otaku2',
    label: 'Otaku Server 2',
    description: 'Premium Anime Source (Sub/Dub)',
    getUrl: () => null,
  },

  otaku3: {
    id: 'otaku3',
    label: 'Otaku Server 3',
    description: 'Fast Anime Source (Sub/Dub)',
    getUrl: () => null,
  },
};

export const PLAYER_LIST = Object.values(PLAYERS);

// One-time Track B migration for stored per-media selections
function migrateSavedPlayers() {
  try {
    if (localStorage.getItem(STORAGE_VERSION_KEY) === STORAGE_VERSION) return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          const migrated = {};
          for (const [k, v] of Object.entries(parsed)) {
            if (LEGACY_PLAYER_MAP[v]) migrated[k] = LEGACY_PLAYER_MAP[v];
            else if (PLAYERS[v]) migrated[k] = v;
          }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
        }
      } catch {
        const mapped = LEGACY_PLAYER_MAP[raw] || (PLAYERS[raw] ? raw : null);
        if (mapped) localStorage.setItem(STORAGE_KEY, JSON.stringify({ __legacy: mapped }));
        else localStorage.removeItem(STORAGE_KEY);
      }
    }
    localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);
  } catch {
    // Ignore storage errors
  }
}

export function getSavedPlayer(tmdbId, mediaType) {
  migrateSavedPlayers();
  if (mediaType === 'anime') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (tmdbId) {
          const key = `anime_${tmdbId}`;
          if (parsed[key] && ['otaku1', 'otaku2', 'otaku3'].includes(parsed[key])) {
            return parsed[key];
          }
        }
      }
    } catch {
      // Ignore parse errors
    }
    return 'otaku1';
  }

  try {
    const hasSeenPicker = localStorage.getItem(SERVER_PICKER_SEEN_KEY) === 'true';
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (tmdbId && mediaType) {
          const key = `${mediaType}_${tmdbId}`;
          if (parsed && parsed[key] && PLAYERS[parsed[key]]) {
            return parsed[key];
          }
        }
        if (parsed && Object.keys(parsed).length > 0) {
          localStorage.setItem(SERVER_PICKER_SEEN_KEY, 'true');
          return 'alpha';
        }
      } catch {
        localStorage.setItem(SERVER_PICKER_SEEN_KEY, 'true');
        return 'alpha';
      }
    }
    if (hasSeenPicker) {
      return 'alpha';
    }
  } catch {
    // Ignore storage errors
  }

  return null;
}

export function savePlayer(playerId, tmdbId, mediaType) {
  try {
    if (!PLAYERS[playerId]) return;
    let data = {};
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        data = JSON.parse(saved) || {};
      } catch {
        data = {};
      }
    }
    if (tmdbId && mediaType) {
      data[`${mediaType}_${tmdbId}`] = playerId;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    localStorage.setItem(SERVER_PICKER_SEEN_KEY, 'true');
    localStorage.setItem(STORAGE_VERSION_KEY, STORAGE_VERSION);
  } catch {
    // Ignore storage errors
  }
}

export function removeSavedPlayer(tmdbId, mediaType) {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return;
    const data = JSON.parse(saved);
    const key = `${mediaType}_${tmdbId}`;
    if (data && data[key]) {
      delete data[key];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    }
  } catch {
    // Ignore storage errors
  }
}

export function getEmbedUrl(playerId, tmdbId, mediaType, season, episode, options = {}) {
  const player = PLAYERS[playerId];
  if (!player) return null;
  return player.getUrl(tmdbId, mediaType, season, episode, options);
}

export function getPlayerOrigin(playerId) {
  return PLAYERS[playerId]?.origin || null;
}
