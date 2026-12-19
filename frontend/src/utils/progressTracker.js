import { apiClient, getAuthHeaders } from './api';

export const updateProgress = async (getToken, progressData) => {
  const headers = await getAuthHeaders(getToken);
  const response = await apiClient.post('/history/update', progressData, { headers });
  return response.data;
};

export const getProgress = async (getToken, mediaId, season = null, episode = null) => {
  try {
    const headers = await getAuthHeaders(getToken);
    const params = new URLSearchParams();
    if (season) params.append('season', season);
    if (episode) params.append('episode', episode);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const response = await apiClient.get(`/history/${encodeURIComponent(mediaId)}${qs}`, { headers });
    return response.data.progress;
  } catch (error) {
    console.error('Error fetching progress:', error);
    return null;
  }
};
