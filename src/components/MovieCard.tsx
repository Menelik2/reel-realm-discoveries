import { memo, useMemo } from 'react';
import { Bookmark, Check, Play, Star } from 'lucide-react';
import { toast } from 'sonner';
import type { Movie } from '@/types/tmdb';
import { movieGenres, tvGenres } from '@/constants/genres';
import { useWatchlist } from '@/hooks/useWatchlist';

interface MovieCardProps {
  movie: Movie;
  onMovieClick?: (movieId: number, mediaType?: 'movie' | 'tv') => void;
  fullPosterUrl?: string;
  /** Fixed width for horizontal rows (e.g. 'w-[140px] sm:w-[160px] md:w-[180px]') */
  className?: string;
  /** Optional editorial rank indicator shown in accessibility label */
  rank?: number;
}

const getReleaseYear = (date?: string) => {
  if (date && date.length >= 4) return date.substring(0, 4);
  return '';
};

const GENRE_MAP = new Map<number, string>();
movieGenres.forEach((g) => GENRE_MAP.set(g.id, g.name));
tvGenres.forEach((g) => {
  if (!GENRE_MAP.has(g.id)) GENRE_MAP.set(g.id, g.name);
});

export const MovieCardSkeleton = ({ className }: { className?: string }) => (
  <div
    className={`flex flex-col rounded-2xl overflow-hidden border border-border/40 bg-card ${className || 'w-full'}`}
    aria-hidden="true"
  >
    <div className="aspect-[2/3] w-full rr-shimmer" />
    <div className="hidden sm:flex flex-col gap-2 p-3">
      <div className="h-3.5 w-4/5 rounded rr-shimmer" />
      <div className="h-3 w-1/2 rounded rr-shimmer" />
    </div>
  </div>
);

