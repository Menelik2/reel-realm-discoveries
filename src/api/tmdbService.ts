import type { ContentType, Movie } from '@/types/tmdb';
import { clampPage, normalizeTotalPages } from '@/utils/pagination';

const TMDB_ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxMTc3ZGU0OGNkNDQ5NDNlNjAyNDAzMzdiYWM4MDg3NyIsIm5iZiI6MTY3MjEyMTIxOS40NzksInN1YiI6IjYzYWE4YjgzN2VmMzgxMDA4MjM4ODkyYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.sf2ZTREEsHrFWMtvGfms47vqB-WSRtaTXsnD1wHypZc';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

/** TV-only genre ids that must not be sent to /discover/movie */
const TV_ONLY_GENRES = new Set(['10759', '10762', '10763', '10764', '10765', '10766', '10767', '10768']);
/** Movie-only genre ids that must not be sent to /discover/tv */
const MOVIE_ONLY_GENRES = new Set(['28', '12', '14', '36', '27', '10402', '10749', '878', '10770', '53', '10752']);

/** Closest cross-media substitute when a genre is media-specific */
const GENRE_FALLBACK: Record<string, string> = {
  // Kids (TV) → Family (works on both)
  '10762': '10751',
  // Action & Adventure (TV) → Action
  '10759': '28',
  // Sci-Fi & Fantasy (TV) → Science Fiction
  '10765': '878',
  // War & Politics (TV) → War
  '10768': '10752',
  // Action (movie) → Action & Adventure (TV)
  '28': '10759',
  // Adventure (movie) → Action & Adventure (TV)
  '12': '10759',
  // Fantasy / Sci-Fi (movie) → Sci-Fi & Fantasy (TV)
  '14': '10765',
  '878': '10765',
  // War (movie) → War & Politics (TV)
  '10752': '10768',
};

const resolveGenreForMedia = (genreId: string, media: 'movie' | 'tv'): string | null => {
  if (!genreId || genreId === 'all') return null;
  if (media === 'movie' && TV_ONLY_GENRES.has(genreId)) {
    return GENRE_FALLBACK[genreId] || '10751'; // Family as safe default for Kids-like
  }
  if (media === 'tv' && MOVIE_ONLY_GENRES.has(genreId)) {
    return GENRE_FALLBACK[genreId] || null;
  }
  return genreId;
};

const processTMDbResults = (results: any[], knownType?: 'movie' | 'tv'): Movie[] => {
  return (results || [])
    .filter(item => (item.media_type === 'movie' || item.media_type === 'tv' || !!knownType) && item.poster_path)
    .map((item: any): Movie => {
      const media_type = item.media_type || knownType;

      if (media_type === 'tv') {
        return {
          ...item,
          title: item.name || item.original_name,
          release_date: item.first_air_date,
          media_type: 'tv',
        };
      }

      return {
        ...item,
        title: item.title || item.original_title,
        release_date: item.release_date,
        media_type: 'movie',
      };
    });
};

const fetchFromTMDB = async (url: string) => {
  const response = await fetch(url, {
    headers: {
      'Authorization': `Bearer ${TMDB_ACCESS_TOKEN}`,
      'Content-Type': 'application/json;charset=utf-8',
    },
  });
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
};

interface FetchMoviesParams {
  currentCategory: string;
  contentType: ContentType;
  selectedGenre: string;
  selectedYear: string;
  currentPage: number;
}

const ASIAN_ORIGIN_COUNTRIES = 'KR|JP|CN|TW|TH|HK';
const ANIMATION_GENRE_ID = '16';

const appendCategoryDateFilters = (
  params: URLSearchParams,
  media: 'movie' | 'tv',
  currentCategory: string,
) => {
  const now = new Date();
  const iso = (d: Date) => d.toISOString().split('T')[0];
  const dateField = media === 'movie' ? 'primary_release_date' : 'first_air_date';

  if (currentCategory === 'upcoming') {
    params.append(`${dateField}.gte`, iso(now));
    params.append('sort_by', 'popularity.desc');
    return;
  }
  if (currentCategory === 'now_playing' || currentCategory === 'latest_releases') {
    const months = currentCategory === 'latest_releases' ? 1 : 2;
    const from = new Date(now.getFullYear(), now.getMonth() - months, now.getDate());
    params.append(`${dateField}.gte`, iso(from));
    params.append(`${dateField}.lte`, iso(now));
    params.append('sort_by', 'popularity.desc');
    params.append('vote_count.gte', '10');
    return;
  }
  if (currentCategory === 'top_rated') {
    params.append('sort_by', 'vote_average.desc');
    params.append('vote_count.gte', '150');
    return;
  }
  // popular / trending_week / default
  params.append('sort_by', 'popularity.desc');
};

