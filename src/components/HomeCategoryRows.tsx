import type { ContentType, Movie } from '@/types/tmdb';
import { useState, useEffect, useRef, useCallback, memo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  LayoutGrid,
  Layers,
  Play,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMovieData } from '@/hooks/useMovieData';
import { useLazyVisible } from '@/hooks/useLazyVisible';
import { useWatchlist } from '@/hooks/useWatchlist';
import { MovieCard, MovieCardSkeleton } from '@/components/MovieCard';
import { AdBanner } from '@/components/AdBanner';
import { ContentTypeToggle } from '@/components/movie-grid/ContentTypeToggle';
import { getGenresForContentType } from '@/constants/genres';

interface HomeCategoryRowsProps {
  contentType: ContentType;
  setContentType: (type: ContentType) => void;
  onMovieClick: (movieId: number, mediaType?: 'movie' | 'tv') => void;
}

interface CategoryConfig {
  key: string;
  label: string;
  eyebrow: string;
  icon: ReactNode;
  ranked?: boolean;
}

const CARD_WIDTH = 'w-[140px] sm:w-[158px] md:w-[172px] lg:w-[186px]';
const GRID_LAYOUT =
  'grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4';

const HOME_AD_TOP = '1571190202';
const HOME_AD_MID = '7834561902';

