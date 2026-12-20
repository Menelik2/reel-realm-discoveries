import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useMovieData } from '@/hooks/useMovieData';
import { HeroThreeScene } from '@/components/HeroThreeScene';
import { Clapperboard, ChevronLeft, ChevronRight, Play, Sparkles, Star } from 'lucide-react';

export const HomeHero3D = () => {
  const navigate = useNavigate();
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const { movies = [], loading } = useMovieData({
    searchQuery: '',
    selectedGenre: 'all',
    selectedYear: 'all',
    contentType: 'all',
    currentCategory: 'trending_week',
    currentPage: 1,
    enabled: true,
  });

  useEffect(() => {
    if (paused || movies.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % movies.length), 7200);
    return () => window.clearInterval(timer);
  }, [movies.length, paused]);

  const next = useCallback(() => setActive((value) => (value + 1) % movies.length), [movies.length]);
  const previous = useCallback(() => setActive((value) => (value - 1 + movies.length) % movies.length), [movies.length]);

  if (loading || movies.length === 0) {
    return <section className="rr-home-hero rr-home-hero-loading" aria-label="Loading featured movies"><div className="rr-hero-loader" /></section>;
  }

  const movie = movies[active % movies.length];
  const poster = movie.poster_path ? `https://image.tmdb.org/t/p/w780${movie.poster_path}` : '/placeholder.svg';
  const backdrop = movie.backdrop_path ? `https://image.tmdb.org/t/p/w1280${movie.backdrop_path}` : poster;
  const sideMovies = [-2, -1, 1, 2].map((offset) => movies[(active + offset + movies.length) % movies.length]).filter((item) => item && item.id !== movie.id);
  const threeDPosters = [movie, ...sideMovies].slice(0, 5).map((item) => item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : '/placeholder.svg');

  return (
    <section className="rr-home-hero" aria-label="Featured trending movies" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocusCapture={() => setPaused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) setPaused(false); }}>
      <div className="rr-hero-backdrop" style={{ backgroundImage: `url("${backdrop}")` }} />
      <div className="rr-hero-shade" />
      <div className="rr-hero-grid" aria-hidden="true" />
      <div className="rr-hero-orbit rr-hero-orbit-one" aria-hidden="true" />
      <div className="rr-hero-orbit rr-hero-orbit-two" aria-hidden="true" />
      <div className="rr-hero-inner">
        <div className="rr-hero-copy">
          <div className="rr-hero-eyebrow"><Sparkles className="h-3.5 w-3.5" /> THE NEXT DIMENSION OF ENTERTAINMENT</div>
          <div className="rr-hero-meta">
            <span className="rr-hero-rating"><Star className="h-3 w-3 fill-current" /> {movie.vote_average.toFixed(1)}</span>
            <span>{movie.release_date?.slice(0, 4) || 'Featured'}</span>
            <span className="rr-hero-trending"><i /> TRENDING NOW</span>
          </div>
          <h1 key={movie.id} className="rr-hero-title">{movie.title}</h1>
          <p className="rr-hero-overview">{movie.overview || 'Discover your next favorite story. Explore the latest movies and series in a cinematic experience.'}</p>
          <div className="rr-hero-actions">
            <Button onClick={() => navigate(`/movie/${movie.id}`)} className="rr-hero-primary"><Play className="h-4 w-4 fill-current" /> Explore movie</Button>
            <Button variant="outline" onClick={() => navigate(`/movie/${movie.id}`)} className="rr-hero-secondary"><Clapperboard className="h-4 w-4" /> View details</Button>
          </div>
          <div className="rr-hero-controls">
            <button type="button" onClick={previous} aria-label="Previous featured movie"><ChevronLeft className="h-4 w-4" /></button>
            <span><b>{String(active + 1).padStart(2, '0')}</b> / {String(movies.length).padStart(2, '0')}</span>
            <button type="button" onClick={next} aria-label="Next featured movie"><ChevronRight className="h-4 w-4" /></button>
            <div className="rr-hero-progress">{movies.map((item, index) => <button key={item.id} type="button" aria-label={`Show ${item.title}`} aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)}><i style={{ transform: index === active ? 'scaleX(1)' : 'scaleX(.16)' }} /></button>)}</div>
          </div>
        </div>
        <div className="rr-hero-stage" aria-hidden="true">
          <HeroThreeScene posters={threeDPosters} activeIndex={active} />
          <div className="rr-hero-stage-glow" />
          <div className="rr-hero-poster-backplate" />
          {sideMovies.slice(0, 4).map((item, index) => <div key={item.id} className={`rr-hero-side-poster rr-hero-side-${index}`}><img src={item.poster_path ? `https://image.tmdb.org/t/p/w342${item.poster_path}` : '/placeholder.svg'} alt="" loading="lazy" /></div>)}
          <div className="rr-hero-main-poster">
            <img key={movie.id} src={poster} alt="" />
            <span className="rr-poster-reflection" />
            <span className="rr-poster-play"><Play className="h-5 w-5 fill-current" /></span>
            <span className="rr-poster-caption"><small>FEATURED FILM</small><b>{movie.title}</b></span>
          </div>
          <div className="rr-hero-floating-chip"><i /> NOW SHOWING <b>• {String(active + 1).padStart(2, '0')}</b></div>
          <div className="rr-hero-stage-floor" />
        </div>
      </div>
      <div className="rr-hero-bottom-line"><span>YENI MOVIE</span><span>DISCOVER • WATCH • REPEAT</span><span>SCROLL TO EXPLORE ↓</span></div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">Featured: {movie.title}</div>
    </section>
  );
};
