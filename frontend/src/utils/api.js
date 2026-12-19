import axios from 'axios';

// Base API URL with local Vite proxy fallback
export const API_URL = import.meta.env.VITE_API_URL || '/api';

// Global token getter registered by Clerk <UserSync /> so utility modules
// (tmdbApi, fetch wrappers) can authenticate /api/tmdb & /api/anime seamlessly
let authTokenGetter = null;

export const setAuthTokenProvider = (getter) => {
  authTokenGetter = typeof getter === 'function' ? getter : null;
};

export const getStoredToken = async (overrideGetToken = null) => {
  const getter = overrideGetToken || authTokenGetter;
  if (!getter) return null;
  let token = await getter();
  if (!token) {
    token = await getter({ skipCache: true });
  }
  return token || null;
};

// Shared axios instance with sensible timeout defaults
export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Helper to build auth headers (throws if token unavailable)
export const getAuthHeaders = async (getToken = null) => {
  const token = await getStoredToken(getToken);
  if (!token) {
    throw new Error('Authentication token unavailable');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
};

// Authenticated fetch helper for JSON endpoints (attaches Clerk Bearer token when registered)
export const authFetch = async (url, options = {}, overrideGetToken = null) => {
  const token = await getStoredToken(overrideGetToken);
  const headers = {
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  return fetch(url, { ...options, headers });
};

// Watchlist API (unified helper using exact backend route contracts)
export const watchlistApi = {
  add: async (getToken, mediaData, isAnime = false) => {
    const headers = await getAuthHeaders(getToken);
    const response = await fetch(`${API_URL}/favorites/add`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ ...mediaData, isAnime }),
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to add to watchlist');
    }
    return response.json();
  },

  remove: async (getToken, mediaId, isAnime = false) => {
    const headers = await getAuthHeaders(getToken);
    const response = await fetch(
      `${API_URL}/favorites/remove/${encodeURIComponent(mediaId)}?anime=${isAnime}`,
      { method: 'DELETE', headers }
    );
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to remove from watchlist');
    }
    return response.json();
  },

  getAll: async (getToken, isAnime = false) => {
    const headers = await getAuthHeaders(getToken);
    const response = await fetch(`${API_URL}/favorites?anime=${isAnime}`, {
      method: 'GET',
      headers,
    });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error || 'Failed to fetch watchlist');
    }
    return response.json();
  },

  check: async (getToken, mediaId, isAnime = false) => {
    const headers = await getAuthHeaders(getToken);
    const response = await fetch(
      `${API_URL}/favorites/check/${encodeURIComponent(mediaId)}?anime=${isAnime}`,
      { method: 'GET', headers }
    );
    if (!response.ok) {
      return { isFavorite: false };
    }
    return response.json();
  },
};

// Delete User from Clerk + MongoDB (with backend cascade cleanup)
export const deleteUserDB = async (getToken) => {
  const headers = await getAuthHeaders(getToken);
  const response = await fetch(`${API_URL}/auth/delete`, {
    method: 'DELETE',
    headers,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || 'Failed to delete account');
  }
  return response.json();
};