const buildDiscoverUrl = (
  media: 'movie' | 'tv',
  {
    currentCategory,
    selectedGenre,
    selectedYear,
    currentPage,
    extraGenres = [],
    extraParams,
  }: {
    currentCategory: string;
    selectedGenre: string;
    selectedYear: string;
    currentPage: number;
    extraGenres?: string[];
    extraParams?: Record<string, string>;
  },
) => {
  const params = new URLSearchParams();
  params.append('page', String(clampPage(currentPage)));
  appendCategoryDateFilters(params, media, currentCategory);

  const genres: string[] = [...extraGenres];
  const resolved = resolveGenreForMedia(selectedGenre, media);
  if (resolved) genres.push(resolved);
  if (genres.length) params.append('with_genres', [...new Set(genres)].join(','));

  if (selectedYear !== 'all') {
    params.append(media === 'movie' ? 'primary_release_year' : 'first_air_date_year', selectedYear);
  }

  if (extraParams) {
    Object.entries(extraParams).forEach(([k, v]) => params.set(k, v));
  }

  return `${TMDB_BASE_URL}/discover/${media}?${params.toString()}`;
};

const fetchCuratedCollection = async (
  kind: 'anime' | 'asian',
  { currentCategory, selectedGenre, selectedYear, currentPage }: Omit<FetchMoviesParams, 'contentType'>,
) => {
  const extraMovie =
    kind === 'anime'
      ? { extraGenres: [ANIMATION_GENRE_ID], extraParams: { with_original_language: 'ja' } }
      : { extraParams: { with_origin_country: ASIAN_ORIGIN_COUNTRIES } };
  const extraTv =
    kind === 'anime'
      ? { extraGenres: [ANIMATION_GENRE_ID], extraParams: { with_original_language: 'ja' } }
      : { extraParams: { with_origin_country: ASIAN_ORIGIN_COUNTRIES } };

  const [movieData, tvData] = await Promise.all([
    fetchFromTMDB(
      buildDiscoverUrl('movie', {
        currentCategory,
        selectedGenre,
        selectedYear,
        currentPage,
        ...extraMovie,
      }),
    ),
    fetchFromTMDB(
      buildDiscoverUrl('tv', {
        currentCategory,
        selectedGenre,
        selectedYear,
        currentPage,
        ...extraTv,
      }),
    ),
  ]);

  const combined = [
    ...processTMDbResults(movieData.results, 'movie'),
    ...processTMDbResults(tvData.results, 'tv'),
  ].sort((a, b) => (b.popularity || 0) - (a.popularity || 0));

  return {
    movies: combined.slice(0, 20),
    totalPages: normalizeTotalPages(Math.max(movieData.total_pages || 1, tvData.total_pages || 1)),
  };
};

/** When a genre is active, always discover (list endpoints ignore with_genres). */
const needsDiscover = (selectedGenre: string, selectedYear: string, currentCategory: string) => {
  if (selectedGenre !== 'all' || selectedYear !== 'all') return true;
  return (
    currentCategory === 'latest_releases' ||
    currentCategory === 'trending_week' ||
    currentCategory === 'popular' ||
    currentCategory === 'top_rated'
  );
};

