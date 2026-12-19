import axios from 'axios';

const OTAKU_LIST_URL = import.meta.env.VITE_OTAKU_LIST_URL;

const CACHE_TTL_MS = 5 * 60 * 1000;
const REQUEST_SPACING_MS = 120;
const responseCache = new Map();
const inFlightRequests = new Map();
let requestQueue = Promise.resolve();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function enqueueOtakuRequest(fn) {
  const run = requestQueue.then(async () => {
    await sleep(REQUEST_SPACING_MS);
    return fn();
  });
  requestQueue = run.catch(() => {});
  return run;
}

async function queryOtaku(query, variables = {}) {
  if (!OTAKU_LIST_URL || OTAKU_LIST_URL === 'your_link') {
    throw new Error('AniTv+ API endpoint is not configured.');
  }

  const cacheKey = JSON.stringify({ query, variables });
  const cached = responseCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  if (inFlightRequests.has(cacheKey)) {
    return inFlightRequests.get(cacheKey);
  }

  const requestPromise = (async () => {
    const maxRetries = 2;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await enqueueOtakuRequest(() =>
          axios.post(
            OTAKU_LIST_URL,
            { query, variables },
            {
              timeout: 12000,
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
            }
          )
        );
        const result = response.data?.data;
        if (!result) {
          throw new Error('Empty response from AniTv+ service');
        }
        responseCache.set(cacheKey, { data: result, timestamp: Date.now() });
        return result;
      } catch (error) {
        const status = error.response?.status;
        if (status === 429 && attempt < maxRetries) {
          const retryHeader = parseInt(error.response?.headers?.['retry-after'], 10);
          const waitMs =
            Number.isFinite(retryHeader) && retryHeader > 0 && retryHeader <= 5
              ? retryHeader * 1000
              : 1500 * (attempt + 1);
          await sleep(waitMs);
          continue;
        }

        console.error('Otaku GraphQL Error:', error.message);
        if (status === 429) {
          throw new Error('AniTv+ is temporarily busy due to high request traffic. Please wait a few seconds and try again.');
        }
        throw new Error('AniTv+ is currently under maintenance, please try again later');
      }
    }
    throw new Error('AniTv+ request failed');
  })().finally(() => {
    inFlightRequests.delete(cacheKey);
  });

  inFlightRequests.set(cacheKey, requestPromise);
  return requestPromise;
}

function mapToFrontendFormat(media) {
  const title =
    media?.title?.english || media?.title?.romaji || media?.title?.native || 'Untitled Anime';
  const cover = media?.coverImage?.extraLarge || media?.coverImage?.large || null;
  const backdrop = media?.bannerImage || cover;
  return {
    tmdbId: String(media?.id ?? ''),
    title,
    url: cover,
    backdrop,
    hasBannerImage: Boolean(media?.bannerImage),
    rating: media?.averageScore ? (media.averageScore / 10).toFixed(1) : 'N/A',
    year: media?.startDate?.year || null,
    overview: media?.description ? media.description.replace(/<[^>]*>?/gm, '') : '',
    mediaId: String(media?.id ?? ''),
    media_type: 'anime',
    format: media?.format || null,
  };
}

