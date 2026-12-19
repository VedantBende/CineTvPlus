import { API_URL, authFetch } from './api';

const TMDB_BASE_URL = `${API_URL}/tmdb`;

// Image base URLs (default backdrop w1280 avoids multi-MB raw /original files)
const POSTER_BASE_URL = import.meta.env.VITE_TMDB_IMAGE_BASE_URL || 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE_URL = import.meta.env.VITE_TMDB_BACKDROP_BASE_URL || 'https://image.tmdb.org/t/p/w1280';

const getAnimeQuery = () => {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('isAnimeMode') === 'true' ? '&anime=true' : '';
  }
  return '';
};

const fmtRating = (value) =>
  typeof value === 'number' && !Number.isNaN(value) ? value.toFixed(1) : 'N/A';

const fmtYear = (dateStr) =>
  typeof dateStr === 'string' && /^\d{4}/.test(dateStr) ? Number(dateStr.slice(0, 4)) : null;

const mapMovie = (movie) => ({
  tmdbId: String(movie.id),
  title: movie.title || 'Untitled',
  url: movie.poster_path ? `${POSTER_BASE_URL}${movie.poster_path}` : null,
  backdrop: movie.backdrop_path ? `${BACKDROP_BASE_URL}${movie.backdrop_path}` : null,
  backdropPath: movie.backdrop_path || null,
  rating: fmtRating(movie.vote_average),
  year: fmtYear(movie.release_date),
  overview: movie.overview || '',
  mediaId: String(movie.id),
});

const mapShow = (show) => ({
  tmdbId: String(show.id),
  title: show.name || 'Untitled',
  url: show.poster_path ? `${POSTER_BASE_URL}${show.poster_path}` : null,
  backdrop: show.backdrop_path ? `${BACKDROP_BASE_URL}${show.backdrop_path}` : null,
  backdropPath: show.backdrop_path || null,
  rating: fmtRating(show.vote_average),
  year: fmtYear(show.first_air_date),
  overview: show.overview || '',
  mediaId: String(show.id),
});

export const fetchTrendingMovies = async (timeWindow = 'week', page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/trending/movie/${timeWindow}?page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch trending movies');
    const data = await response.json();
    return (data.results || []).map(mapMovie);
  } catch (error) {
    console.error('Error fetching trending movies:', error);
    return [];
  }
};

export const fetchTrendingTVShows = async (timeWindow = 'week', page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/trending/tv/${timeWindow}?page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch trending TV shows');
    const data = await response.json();
    return (data.results || []).map(mapShow);
  } catch (error) {
    console.error('Error fetching trending TV shows:', error);
    return [];
  }
};

export const fetchTrendingAll = async (timeWindow = 'week', page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/trending/all/${timeWindow}?page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch trending all');
    const data = await response.json();
    return (data.results || [])
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item) => ({
        ...(item.media_type === 'movie' ? mapMovie(item) : mapShow(item)),
        media_type: item.media_type,
      }));
  } catch (error) {
    console.error('Error fetching trending all:', error);
    return [];
  }
};

export const fetchPopularMovies = async (page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/movie/popular?language=en-US&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch popular movies');
    const data = await response.json();
    return (data.results || []).map(mapMovie);
  } catch (error) {
    console.error('Error fetching popular movies:', error);
    return [];
  }
};

export const fetchPopularTVShows = async (page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/tv/popular?language=en-US&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch popular TV shows');
    const data = await response.json();
    return (data.results || []).map(mapShow);
  } catch (error) {
    console.error('Error fetching popular TV shows:', error);
    return [];
  }
};

export const fetchNowPlayingMovies = async (page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/movie/now_playing?language=en-US&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch now playing movies');
    const data = await response.json();

    const todayStr = new Date().toISOString().slice(0, 10);
    return (data.results || [])
      .filter((movie) => movie.release_date && movie.release_date <= todayStr)
      .map(mapMovie);
  } catch (error) {
    console.error('Error fetching now playing movies:', error);
    return [];
  }
};

export const fetchTopRatedMovies = async (page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/movie/top_rated?language=en-US&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch top rated movies');
    const data = await response.json();
    return (data.results || []).map(mapMovie);
  } catch (error) {
    console.error('Error fetching top rated movies:', error);
    return [];
  }
};

