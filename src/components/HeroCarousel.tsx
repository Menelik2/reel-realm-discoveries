import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Star,
  Clapperboard,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { TrailerModal } from '@/components/TrailerModal';
import { useWatchlist } from '@/hooks/useWatchlist';
import { movieGenres, tvGenres } from '@/constants/genres';
import type { Movie } from '@/types/tmdb';

const TMDB_ACCESS_TOKEN = 'eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiIxMTc3ZGU0OGNkNDQ5NDNlNjAyNDAzMzdiYWM4MDg3NyIsIm5iZiI6MTY3MjEyMTIxOS40NzksInN1YiI6IjYzYWE4YjgzN2VmMzgxMDA4MjM4ODkyYSIsInNjb3BlcyI6WyJhcGlfcmVhZCJdLCJ2ZXJzaW9uIjoxfQ.sf2ZTREEsHrFWMtvGfms47vqB-WSRtaTXsnD1wHypZc';
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const AUTOPLAY_MS = 7000;

const GENRE_MAP = new Map<number, string>();
movieGenres.forEach((g) => GENRE_MAP.set(g.id, g.name));
tvGenres.forEach((g) => {
  if (!GENRE_MAP.has(g.id)) GENRE_MAP.set(g.id, g.name);
});

const fetchTrending = async (): Promise<Movie[]> => {
  const response = await fetch(`${TMDB_BASE_URL}/trending/movie/week`, {
    headers: {
      Authorization: `Bearer ${TMDB_ACCESS_TOKEN}`,
      'Content-Type': 'application/json;charset=utf-8',
    },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const data = await response.json();
  return (data.results || []).slice(0, 6).map((item: any) => ({
    ...item,
    title: item.title || item.name,
    release_date: item.release_date || item.first_air_date || '',
    media_type: item.media_type || 'movie',
  }));
};

const fetchTrailerKey = async (movieId: number): Promise<string | null> => {
  try {
    const response = await fetch(`${TMDB_BASE_URL}/movie/${movieId}/videos`, {
      headers: {
        Authorization: `Bearer ${TMDB_ACCESS_TOKEN}`,
        'Content-Type': 'application/json;charset=utf-8',
      },
    });
    if (!response.ok) return null;
    const data = await response.json();
    const videos: any[] = data.results || [];
    const official = videos.find(
      (v) => v.type === 'Trailer' && v.site === 'YouTube' && v.official,
    );
    const anyTrailer = videos.find(
      (v) => v.type === 'Trailer' && v.site === 'YouTube',
    );
    const teaser = videos.find(
      (v) => v.type === 'Teaser' && v.site === 'YouTube',
    );
    return (official || anyTrailer || teaser)?.key || null;
  } catch {
    return null;
  }
};

const HERO_SHELL =
  'relative w-full overflow-hidden bg-zinc-950 ' +
  'min-h-[450px] sm:min-h-[480px] md:min-h-[520px] lg:min-h-[580px] ' +
  'h-[62svh] max-h-[680px]';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const HeroCarousel = () => {
  const navigate = useNavigate();
  const { isSaved, toggle } = useWatchlist();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [trailerKeys, setTrailerKeys] = useState<Record<number, string | null>>({});
  const [trailerOpen, setTrailerOpen] = useState(false);
  const [trailerLoading, setTrailerLoading] = useState(false);
  const [isPausedByHover, setIsPausedByHover] = useState(false);
  const [isAutoplayPaused, setIsAutoplayPaused] = useState(() => prefersReducedMotion());
  const [hasUserInteracted, setHasUserInteracted] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const { data: movies = [], isLoading } = useQuery({
    queryKey: ['heroCarousel'],
    queryFn: fetchTrending,
    staleTime: 10 * 60 * 1000,
  });

  const isPaused = isPausedByHover || isAutoplayPaused || trailerOpen;

  useEffect(() => {
    if (movies.length <= 1 || isPaused) return;
    const timer = window.setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % movies.length);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [movies.length, currentIndex, isPaused]);

  const goToSlide = useCallback((index: number) => {
    setHasUserInteracted(true);
    setCurrentIndex(index);
  }, []);

  const nextSlide = useCallback(() => {
    if (movies.length === 0) return;
    setHasUserInteracted(true);
    setCurrentIndex((p) => (p + 1) % movies.length);
  }, [movies.length]);

  const prevSlide = useCallback(() => {
    if (movies.length === 0) return;
    setHasUserInteracted(true);
    setCurrentIndex((p) => (p - 1 + movies.length) % movies.length);
  }, [movies.length]);

  const currentMovie = movies[currentIndex];

  const genreNames = useMemo(() => {
    if (!currentMovie?.genre_ids?.length) return [];
    return currentMovie.genre_ids
      .map((id) => GENRE_MAP.get(id))
      .filter(Boolean)
      .slice(0, 2) as string[];
  }, [currentMovie?.genre_ids]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const tag = (e.target as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextSlide();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prevSlide();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;
    touchStartX.current = null;
    touchStartY.current = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  };

  const handleWatchNow = () => {
    if (!currentMovie) return;
    navigate(`/${currentMovie.media_type || 'movie'}/${currentMovie.id}`);
  };

  const handleOpenTrailer = async () => {
    if (!currentMovie) return;
    const id = currentMovie.id;
    setTrailerOpen(true);
    if (Object.prototype.hasOwnProperty.call(trailerKeys, id)) {
      return;
    }
    setTrailerLoading(true);
    const key = await fetchTrailerKey(id);
    setTrailerKeys((prev) => ({ ...prev, [id]: key }));
    setTrailerLoading(false);
  };

  const handleToggleWatchlist = () => {
    if (!currentMovie) return;
    const added = toggle(currentMovie);
    toast(added ? `Saved "${currentMovie.title}" to My Watchlist` : `Removed "${currentMovie.title}" from My Watchlist`, {
      duration: 2400,
    });
  };

  if (isLoading || movies.length === 0) {
    return (
      <div
        className={`${HERO_SHELL} rr-shimmer`}
        role="status"
        aria-label="Loading featured titles"
      >
        <div className="container mx-auto h-full px-4 sm:px-6 flex items-end pb-12 sm:pb-16">
          <div className="w-full max-w-xl space-y-4">
            <div className="flex gap-2">
              <div className="h-6 w-16 rounded-full bg-white/10" />
              <div className="h-6 w-12 rounded-full bg-white/10" />
              <div className="h-6 w-20 rounded-full bg-white/10" />
            </div>
            <div className="h-10 sm:h-12 w-3/4 rounded-xl bg-white/10" />
            <div className="h-4 w-full rounded bg-white/10 hidden sm:block" />
            <div className="h-4 w-2/3 rounded bg-white/10 hidden sm:block" />
            <div className="flex gap-3 pt-1">
              <div className="h-11 w-32 rounded-full bg-white/15" />
              <div className="h-11 w-28 rounded-full bg-white/10" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const saved = isSaved(currentMovie);
  const activeTrailerKey = trailerKeys[currentMovie.id] ?? null;

  return (
    <>
      <section
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured trending movies"
        className={HERO_SHELL}
        onMouseEnter={() => setIsPausedByHover(true)}
        onMouseLeave={() => setIsPausedByHover(false)}
        onFocusCapture={() => setIsPausedByHover(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setIsPausedByHover(false);
          }
        }}
        onKeyDown={handleKeyDown}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Polite live region only announces after user-initiated changes */}
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {hasUserInteracted
            ? `Slide ${currentIndex + 1} of ${movies.length}: ${currentMovie.title}`
            : ''}
        </p>

        {/* Smooth layered crossfade backdrops */}
        {movies.map((movie, idx) => {
          const isActive = idx === currentIndex;
          const isNext = idx === (currentIndex + 1) % movies.length;
          if (!movie.backdrop_path) return null;
          return (
            <div
              key={movie.id}
              aria-hidden="true"
              className={`absolute inset-0 transition-opacity duration-700 ease-out motion-reduce:transition-none ${
                isActive ? 'opacity-100 z-[1]' : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <picture className="absolute inset-0 block">
                <source
                  media="(max-width: 640px)"
                  srcSet={`https://image.tmdb.org/t/p/w780${movie.backdrop_path}`}
                />
                <img
                  src={`https://image.tmdb.org/t/p/w1280${movie.backdrop_path}`}
                  alt=""
                  className={`h-full w-full object-cover object-[center_22%] transition-transform ease-out motion-reduce:transition-none motion-reduce:scale-100 ${
                    isActive && !isPaused ? 'scale-[1.04]' : 'scale-100'
                  }`}
                  style={{ transitionDuration: `${AUTOPLAY_MS}ms` }}
                  decoding="async"
                  loading={idx === 0 || isActive || isNext ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : isActive ? undefined : 'low'}
                  width={1280}
                  height={720}
                />
              </picture>
            </div>
          );
        })}

        {/* Layered cinema gradient scrims for crisp contrast in both light & dark mode */}
        <div
          className="absolute inset-0 z-[2] bg-gradient-to-t from-background via-background/60 to-transparent"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 z-[2] bg-gradient-to-r from-background/95 via-background/55 to-transparent lg:from-background/92 lg:via-background/45 lg:to-background/10"
          aria-hidden="true"
        />
        <div
          className="absolute inset-x-0 top-0 h-28 z-[2] bg-gradient-to-b from-background/55 to-transparent"
          aria-hidden="true"
        />

        {/* Foreground content */}
        <div className="relative z-[3] h-full flex items-end pb-14 sm:pb-16 lg:pb-14 pt-12">
          <div className="container mx-auto px-4 sm:px-6 flex items-end justify-between gap-8">
            {/* Spotlight copy */}
            <div
              key={currentMovie.id}
              className="rr-fade-in max-w-[min(100%,26rem)] sm:max-w-xl lg:max-w-2xl space-y-3 sm:space-y-4"
            >
              {/* Metadata row */}
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground shadow-sm tabular-nums">
                  #{currentIndex + 1} Trending
                </span>
                {currentMovie.vote_average > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-background/75 backdrop-blur-md border border-border/50 px-2.5 py-1 text-xs font-semibold text-foreground tabular-nums">
                    <Star className="h-3 w-3 text-amber-400 fill-amber-400" aria-hidden="true" />
                    {currentMovie.vote_average.toFixed(1)}
                  </span>
                )}
                {currentMovie.release_date?.length >= 4 && (
                  <span className="inline-flex items-center rounded-full bg-background/65 backdrop-blur-md border border-border/40 px-2.5 py-1 text-xs font-medium text-foreground/90 tabular-nums">
                    {currentMovie.release_date.substring(0, 4)}
                  </span>
                )}
                {genreNames.map((genre) => (
                  <span
                    key={genre}
                    className="hidden sm:inline-flex items-center rounded-full bg-background/55 backdrop-blur-md border border-border/40 px-2.5 py-1 text-xs font-medium text-foreground/85"
                  >
                    {genre}
                  </span>
                ))}
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.4rem] font-playfair font-bold text-foreground leading-[1.08] tracking-[-0.025em] line-clamp-2">
                {currentMovie.title}
              </h1>

              {currentMovie.overview && (
                <p className="text-sm sm:text-[15px] text-foreground/80 line-clamp-2 sm:line-clamp-3 max-w-xl leading-relaxed">
                  {currentMovie.overview}
                </p>
              )}

              {/* Action bar */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Button
                  size="lg"
                  onClick={handleWatchNow}
                  className="rounded-full px-6 h-11 gap-2 text-sm font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/25 pressable"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Watch Now
                </Button>

                <Button
                  size="lg"
                  variant="secondary"
                  onClick={handleOpenTrailer}
                  className="rounded-full px-5 h-11 gap-2 text-sm font-semibold bg-background/75 hover:bg-background/95 text-foreground backdrop-blur-md border border-border/60 pressable"
                >
                  <Clapperboard className="h-4 w-4" aria-hidden="true" />
                  Trailer
                </Button>

                <Button
                  size="icon"
                  variant="secondary"
                  onClick={handleToggleWatchlist}
                  aria-label={
                    saved
                      ? `Remove ${currentMovie.title} from watchlist`
                      : `Save ${currentMovie.title} to watchlist`
                  }
                  aria-pressed={saved}
                  className={`rounded-full h-11 w-11 backdrop-blur-md border pressable ${
                    saved
                      ? 'bg-primary/15 border-primary/50 text-primary hover:bg-primary/25'
                      : 'bg-background/75 border-border/60 text-foreground hover:bg-background/95'
                  }`}
                >
                  {saved ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Bookmark className="h-4 w-4" aria-hidden="true" />
                  )}
                </Button>
              </div>
            </div>

            {/* Desktop quick-select featured rail */}
            <div
              className="hidden lg:flex flex-col gap-2 w-[264px] shrink-0"
              role="tablist"
              aria-label="Featured slides"
            >
              {movies.map((m, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`${m.title}, slide ${idx + 1} of ${movies.length}`}
                    onClick={() => goToSlide(idx)}
                    className={`group relative flex items-center gap-3 p-2 rounded-xl text-left overflow-hidden border transition-all focus-ring pressable ${
                      isActive
                        ? 'bg-background/85 backdrop-blur-xl border-primary/50 shadow-lg'
                        : 'bg-background/35 backdrop-blur-md border-border/30 hover:bg-background/65 hover:border-border/60'
                    }`}
                  >
                    <div className="relative h-12 w-9 shrink-0 overflow-hidden rounded-md bg-muted">
                      {m.poster_path && (
                        <img
                          src={`https://image.tmdb.org/t/p/w92${m.poster_path}`}
                          alt=""
                          loading="lazy"
                          width={36}
                          height={48}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-xs font-semibold truncate ${
                          isActive ? 'text-foreground' : 'text-foreground/80 group-hover:text-foreground'
                        }`}
                      >
                        {m.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                        {m.vote_average > 0 && (
                          <span className="inline-flex items-center gap-0.5">
                            <Star className="h-2.5 w-2.5 text-amber-400 fill-amber-400" aria-hidden="true" />
                            {m.vote_average.toFixed(1)}
                          </span>
                        )}
                        {m.release_date?.length >= 4 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{m.release_date.substring(0, 4)}</span>
                          </>
                        )}
                      </div>
                    </div>
                    {isActive && (
                      <div
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-foreground/15"
                        aria-hidden="true"
                      >
                        <div
                          key={`prog-${currentIndex}-${isAutoplayPaused}`}
                          className="rr-hero-progress h-full w-full bg-primary"
                          style={{
                            animationDuration: `${AUTOPLAY_MS}ms`,
                            animationPlayState: isPaused ? 'paused' : 'running',
                          }}
                        />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom mobile/tablet slide indicators & autoplay toggle */}
        <div className="absolute bottom-3.5 sm:bottom-5 left-0 right-0 z-[4] container mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <div
            className="flex lg:hidden items-center gap-1"
            role="tablist"
            aria-label="Featured slides"
          >
            {movies.map((m, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={m.id}
                  type="button"
                  role="tab"
                  aria-label={`${m.title}, slide ${idx + 1} of ${movies.length}`}
                  aria-selected={isActive}
                  onClick={() => goToSlide(idx)}
                  className="p-2 flex items-center justify-center touch-manipulation focus-ring rounded-full"
                >
                  <span
                    className={`relative block h-1.5 rounded-full overflow-hidden transition-all duration-300 ${
                      isActive ? 'w-8 bg-foreground/25' : 'w-2 bg-foreground/30 hover:bg-foreground/50'
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`mprog-${currentIndex}-${isAutoplayPaused}`}
                        className="rr-hero-progress block h-full w-full bg-primary rounded-full"
                        style={{
                          animationDuration: `${AUTOPLAY_MS}ms`,
                          animationPlayState: isPaused ? 'paused' : 'running',
                        }}
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span className="tabular-nums text-foreground font-semibold">
              {String(currentIndex + 1).padStart(2, '0')}
            </span>
            <span aria-hidden="true">/</span>
            <span className="tabular-nums">
              {String(movies.length).padStart(2, '0')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              onClick={() => setIsAutoplayPaused((p) => !p)}
              aria-label={isAutoplayPaused ? 'Play slideshow' : 'Pause slideshow'}
              aria-pressed={isAutoplayPaused}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-background/65 hover:bg-background/90 backdrop-blur-md border border-border/50 text-foreground transition-colors touch-manipulation focus-ring pressable"
            >
              {isAutoplayPaused ? (
                <Play className="h-3.5 w-3.5 ml-0.5" aria-hidden="true" />
              ) : (
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous featured movie"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-background/65 hover:bg-background/90 backdrop-blur-md border border-border/50 text-foreground transition-colors touch-manipulation focus-ring pressable"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next featured movie"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-background/65 hover:bg-background/90 backdrop-blur-md border border-border/50 text-foreground transition-colors touch-manipulation focus-ring pressable"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      <TrailerModal
        open={trailerOpen}
        onOpenChange={setTrailerOpen}
        title={currentMovie.title}
        youtubeKey={activeTrailerKey}
        loading={trailerLoading}
      />
    </>
  );
};