export const MovieCard = memo(
  ({ movie, onMovieClick, fullPosterUrl, className, rank }: MovieCardProps) => {
    const { isSaved, toggle } = useWatchlist();
    const saved = isSaved(movie);

    const posterUrl = fullPosterUrl
      ? fullPosterUrl
      : movie.poster_path
      ? `https://image.tmdb.org/t/p/w342${movie.poster_path}`
      : '/placeholder.svg';

    const posterSrcSet =
      !fullPosterUrl && movie.poster_path
        ? `https://image.tmdb.org/t/p/w185${movie.poster_path} 185w, https://image.tmdb.org/t/p/w342${movie.poster_path} 342w, https://image.tmdb.org/t/p/w500${movie.poster_path} 500w`
        : undefined;

    const handleCardClick = () => {
      if (onMovieClick) onMovieClick(movie.id, movie.media_type || 'movie');
    };

    const handleBookmark = (e: React.MouseEvent<HTMLButtonElement>) => {
      e.stopPropagation();
      const added = toggle(movie);
      toast(
        added
          ? `Saved "${movie.title}" to My Watchlist`
          : `Removed "${movie.title}" from My Watchlist`,
        { duration: 2200 },
      );
    };

    const year = getReleaseYear(movie.release_date);
    const isTv = movie.media_type === 'tv';
    const mediaLabel = isTv ? 'TV series' : 'Movie';
    const genreNames = useMemo(() => {
      if (!movie.genre_ids?.length) return [];
      return movie.genre_ids
        .map((id) => GENRE_MAP.get(id))
        .filter(Boolean)
        .slice(0, 1) as string[];
    }, [movie.genre_ids]);

    const ariaLabel = [
      rank ? `#${rank}` : null,
      movie.title,
      year || null,
      movie.vote_average > 0 ? `rated ${movie.vote_average.toFixed(1)}` : null,
      mediaLabel,
    ]
      .filter(Boolean)
      .join(', ');

    return (
      <article
        className={`group/card relative flex flex-col rounded-2xl overflow-hidden border border-border/50 bg-card transition-[transform,box-shadow,border-color] duration-250 ease-out hover:border-primary/40 hover:-translate-y-1 motion-reduce:hover:translate-y-0 ${className || 'w-full'}`}
        style={{ boxShadow: 'var(--card-shadow)' }}
      >
        {/* Primary card button (stretched cleanly inside article — no nested buttons) */}
        <button
          type="button"
          onClick={handleCardClick}
          aria-label={ariaLabel}
          className="flex flex-col flex-1 text-left focus-ring rounded-2xl outline-none"
        >
          <div className="card-poster-host relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
            <img
              src={posterUrl}
              srcSet={posterSrcSet}
              sizes="(max-width: 640px) 42vw, (max-width: 1024px) 22vw, 190px"
              alt=""
              loading="lazy"
              decoding="async"
              width={342}
              height={513}
              className="w-full h-full object-cover transition-transform duration-500 ease-out sm:group-hover/card:scale-105 motion-reduce:transition-none motion-reduce:group-hover/card:scale-100"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/placeholder.svg';
              }}
            />

            {/* Bottom scrim — always visible on mobile for readability, hover-revealed on desktop */}
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-100 sm:opacity-0 sm:group-hover/card:opacity-100 sm:group-focus-within/card:opacity-100 transition-opacity duration-250 motion-reduce:transition-none"
              aria-hidden="true"
            />

            {/* Centered play cue on hover / focus */}
            <div
              className="hidden sm:flex absolute inset-0 items-center justify-center opacity-0 group-hover/card:opacity-100 group-focus-within/card:opacity-100 transition-all duration-200 scale-95 group-hover/card:scale-100"
              aria-hidden="true"
            >
              <div className="w-11 h-11 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-lg shadow-primary/35 ring-2 ring-white/25">
                <Play className="h-4 w-4 fill-current ml-0.5" />
              </div>
            </div>

            {/* Mobile overlay title & metadata */}
            <div
              className="absolute inset-x-0 bottom-0 p-2.5 text-left sm:hidden"
              aria-hidden="true"
            >
              <h3 className="text-[13px] font-bold leading-[1.2] text-white line-clamp-2 drop-shadow-sm">
                {movie.title}
              </h3>
              <div className="mt-1 flex items-center gap-1.5 text-[10px] font-medium text-white/80 tabular-nums">
                {year && <span>{year}</span>}
                {year && isTv && <span aria-hidden="true">·</span>}
                {isTv && <span className="uppercase tracking-wider text-white/90">Series</span>}
              </div>
            </div>
          </div>

          {/* Desktop fixed-height footer — zero layout shift on hover */}
          <div className="hidden sm:flex flex-col flex-1 justify-between gap-1.5 p-3 text-left">
            <h3 className="text-[13.5px] font-semibold leading-[1.28] text-card-foreground line-clamp-1 group-hover/card:text-primary transition-colors">
              {movie.title}
            </h3>
            <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground tabular-nums">
              <div className="flex items-center gap-1.5 min-w-0 truncate">
                {year && <span className="shrink-0">{year}</span>}
                {year && genreNames.length > 0 && (
                  <span className="text-muted-foreground/50 shrink-0" aria-hidden="true">
                    ·
                  </span>
                )}
                {genreNames[0] && <span className="truncate">{genreNames[0]}</span>}
              </div>
              {isTv && (
                <span className="shrink-0 rounded bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-secondary-foreground">
                  TV
                </span>
              )}
            </div>
          </div>
        </button>

        {/* Rating pill (non-interactive badge) */}
        {movie.vote_average > 0 && (
          <div
            className="pointer-events-none absolute top-2 right-2 z-[2] flex items-center gap-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 px-2 py-0.5 shadow-sm"
            aria-hidden="true"
          >
            <Star className="h-2.5 w-2.5 text-amber-400 fill-amber-400" />
            <span className="text-[11px] font-semibold text-white tabular-nums">
              {movie.vote_average.toFixed(1)}
            </span>
          </div>
        )}

        {/* Quick-save Watchlist button (sibling button, revealed on hover/focus/touch or when saved) */}
        <button
          type="button"
          onClick={handleBookmark}
          data-pinned={saved ? 'true' : 'false'}
          aria-label={
            saved
              ? `Remove ${movie.title} from watchlist`
              : `Save ${movie.title} to watchlist`
          }
          aria-pressed={saved}
          className={`rr-card-actions absolute top-2 left-2 z-[3] flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition-colors focus-ring pressable ${
            saved
              ? 'bg-primary border-primary text-primary-foreground shadow-md shadow-primary/30'
              : 'bg-black/70 border-white/15 text-white hover:bg-black/90'
          }`}
        >
          {saved ? (
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </article>
    );
  },
);

MovieCard.displayName = 'MovieCard';