export const fetchByProvider = async (mediaType, providerId, page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/discover/${encodeURIComponent(mediaType)}?providerId=${encodeURIComponent(providerId)}&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error(`Failed to fetch ${mediaType} by provider`);
    const data = await response.json();
    return (data.results || []).map((item) => ({
      tmdbId: String(item.id),
      title: item.title || item.name || 'Untitled',
      url: item.poster_path ? `${POSTER_BASE_URL}${item.poster_path}` : null,
      backdrop: item.backdrop_path ? `${BACKDROP_BASE_URL}${item.backdrop_path}` : null,
      backdropPath: item.backdrop_path || null,
      rating: fmtRating(item.vote_average),
      year: fmtYear(item.release_date || item.first_air_date),
      overview: item.overview || '',
      mediaId: String(item.id),
    }));
  } catch (error) {
    console.error(`Error fetching ${mediaType} by provider:`, error);
    return [];
  }
};

export const fetchTopRatedTVShows = async (page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/tv/top_rated?language=en-US&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch top rated TV shows');
    const data = await response.json();
    return (data.results || []).map(mapShow);
  } catch (error) {
    console.error('Error fetching top rated TV shows:', error);
    return [];
  }
};

export const fetchUpcomingMovies = async (page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/movie/upcoming?language=en-US&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to fetch upcoming movies');
    const data = await response.json();

    const todayStr = new Date().toISOString().slice(0, 10);
    return (data.results || [])
      .filter((movie) => movie.release_date && movie.release_date > todayStr)
      .map(mapMovie);
  } catch (error) {
    console.error('Error fetching upcoming movies:', error);
    return [];
  }
};

export const fetchMovieDetails = async (movieId) => {
  if (!/^\d+$/.test(String(movieId || ''))) return null;
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/movie/${movieId}?language=en-US&append_to_response=credits,videos`
    );
    if (!response.ok) throw new Error('Failed to fetch movie details');
    const movie = await response.json();
    const directorData = movie.credits?.crew?.find((person) => person.job === 'Director');

    return {
      ...mapMovie(movie),
      runtime: movie.runtime || null,
      genres: movie.genres || [],
      cast:
        movie.credits?.cast?.slice(0, 12).map((actor) => ({
          name: actor.name,
          profile_path: actor.profile_path,
        })) || [],
      director: directorData
        ? { name: directorData.name, profile_path: directorData.profile_path }
        : null,
      trailer: movie.videos?.results?.find((video) => video.type === 'Trailer')?.key || null,
    };
  } catch (error) {
    console.error('Error fetching movie details:', error);
    return null;
  }
};

export const fetchTVShowDetails = async (showId) => {
  if (!/^\d+$/.test(String(showId || ''))) return null;
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/tv/${showId}?language=en-US&append_to_response=credits,videos`
    );
    if (!response.ok) throw new Error('Failed to fetch TV show details');
    const show = await response.json();
    const creatorData = show.created_by?.[0];

    return {
      ...mapShow(show),
      seasons: show.number_of_seasons || 0,
      episodes: show.number_of_episodes || 0,
      seasonsData: show.seasons || [],
      genres: show.genres || [],
      cast:
        show.credits?.cast?.slice(0, 12).map((actor) => ({
          name: actor.name,
          profile_path: actor.profile_path,
        })) || [],
      creator: creatorData
        ? { name: creatorData.name, profile_path: creatorData.profile_path }
        : null,
      trailer: show.videos?.results?.find((video) => video.type === 'Trailer')?.key || null,
    };
  } catch (error) {
    console.error('Error fetching TV show details:', error);
    return null;
  }
};

export const searchMulti = async (query, page = 1) => {
  try {
    const response = await authFetch(
      `${TMDB_BASE_URL}/search/multi?language=en-US&query=${encodeURIComponent(query)}&page=${page}${getAnimeQuery()}`
    );
    if (!response.ok) throw new Error('Failed to search');
    const data = await response.json();

    const formattedResults = (data.results || [])
      .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
      .map((item) => ({
        ...(item.media_type === 'movie' ? mapMovie(item) : mapShow(item)),
        type: item.media_type,
      }));

    return {
      results: formattedResults,
      page: data.page || 1,
      totalPages: data.total_pages || 1,
    };
  } catch (error) {
    console.error('Error searching:', error);
    throw error;
  }
};