export const fetchTrendingAnime = async (page = 1, formats = null) => {
  const formatFilter = formats ? `, format_in: [${formats}]` : '';
  const query = `
    query ($page: Int) {
      Page (page: $page, perPage: 20) {
        media (type: ANIME, sort: TRENDING_DESC${formatFilter}) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { page });
  return (data.Page?.media || []).map(mapToFrontendFormat);
};

export const fetchPopularAnime = async (page = 1, formats = null) => {
  const formatFilter = formats ? `, format_in: [${formats}]` : '';
  const query = `
    query ($page: Int) {
      Page (page: $page, perPage: 20) {
        media (type: ANIME, sort: POPULARITY_DESC${formatFilter}) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { page });
  return (data.Page?.media || []).map(mapToFrontendFormat);
};

export const fetchTopRatedAnime = async (page = 1, formats = null) => {
  const formatFilter = formats ? `, format_in: [${formats}]` : '';
  const query = `
    query ($page: Int) {
      Page (page: $page, perPage: 20) {
        media (type: ANIME, sort: SCORE_DESC, popularity_greater: 10000${formatFilter}) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { page });
  return (data.Page?.media || []).map(mapToFrontendFormat);
};

export const fetchNowPlayingAnime = async (page = 1, formats = null) => {
  const formatFilter = formats ? `, format_in: [${formats}]` : '';
  const query = `
    query ($page: Int) {
      Page (page: $page, perPage: 20) {
        media (type: ANIME, status: RELEASING, sort: POPULARITY_DESC${formatFilter}) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { page });
  return (data.Page?.media || []).map(mapToFrontendFormat);
};

export const fetchUpcomingAnime = async (page = 1, formats = null) => {
  const formatFilter = formats ? `, format_in: [${formats}]` : '';
  const query = `
    query ($page: Int) {
      Page (page: $page, perPage: 20) {
        media (type: ANIME, status: NOT_YET_RELEASED, sort: POPULARITY_DESC${formatFilter}) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { page });
  return (data.Page?.media || []).map(mapToFrontendFormat);
};

export const searchAnime = async (searchQuery, page = 1) => {
  const query = `
    query ($search: String, $page: Int) {
      Page (page: $page, perPage: 20) {
        pageInfo {
          total
          currentPage
          lastPage
          hasNextPage
          perPage
        }
        media (search: $search, type: ANIME) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { search: searchQuery, page });
  return {
    results: (data.Page?.media || []).map(mapToFrontendFormat),
    page: data.Page?.pageInfo?.currentPage || 1,
    totalPages: data.Page?.pageInfo?.lastPage || 1,
  };
};

function extractSeasonNumber(title) {
  if (!title) return 1;
  const match = title.match(/Season (\d+)|(\d+)(?:st|nd|rd|th) Season/i);
  return match ? parseInt(match[1] || match[2], 10) : 1;
}

export const fetchAnimeDetails = async (id) => {
  const numericId = parseInt(id, 10);
  if (!Number.isInteger(numericId) || numericId <= 0) return null;

  const query = `
    query ($id: Int) {
      Media (id: $id) {
        id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description
        startDate { year month day } status genres episodes duration format
        nextAiringEpisode { episode }
        trailer { id site }
        characters(sort: ROLE, perPage: 15) {
          edges {
            role
            node {
              name { full }
              image { large }
            }
          }
        }
        staff(sort: RELEVANCE, perPage: 5) {
          edges {
            role
            node {
              name { full }
              image { large }
            }
          }
        }
        relations {
          edges {
            relationType
            node {
              id title { romaji english native } coverImage { extraLarge large } averageScore startDate { year } format type
            }
          }
        }
        recommendations(perPage: 12, sort: RATING_DESC) {
          nodes {
            rating
            mediaRecommendation {
              id title { english romaji native } coverImage { extraLarge large } bannerImage averageScore startDate { year } genres format type
            }
          }
        }
      }
    }
  `;

  const data = await queryOtaku(query, { id: numericId });
  const media = data.Media;
  if (!media) return null;

  const related =
    media.relations?.edges
      ?.filter(
        (edge) =>
          edge?.node &&
          edge.relationType !== 'CHARACTER' &&
          edge.relationType !== 'ADAPTATION' &&
          edge.node.type === 'ANIME'
      )
      ?.map((edge) => ({
        ...mapToFrontendFormat(edge.node),
        relationType: edge.relationType.replace(/_/g, ' '),
      })) || [];

  const cast =
    media.characters?.edges
      ?.filter((edge) => edge?.node)
      ?.map((edge) => {
        const img = edge.node.image?.large;
        const isDefault = img && (img.includes('default.jpg') || img.includes('default.png'));
        return {
          name: edge.node.name?.full || 'Unknown',
          profile_path: isDefault ? null : img,
        };
      }) || [];

  const directorEdge = media.staff?.edges?.find(
    (edge) => edge?.role && edge.role.toLowerCase().includes('director')
  );
  let director = null;
  if (directorEdge?.node) {
    const img = directorEdge.node.image?.large;
    const isDefault = img && (img.includes('default.jpg') || img.includes('default.png'));
    director = {
      name: directorEdge.node.name?.full || 'Unknown',
      profile_path: isDefault ? null : img,
    };
  }

  const recommendations =
    media.recommendations?.nodes
      ?.filter((n) => n?.mediaRecommendation && n.mediaRecommendation.type === 'ANIME')
      ?.map((n) => mapToFrontendFormat(n.mediaRecommendation)) || [];

  const mapped = mapToFrontendFormat(media);
  const extractedSeason = extractSeasonNumber(mapped.title);
  const epCount =
    media.episodes || (media.nextAiringEpisode ? Math.max(0, media.nextAiringEpisode.episode - 1) : null);

  return {
    ...mapped,
    runtime: media.duration || null,
    currentSeason: extractedSeason,
    seasons: extractedSeason,
    episodes: epCount,
    seasonsData: [
      {
        season_number: extractedSeason,
        episode_count: epCount || 1,
        name: `Season ${extractedSeason}`,
      },
    ],
    genres: Array.isArray(media.genres) ? media.genres.map((g) => ({ name: g })) : [],
    cast,
    related,
    recommendations,
    director,
    creator: director,
    trailer: media.trailer?.site === 'youtube' ? media.trailer.id : null,
    status: media.status || null,
  };
};

export const fetchAnimeByProvider = async (providerName, mediaType = 'tv', page = 1) => {
  const formats = mediaType === 'movie' ? '[MOVIE]' : '[TV, TV_SHORT, ONA, OVA]';
  const query = `
    query ($provider: String, $page: Int) {
      Page (page: $page, perPage: 20) {
        media (licensedBy: $provider, type: ANIME, format_in: ${formats}, sort: POPULARITY_DESC) {
          id title { romaji english native } coverImage { extraLarge large } bannerImage averageScore description startDate { year month day } format
        }
      }
    }
  `;
  const data = await queryOtaku(query, { provider: providerName, page });
  return (data.Page?.media || []).map((m) => ({ ...mapToFrontendFormat(m), media_type: mediaType }));
};
