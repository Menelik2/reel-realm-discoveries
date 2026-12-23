import { ExternalLink, Film } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface TrailerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  youtubeKey: string | null;
  loading?: boolean;
}

export const TrailerModal = ({
  open,
  onOpenChange,
  title,
  youtubeKey,
  loading = false,
}: TrailerModalProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[94vw] p-0 overflow-hidden bg-zinc-950 border-white/10 text-white rounded-2xl gap-0">
        <DialogHeader className="px-5 py-3.5 border-b border-white/10 pr-12 text-left">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <DialogTitle className="text-base sm:text-lg font-semibold text-white truncate">
                {title} — Official Trailer
              </DialogTitle>
              <DialogDescription className="text-xs text-white/60">
                Press Esc or click outside to close
              </DialogDescription>
            </div>
            {youtubeKey && (
              <a
                href={`https://www.youtube.com/watch?v=${youtubeKey}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 shrink-0 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white transition-colors"
              >
                YouTube
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </DialogHeader>

        <div className="relative aspect-video w-full bg-black">
          {loading ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-white/70">
              <div
                className="w-9 h-9 border-2 border-primary/40 border-t-primary rounded-full animate-spin"
                aria-hidden="true"
              />
              <span className="text-sm">Loading trailer…</span>
            </div>
          ) : youtubeKey ? (
            <iframe
              key={youtubeKey}
              src={`https://www.youtube-nocookie.com/embed/${youtubeKey}?autoplay=1&rel=0&modestbranding=1`}
              title={`${title} trailer`}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-white/70 p-6 text-center">
              <Film className="h-9 w-9 text-white/40" aria-hidden="true" />
              <p className="text-sm font-medium text-white">No trailer available yet</p>
              <p className="text-xs text-white/60 max-w-xs">
                We couldn&apos;t find an official YouTube trailer for this title.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
