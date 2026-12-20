import { useQuery } from '@tanstack/react-query';

const FUNCTIONS_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/phono-search`;
const ANON_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
const PHONO_SEARCH = 'https://phono.cc/svc/api/search';

const TMDB_TOKEN =
  'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxMTc3ZGU0OGNkNDQ5NDNlNjAyNDAzMzdiYWM4MDg3NyIsIm5iZiI6MTY3MjEyMTIxOS40NzksInN1YiI6IjYzYWE4YjgzN2VmMzgxMDA4MjM4ODkyYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.sf2ZTREEsHrFWMtvGfms47vqB-WSRtaTXsnD1wHypZc';

export interface PhonoSearchResult {
  content_id: string | number;
  content_type: 'MOVIE' | 'SERIES' | 'ASIAN' | 'FRANCHISE' | string;
  title: string;
  poster: string | null;
  posters?: string[];
  release_date: string | null;
  mean_rating: number | null;
  total_number_of_votes: number | null;
  runtime_minutes: number | null;
  genres: string[];
  plot_summary: string;
  alternative_titles: string[];
  is_anime: boolean;
  is_asian: boolean;
  franchise_slug?: string | null;
  /** Present when result came from TMDB (navigate by this id). */
  tmdb_id?: number;
  media_type?: 'movie' | 'tv';
}

export interface PhonoSearchGroup {
  key: string;
  label: string;
  items: PhonoSearchResult[];
}

const GROUP_ORDER: { key: string; label: string; match: (r: PhonoSearchResult) => boolean }[] = [
  { key: 'movie', label: 'Movies', match: (r) => r.content_type === 'MOVIE' && !r.is_anime && !r.is_asian },
  { key: 'series', label: 'TV Series', match: (r) => r.content_type === 'SERIES' && !r.is_anime && !r.is_asian },
  { key: 'anime', label: 'Anime', match: (r) => r.is_anime },
  { key: 'asian', label: 'Asian', match: (r) => r.content_type === 'ASIAN' || (r.is_asian && !r.is_anime) },
  { key: 'franchise', label: 'Franchises', match: (r) => r.content_type === 'FRANCHISE' },
];

/** Alternative title that matched the query, if the main title didn't. */
export const matchedAlternativeTitle = (result: PhonoSearchResult, query: string): string | null => {
  const q = query.trim().toLowerCase();
  if (!q) return null;
  if (result.title?.toLowerCase().includes(q)) return null;
  return (result.alternative_titles || []).find((t) => t.toLowerCase().includes(q)) || null;
};

export const groupResults = (results: PhonoSearchResult[]): PhonoSearchGroup[] => {
  const used = new Set<PhonoSearchResult>();
  const groups: PhonoSearchGroup[] = [];

  for (const group of GROUP_ORDER) {
    const items = results.filter((r) => !used.has(r) && group.match(r));
    items.forEach((i) => used.add(i));
    if (items.length) groups.push({ key: group.key, label: group.label, items });
  }

  const rest = results.filter((r) => !used.has(r));
  if (rest.length) groups.push({ key: 'other', label: 'Other', items: rest });

  return groups;
};

const withTimeout = async (input: RequestInfo, init: RequestInit, ms: number) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(input, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
};

const fetchViaEdge = async (q: string): Promise<PhonoSearchResult[] | null> => {
  if (!FUNCTIONS_URL || FUNCTIONS_URL.includes('undefined')) return null;
  try {
    const res = await withTimeout(
      `${FUNCTIONS_URL}?q=${encodeURIComponent(q)}`,
      {
        headers: {
          Accept: 'application/json',
          ...(ANON_KEY
            ? { apikey: ANON_KEY, Authorization: `Bearer ${ANON_KEY}` }
            : {}),
        },
      },
      4500,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: PhonoSearchResult[] };
    return Array.isArray(json.results) ? json.results : null;
  } catch {
    return null;
  }
};

const fetchViaPhono = async (q: string): Promise<PhonoSearchResult[] | null> => {
  try {
    const res = await withTimeout(
      `${PHONO_SEARCH}?q=${encodeURIComponent(q)}`,
      { headers: { Accept: 'application/json' } },
      5000,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { results?: PhonoSearchResult[] };
    return Array.isArray(json.results) ? json.results : null;
  } catch {
    return null;
  }
};

const fetchViaTmdb = async (q: string): Promise<PhonoSearchResult[]> => {
  const res = await withTimeout(
    `https://api.themoviedb.org/3/search/multi?query=${encodeURIComponent(q)}&include_adult=false&language=en-US&page=1`,
    {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${TMDB_TOKEN}`,
      },
    },
    8000,
  );
  if (!res.ok) throw new Error(`tmdb search ${res.status}`);
  const json = await res.json();
  const rows = Array.isArray(json.results) ? json.results : [];

  return rows
    .filter((r: { media_type?: string }) => r.media_type === 'movie' || r.media_type === 'tv')
    .slice(0, 24)
    .map(
      (r: {
        id: number;
        media_type: 'movie' | 'tv';
        title?: string;
        name?: string;
        poster_path?: string | null;
        release_date?: string;
        first_air_date?: string;
        vote_average?: number;
        vote_count?: number;
        overview?: string;
        genre_ids?: number[];
      }): PhonoSearchResult => {
        const isTv = r.media_type === 'tv';
        const title = (isTv ? r.name : r.title) || 'Untitled';
        const release = isTv ? r.first_air_date || null : r.release_date || null;
        return {
          content_id: r.id,
          content_type: isTv ? 'SERIES' : 'MOVIE',
          title,
          poster: r.poster_path
            ? `https://image.tmdb.org/t/p/w185${r.poster_path}`
            : null,
          release_date: release,
          mean_rating: typeof r.vote_average === 'number' ? r.vote_average : null,
          total_number_of_votes: typeof r.vote_count === 'number' ? r.vote_count : null,
          runtime_minutes: null,
          genres: [],
          plot_summary: r.overview || '',
          alternative_titles: [],
          is_anime: false,
          is_asian: false,
          tmdb_id: r.id,
          media_type: isTv ? 'tv' : 'movie',
        };
      },
    );
};

export const usePhonoSearch = (query: string) => {
  const trimmed = query.trim();

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ['phono-search', trimmed],
    enabled: trimmed.length >= 2,
    staleTime: 5 * 60 * 1000,
    retry: 1,
    queryFn: async (): Promise<PhonoSearchResult[]> => {
      // 1) Supabase edge (if deployed)
      const edge = await fetchViaEdge(trimmed);
      if (edge && edge.length > 0) return edge;

      // 2) Direct phono (may fail CORS in some browsers)
      const phono = await fetchViaPhono(trimmed);
      if (phono && phono.length > 0) return phono;

      // 3) TMDB multi-search — always available from the browser
      return fetchViaTmdb(trimmed);
    },
  });

  return {
    results: data || [],
    groups: groupResults(data || []),
    loading: isLoading || isFetching,
    isError,
  };
};