export const fetchMovies = async ({
  currentCategory,
  contentType,
  selectedGenre,
  selectedYear,
  currentPage,
}: FetchMoviesParams) => {
  if (contentType === 'anime' || contentType === 'asian') {
    return fetchCuratedCollection(contentType, {
      currentCategory,
      selectedGenre,
      selectedYear,
      currentPage,
    });
  }

  const page = clampPage(currentPage);
  const filtering = selectedGenre !== 'all' || selectedYear !== 'all';

  // Mixed catalogue — when genre/year set, discover both media types
  if (contentType === 'all') {
    if (filtering || currentCategory === 'top_rated' || currentCategory === 'latest_releases') {
      const [movieResults, tvResults] = await Promise.all([
        fetchMovies({
          currentCategory,
          contentType: 'movie',
          selectedGenre,
          selectedYear,
          currentPage: page,
        }),
        fetchMovies({
          currentCategory,
          contentType: 'tv',
          selectedGenre,
          selectedYear,
          currentPage: page,
        }),
      ]);
      const seen = new Set<string>();
      const combined = [...movieResults.movies, ...tvResults.movies]
        .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
        .filter((m) => {
          const key = `${m.media_type}-${m.id}`;
          if (seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .slice(0, 20);
      return {
        movies: combined,
        totalPages: normalizeTotalPages(Math.max(movieResults.totalPages, tvResults.totalPages)),
      };
    }

    if (currentCategory === 'popular' || currentCategory === 'trending_week') {
      const data = await fetchFromTMDB(`${TMDB_BASE_URL}/trending/all/week?page=${page}`);
      return {
        movies: processTMDbResults(data.results),
        totalPages: normalizeTotalPages(data.total_pages),
      };
    }

    const [movieResults, tvResults] = await Promise.all([
      fetchMovies({ currentCategory, contentType: 'movie', selectedGenre, selectedYear, currentPage: page }),
      fetchMovies({ currentCategory, contentType: 'tv', selectedGenre, selectedYear, currentPage: page }),
    ]);
    const seen = new Set<string>();
    const combinedMovies = [...movieResults.movies, ...tvResults.movies]
      .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
      .filter((m) => {
        const key = `${m.media_type}-${m.id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      })
      .slice(0, 20);
    return {
      movies: combinedMovies,
      totalPages: normalizeTotalPages(Math.max(movieResults.totalPages, tvResults.totalPages)),
    };
  }

  // Single media type (movie | tv)
  const media = contentType === 'tv' ? 'tv' : 'movie';

  if (needsDiscover(selectedGenre, selectedYear, currentCategory) || filtering) {
    // Prefer discover whenever genre/year or category needs filters
    if (
      filtering ||
      currentCategory === 'latest_releases' ||
      currentCategory === 'popular' ||
      currentCategory === 'top_rated' ||
      currentCategory === 'trending_week' ||
      currentCategory === 'upcoming' ||
      currentCategory === 'now_playing'
    ) {
      // Kids on Movies tab: still return Family movies so the row is not empty
      const url = buildDiscoverUrl(media, {
        currentCategory,
        selectedGenre,
        selectedYear,
        currentPage: page,
      });
      const data = await fetchFromTMDB(url);
      return {
        movies: processTMDbResults(data.results, media),
        totalPages: normalizeTotalPages(data.total_pages),
      };
    }
  }

  // Legacy list endpoints when no filters
  let apiCategory = currentCategory;
  if (media === 'tv') {
    if (apiCategory === 'upcoming') apiCategory = 'on_the_air';
    else if (apiCategory === 'now_playing') apiCategory = 'airing_today';
  }

  let url: string;
  const params = new URLSearchParams();
  params.append('page', String(page));

  if (currentCategory === 'trending_week') {
    url = `${TMDB_BASE_URL}/trending/${media}/week`;
  } else {
    url = `${TMDB_BASE_URL}/${media}/${apiCategory}`;
  }

  const data = await fetchFromTMDB(`${url}?${params.toString()}`);
  return {
    movies: processTMDbResults(data.results, media),
    totalPages: normalizeTotalPages(data.total_pages),
  };
};

interface SearchContentParams {
  searchQuery: string;
  currentPage: number;
  contentType?: ContentType;
}

export const searchContent = async ({ searchQuery, currentPage, contentType }: SearchContentParams) => {
  const page = clampPage(currentPage);
  const params = new URLSearchParams();
  params.append('query', searchQuery);
  params.append('page', String(page));

  const singleType = contentType === 'movie' || contentType === 'tv' ? contentType : undefined;
  const searchEndpoint = singleType ? `search/${singleType}` : 'search/multi';
  const url = `${TMDB_BASE_URL}/${searchEndpoint}?${params.toString()}`;
  const data = await fetchFromTMDB(url);

  return {
    movies: processTMDbResults(data.results, singleType),
    totalPages: normalizeTotalPages(data.total_pages),
  };
};

export const fetchMovieDetails = async (id: number, contentType: 'movie' | 'tv') => {
  const append = 'videos,credits,external_ids';
  const url = `${TMDB_BASE_URL}/${contentType}/${id}?append_to_response=${append}`;
  const data = await fetchFromTMDB(url);

  if (!data.imdb_id && data.external_ids?.imdb_id) {
    data.imdb_id = data.external_ids.imdb_id;
  }

  return {
    movie: data,
    cast: data.credits?.cast?.slice(0, 10) || [],
    videos: data.videos,
  };
};