export const HomeCategoryRows = ({
  contentType,
  setContentType,
  onMovieClick,
}: HomeCategoryRowsProps) => {
  const [selectedGenre, setSelectedGenre] = useState<string>('all');
  const { items: watchlistItems, clear: clearWatchlist } = useWatchlist();
  const genres = getGenresForContentType(contentType);

  // Drop invalid genre when switching content types (e.g., Kids on Movies)
  useEffect(() => {
    if (selectedGenre === 'all') return;
    const allowed = new Set(genres.map((g) => String(g.id)));
    if (!allowed.has(selectedGenre)) setSelectedGenre('all');
  }, [contentType, selectedGenre, genres]);

  const activeGenreLabel =
    selectedGenre === 'all'
      ? null
      : genres.find((g) => String(g.id) === selectedGenre)?.name || null;

  const categories: CategoryConfig[] = [
    {
      key: 'trending_week',
      label: 'Top 10 This Week',
      eyebrow: 'Most watched right now',
      icon: <Flame className="h-4 w-4 text-primary" aria-hidden="true" />,
      ranked: true,
    },
    {
      key: 'popular',
      label: 'Popular Now',
      eyebrow: 'Audience favorites',
      icon: <TrendingUp className="h-4 w-4 text-primary" aria-hidden="true" />,
    },
    {
      key: 'top_rated',
      label: 'Critically Acclaimed',
      eyebrow: 'Highest rated picks',
      icon: <Star className="h-4 w-4 text-primary" aria-hidden="true" />,
    },
    {
      key: 'now_playing',
      label: contentType === 'tv' ? 'Airing Today' : 'Now Playing',
      eyebrow: contentType === 'tv' ? 'Fresh episodes' : 'In theaters & streaming',
      icon: <Play className="h-4 w-4 text-primary" aria-hidden="true" />,
    },
    {
      key: 'upcoming',
      label: contentType === 'tv' ? 'On The Air' : 'Coming Soon',
      eyebrow: 'On the horizon',
      icon: <Clock className="h-4 w-4 text-primary" aria-hidden="true" />,
    },
    {
      key: 'latest_releases',
      label: 'Latest Releases',
      eyebrow: 'Newest additions',
      icon: <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />,
    },
  ];

  const handleClearWatchlist = () => {
    clearWatchlist();
    toast('Cleared My Watchlist', { duration: 2000 });
  };

  return (
    <div className="space-y-9 md:space-y-12 pb-24 md:pb-14">
      {/* Discovery control strip: Content type tabs + quick-filter Genre chips */}
      <section
        aria-label="Filter catalog"
        className="border-b border-border/40 bg-background/90 backdrop-blur-xl"
      >
        <div className="container mx-auto px-4 sm:px-6 py-4 md:py-5 space-y-3.5">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between w-full min-w-0">
            <ContentTypeToggle contentType={contentType} setContentType={setContentType} />

            {/* Quick links to curated editorial destinations */}
            <div className="hidden lg:flex items-center gap-2 shrink-0">
              <Link
                to="/franchises"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border/50 bg-secondary/40 hover:bg-secondary text-xs font-semibold text-foreground transition-colors focus-ring pressable"
              >
                <Layers className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Franchises
              </Link>
              <Link
                to="/top-box-office"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-border/50 bg-secondary/40 hover:bg-secondary text-xs font-semibold text-foreground transition-colors focus-ring pressable"
              >
                <Trophy className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                Box Office
              </Link>
            </div>
          </div>

          {/* Horizontal genre chip filter bar */}
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground shrink-0 pr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Genres
            </span>

            <div
              className="chip-scroller scrollbar-hide flex-1 py-0.5"
              role="group"
              aria-label="Filter by genre"
            >
              <button
                type="button"
                aria-pressed={selectedGenre === 'all'}
                onClick={() => setSelectedGenre('all')}
                className={`h-8 px-3.5 rounded-full text-xs font-semibold border transition-all whitespace-nowrap focus-ring pressable ${
                  selectedGenre === 'all'
                    ? 'bg-foreground text-background border-foreground shadow-sm'
                    : 'bg-secondary/50 text-muted-foreground border-border/50 hover:text-foreground hover:bg-secondary'
                }`}
              >
                All Genres
              </button>

              {genres.map((genre) => {
                const isSelected = selectedGenre === String(genre.id);
                return (
                  <button
                    key={genre.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedGenre(isSelected ? 'all' : String(genre.id))}
                    className={`h-8 px-3.5 rounded-full text-xs font-semibold border transition-all whitespace-nowrap focus-ring pressable ${
                      isSelected
                        ? 'bg-primary text-primary-foreground border-primary shadow-sm shadow-primary/25'
                        : 'bg-secondary/50 text-muted-foreground border-border/50 hover:text-foreground hover:bg-secondary'
                    }`}
                  >
                    {genre.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active filter indicator */}
          {activeGenreLabel && (
            <div className="flex items-center gap-2 pt-0.5 rr-fade-in">
              <span className="text-xs text-muted-foreground">Showing</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-3 py-1 text-xs font-semibold text-primary">
                {activeGenreLabel}
                <button
                  type="button"
                  onClick={() => setSelectedGenre('all')}
                  aria-label={`Clear ${activeGenreLabel} genre filter`}
                  className="hover:opacity-75 focus-ring rounded-full"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </span>
            </div>
          )}
        </div>
      </section>

      {/* Personal Watchlist row (shown automatically when user saves at least 1 title) */}
      {watchlistItems.length > 0 && selectedGenre === 'all' && (
        <section className="container mx-auto px-4 sm:px-6 rr-fade-in">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary mb-0.5">
                Saved on this device
              </p>
              <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
                <Bookmark className="h-4 w-4 text-primary fill-primary/20" aria-hidden="true" />
                My Watchlist
                <span className="text-xs font-semibold text-muted-foreground bg-secondary px-2 py-0.5 rounded-full tabular-nums">
                  {watchlistItems.length}
                </span>
              </h2>
            </div>

            <button
              type="button"
              onClick={handleClearWatchlist}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors focus-ring pressable"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
          </div>

          <ScrollableMediaRow
            movies={watchlistItems}
            onMovieClick={onMovieClick}
            expanded={false}
          />
        </section>
      )}

      <div className="container mx-auto px-4 sm:px-6">
        <AdBanner slot={HOME_AD_TOP} className="my-1" />
      </div>

      {/* Category carousels */}
      {categories.map((category, index) => (
        <LazyCategorySection
          key={`${category.key}-${contentType}-${selectedGenre}`}
          category={category}
          contentType={contentType}
          selectedGenre={selectedGenre}
          onMovieClick={onMovieClick}
          showAdAfter={index === 1}
          eager={index < 2}
        />
      ))}
    </div>
  );
};

interface ScrollableMediaRowProps {
  movies: Movie[];
  onMovieClick: (movieId: number, mediaType?: 'movie' | 'tv') => void;
  expanded: boolean;
  ranked?: boolean;
}

const ScrollableMediaRow = ({
  movies,
  onMovieClick,
  expanded,
  ranked = false,
}: ScrollableMediaRowProps) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 8);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  }, []);

  useEffect(() => {
    if (expanded) return;
    const el = trackRef.current;
    if (!el) return;
    updateScrollState();
    const ro = new ResizeObserver(updateScrollState);
    ro.observe(el);
    return () => ro.disconnect();
  }, [movies.length, expanded, updateScrollState]);

  const scrollByPage = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.78));
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({
      left: direction * distance,
      behavior: reduced ? 'auto' : 'smooth',
    });
  };

  if (expanded) {
    return (
      <div className={`${GRID_LAYOUT} rr-fade-in`}>
        {movies.map((movie, idx) => (
          <MovieCard
            key={`${movie.media_type}-${movie.id}`}
            movie={movie}
            onMovieClick={onMovieClick}
            rank={ranked ? idx + 1 : undefined}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className="media-row-edge group/row"
      data-can-left={canLeft ? 'true' : 'false'}
      data-can-right={canRight ? 'true' : 'false'}
    >
      {/* Desktop carousel arrow controls */}
      {canLeft && (
        <button
          type="button"
          onClick={() => scrollByPage(-1)}
          aria-label="Scroll left"
          className="hidden md:flex absolute -left-3 top-[42%] -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/95 hover:bg-background border border-border/70 text-foreground shadow-lg transition-all touch-manipulation focus-ring pressable"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
      )}
      {canRight && (
        <button
          type="button"
          onClick={() => scrollByPage(1)}
          aria-label="Scroll right"
          className="hidden md:flex absolute -right-3 top-[42%] -translate-y-1/2 z-20 h-10 w-10 items-center justify-center rounded-full bg-background/95 hover:bg-background border border-border/70 text-foreground shadow-lg transition-all touch-manipulation focus-ring pressable"
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      <div
        ref={trackRef}
        onScroll={updateScrollState}
        className={`media-row ${ranked ? 'gap-5 md:gap-7' : ''}`}
      >
        {movies.map((movie, idx) =>
          ranked ? (
            <div
              key={`${movie.media_type}-${movie.id}`}
              className={`group/rank relative flex items-end shrink-0 ${
                idx >= 9 ? 'pl-14 sm:pl-16 md:pl-[4.5rem]' : 'pl-9 sm:pl-11 md:pl-12'
              }`}
            >
              <span
                className="rr-rank-numeral absolute left-0 bottom-2 sm:bottom-14 text-[5.25rem] sm:text-[6.25rem] md:text-[7rem] pointer-events-none transition-colors z-0"
                aria-hidden="true"
              >
                {idx + 1}
              </span>
              <div className="relative z-[1]">
                <MovieCard
                  movie={movie}
                  onMovieClick={onMovieClick}
                  className={CARD_WIDTH}
                  rank={idx + 1}
                />
              </div>
            </div>
          ) : (
            <MovieCard
              key={`${movie.media_type}-${movie.id}`}
              movie={movie}
              onMovieClick={onMovieClick}
              className={CARD_WIDTH}
            />
          ),
        )}
      </div>
    </div>
  );
};

interface LazyCategorySectionProps {
  category: CategoryConfig;
  contentType: ContentType;
  selectedGenre: string;
  onMovieClick: (movieId: number, mediaType?: 'movie' | 'tv') => void;
  showAdAfter?: boolean;
  eager?: boolean;
}

const LazyCategorySection = memo(({ eager, ...props }: LazyCategorySectionProps) => {
  const { ref, isVisible } = useLazyVisible('200px');

  if (eager) return <CategorySection {...props} fetchEnabled />;

  return (
    <div ref={ref}>
      {isVisible ? (
        <CategorySection {...props} fetchEnabled />
      ) : (
        <SectionSkeleton category={props.category} />
      )}
    </div>
  );
});

LazyCategorySection.displayName = 'LazyCategorySection';

const SectionSkeleton = ({ category }: { category: CategoryConfig }) => (
  <section className="container mx-auto px-4 sm:px-6">
    <div className="mb-4">
      <div className="h-3 w-28 rounded rr-shimmer mb-2" />
      <div className="flex items-center gap-2.5">
        {category.icon}
        <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
          {category.label}
        </h2>
      </div>
    </div>
    <div className="media-row">
      {Array.from({ length: 8 }).map((_, i) => (
        <MovieCardSkeleton key={i} className={CARD_WIDTH} />
      ))}
    </div>
  </section>
);

const CategorySection = memo(
  ({
    category,
    contentType,
    selectedGenre,
    onMovieClick,
    showAdAfter,
    fetchEnabled = true,
  }: Omit<LazyCategorySectionProps, 'eager'> & { fetchEnabled?: boolean }) => {
    const [expanded, setExpanded] = useState(false);

    const { movies, loading } = useMovieData({
      searchQuery: '',
      selectedGenre,
      selectedYear: 'all',
      contentType,
      currentCategory: category.key,
      currentPage: 1,
      enabled: fetchEnabled,
    });

    const adBlock = showAdAfter ? (
      <div className="container mx-auto px-4 sm:px-6">
        <AdBanner slot={HOME_AD_MID} className="my-1" />
      </div>
    ) : null;

    if (loading) {
      return (
        <>
          <SectionSkeleton category={category} />
          {adBlock}
        </>
      );
    }

    if (movies.length === 0) {
      if (selectedGenre !== 'all' && category.key === 'trending_week') {
        return (
          <>
            <section className="container mx-auto px-4 sm:px-6">
              <div className="mb-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-0.5">
                  {category.eyebrow}
                </p>
                <div className="flex items-center gap-2.5">
                  {category.icon}
                  <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
                    {category.label}
                  </h2>
                </div>
              </div>
              <p className="text-sm text-muted-foreground py-8 text-center rounded-2xl border border-border/50 bg-secondary/30">
                No titles found for this genre. Try another genre or switch content type.
              </p>
            </section>
            {adBlock}
          </>
        );
      }
      return adBlock;
    }

    const displayLimit = category.ranked && !expanded ? 10 : expanded ? movies.length : 14;
    const visibleMovies = movies.slice(0, displayLimit);

    return (
      <>
        <section className="container mx-auto px-4 sm:px-6">
          <div className="flex items-end justify-between gap-3 mb-4">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground mb-0.5">
                {category.eyebrow}
              </p>
              <div className="flex items-center gap-2.5 min-w-0">
                {category.icon}
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground truncate">
                  {category.label}
                </h2>
                <span className="hidden sm:inline-flex text-[11px] font-semibold text-muted-foreground bg-secondary px-2 py-0.5 rounded-full tabular-nums">
                  {visibleMovies.length}
                </span>
              </div>
            </div>

            {movies.length > 6 && (
              <button
                type="button"
                onClick={() => setExpanded((prev) => !prev)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-border/50 bg-secondary/50 hover:bg-secondary text-xs font-semibold text-foreground transition-colors shrink-0 focus-ring pressable"
              >
                {expanded ? (
                  <>
                    Show Row
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <LayoutGrid className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                    See All
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </>
                )}
              </button>
            )}
          </div>

          <ScrollableMediaRow
            movies={visibleMovies}
            onMovieClick={onMovieClick}
            expanded={expanded}
            ranked={category.ranked && !expanded}
          />
        </section>
        {adBlock}
      </>
    );
  },
);

CategorySection.displayName = 'CategorySection';
