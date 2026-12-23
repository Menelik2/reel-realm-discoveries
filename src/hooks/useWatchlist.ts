import { useCallback, useEffect, useState } from 'react';
import type { Movie } from '@/types/tmdb';

const STORAGE_KEY = 'yeni_movie_watchlist_v1';
const SYNC_EVENT = 'yeni-watchlist-updated';
const MAX_ITEMS = 40;

const readWatchlist = (): Movie[] => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeWatchlist = (items: Movie[]) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

const itemKey = (movie: Pick<Movie, 'id' | 'media_type'>) =>
  `${movie.media_type || 'movie'}-${movie.id}`;

export const useWatchlist = () => {
  const [items, setItems] = useState<Movie[]>(() => readWatchlist());

  useEffect(() => {
    const sync = () => setItems(readWatchlist());
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(SYNC_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const isSaved = useCallback(
    (movie: Pick<Movie, 'id' | 'media_type'>) => {
      const target = itemKey(movie);
      return items.some((m) => itemKey(m) === target);
    },
    [items],
  );

  const toggle = useCallback((movie: Movie): boolean => {
    const current = readWatchlist();
    const target = itemKey(movie);
    const exists = current.some((m) => itemKey(m) === target);
    const normalized: Movie = {
      id: movie.id,
      title: movie.title,
      overview: movie.overview || '',
      poster_path: movie.poster_path,
      backdrop_path: movie.backdrop_path,
      release_date: movie.release_date || '',
      vote_average: movie.vote_average || 0,
      genre_ids: movie.genre_ids || [],
      media_type: movie.media_type || 'movie',
    };
    const next = exists
      ? current.filter((m) => itemKey(m) !== target)
      : [normalized, ...current].slice(0, MAX_ITEMS);
    writeWatchlist(next);
    setItems(next);
    return !exists;
  }, []);

  const clear = useCallback(() => {
    writeWatchlist([]);
    setItems([]);
  }, []);

  return { items, isSaved, toggle, clear };
};
