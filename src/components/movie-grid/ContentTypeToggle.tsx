import { Film, Globe, LayoutGrid, Sparkles, Tv } from 'lucide-react';
import type { ContentType } from '@/types/tmdb';
import { cn } from '@/lib/utils';

interface ContentTypeToggleProps {
  contentType: ContentType;
  setContentType: (type: ContentType) => void;
}

const TABS: { key: ContentType; label: string; icon: typeof LayoutGrid }[] = [
  { key: 'all', label: 'All', icon: LayoutGrid },
  { key: 'movie', label: 'Movies', icon: Film },
  { key: 'tv', label: 'TV Shows', icon: Tv },
  { key: 'anime', label: 'Anime', icon: Sparkles },
  { key: 'asian', label: 'Asian', icon: Globe },
];

export const ContentTypeToggle = ({ contentType, setContentType }: ContentTypeToggleProps) => {
  return (
    <div className="w-full min-w-0 max-w-full overflow-x-auto overscroll-x-contain scrollbar-hide">
      <div
        role="tablist"
        aria-label="Content type"
        className="inline-flex p-1 rounded-full bg-secondary/75 border border-border/50 gap-0.5 w-max"
      >
        {TABS.map(({ key, label, icon: Icon }) => {
          const isActive = contentType === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setContentType(key)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full h-9 px-3.5 md:px-4 text-xs md:text-sm font-semibold whitespace-nowrap transition-all focus-ring pressable',
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/25'
                  : 'text-muted-foreground hover:text-foreground hover:bg-background/60',
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
