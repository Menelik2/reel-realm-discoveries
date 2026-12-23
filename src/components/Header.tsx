import { useEffect, useState } from 'react';
import { Search, Menu, X, Moon, Sun, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { ActorSearch } from '@/components/ActorSearch';
import { InstallPrompt } from '@/components/InstallPrompt';
import { SearchOverlay } from '@/components/SearchOverlay';
import { BrandLogo } from '@/components/BrandLogo';
import { useScrollHide } from '@/hooks/useScrollHide';

const TELEGRAM_CHANNEL = 'https://t.me/yenimovie';

interface HeaderProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isDarkMode: boolean;
  setIsDarkMode: (dark: boolean) => void;
}

export const Header = ({ searchQuery, setSearchQuery, isDarkMode, setIsDarkMode }: HeaderProps) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOverlayOpen, setIsSearchOverlayOpen] = useState(false);
  const { pathname } = useLocation();
  const [searchParams] = useSearchParams();
  const activeType = searchParams.get('type');

  const isHidden = useScrollHide({
    forceVisible: isMobileMenuOpen || isSearchOverlayOpen,
    threshold: 6,
    topOffset: 80,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOverlayOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navLinks = [
    { to: '/', label: 'Home', active: pathname === '/' && !activeType },
    { to: '/?type=movie', label: 'Movies', active: pathname === '/' && activeType === 'movie' },
    { to: '/?type=tv', label: 'TV Series', active: pathname === '/' && activeType === 'tv' },
    { to: '/franchises', label: 'Franchises', active: pathname.startsWith('/franchise') },
    { to: '/top-box-office', label: 'Box Office', active: pathname === '/top-box-office' },
  ];

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header
        role="banner"
        className={
          'fixed top-0 left-0 right-0 z-50 w-full ' +
          'bg-background/85 backdrop-blur-2xl border-b border-border/40 ' +
          'supports-[backdrop-filter]:bg-background/75 ' +
          'transition-transform duration-300 ease-out will-change-transform ' +
          (isHidden ? '-translate-y-full' : 'translate-y-0')
        }
      >
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link
              to="/"
              className="flex items-center shrink-0 group pressable"
              aria-label="Yeni Movie home"
            >
              <BrandLogo height={28} className="transition-opacity group-hover:opacity-90" />
            </Link>

            <nav className="hidden md:flex items-center gap-0.5" aria-label="Main">
              {navLinks.map(link => (
                <Link
                  key={link.label}
                  to={link.to}
                  aria-current={link.active ? 'page' : undefined}
                  className={
                    'px-3.5 py-2 text-sm font-medium rounded-xl transition-all ' +
                    (link.active
                      ? 'text-foreground bg-secondary font-semibold'
                      : 'text-muted-foreground hover:text-foreground hover:bg-accent/80')
                  }
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="hidden md:flex items-center flex-1 max-w-xs mx-5">
              <div className="relative w-full group">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4 group-focus-within:text-primary transition-colors" aria-hidden="true" />
                <Input
                  type="search"
                  placeholder="Search movies & shows…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => setIsSearchOverlayOpen(true)}
                  aria-label="Search movies and shows"
                  className="pl-10 h-9 bg-secondary/40 border-border/40 rounded-full text-sm focus-visible:ring-primary/25 focus-visible:border-primary/30 shadow-sm"
                />
                <kbd className="absolute right-3 top-1/2 -translate-y-1/2 hidden lg:inline-flex h-5 items-center gap-0.5 rounded border border-border/60 bg-muted/50 px-1.5 text-[10px] font-medium text-muted-foreground" aria-hidden="true">
                  ⌘K
                </kbd>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <a
                href={TELEGRAM_CHANNEL}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#229ED9] text-white text-sm font-medium hover:bg-[#1c8bbd] transition-colors shadow-sm shadow-[#229ED9]/25 pressable"
                aria-label="Join our Telegram channel"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden lg:inline">Join Channel</span>
              </a>

              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 rounded-full pressable"
                aria-label="Open search"
                onClick={() => setIsSearchOverlayOpen(true)}
              >
                <Search className="h-4 w-4" />
              </Button>
              <InstallPrompt />
              <ActorSearch />

              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsDarkMode(!isDarkMode)}
                className="hidden md:flex h-9 w-9 rounded-full pressable"
                aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </Button>

              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-9 w-9 rounded-full pressable"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
                aria-expanded={isMobileMenuOpen}
                aria-controls="mobile-nav-menu"
              >
                {isMobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="md:hidden pb-3">
            <div className="relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" aria-hidden="true" />
              <Input
                type="search"
                placeholder="Search movies & shows…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchOverlayOpen(true)}
                aria-label="Search movies and shows"
                className="pl-10 h-9 bg-secondary/40 border-border/40 rounded-full text-sm shadow-sm"
              />
            </div>
          </div>

          {isMobileMenuOpen && (
            <nav
              id="mobile-nav-menu"
              aria-label="Mobile"
              className="md:hidden pb-4 border-t border-border/40 pt-3 animate-in slide-in-from-top-2 duration-200"
            >
              <div className="flex flex-col gap-0.5">
                {[...navLinks, { to: '/about', label: 'About' }, { to: '/contact', label: 'Contact' }, { to: '/privacy', label: 'Privacy' }].map(link => (
                  <Link
                    key={link.label}
                    to={link.to}
                    className="px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/80 rounded-xl transition-all"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {link.label}
                  </Link>
                ))}
                <a
                  href={TELEGRAM_CHANNEL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-3.5 py-2.5 text-sm font-medium text-[#229ED9] hover:bg-[#229ED9]/10 rounded-xl transition-all"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Join Telegram Channel
                </a>
                <button
                  type="button"
                  onClick={() => setIsDarkMode(!isDarkMode)}
                  className="flex items-center justify-between px-3.5 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-accent/80 rounded-xl transition-all"
                >
                  <span>{isDarkMode ? 'Light mode' : 'Dark mode'}</span>
                  {isDarkMode ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
            </nav>
          )}
        </div>

        <SearchOverlay
          open={isSearchOverlayOpen}
          onOpenChange={setIsSearchOverlayOpen}
          initialQuery={searchQuery}
        />
      </header>

      <div className="w-full shrink-0 md:h-16 h-[7.25rem]" aria-hidden="true" />
    </>
  );
};
