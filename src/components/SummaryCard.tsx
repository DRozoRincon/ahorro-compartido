import { useEffect, useState } from 'react';
import { ChevronUp, Play } from 'lucide-react';
import { formatCOP, formatPercent } from '../lib/savings';
import { getYouTubeEmbedUrl } from '../lib/youtube';

interface SummaryCardProps {
  total: number;
  goal: number;
  remaining: number;
  visualProgress: number;
  goalReached: boolean;
  motivationVideoUrl?: string;
  pulseKey: number;
}

export function SummaryCard({
  total,
  goal,
  remaining,
  visualProgress,
  goalReached,
  motivationVideoUrl,
  pulseKey,
}: SummaryCardProps) {
  const [showVideo, setShowVideo] = useState(false);

  const embedUrl = getYouTubeEmbedUrl(motivationVideoUrl);

  useEffect(() => {
    if (!embedUrl) {
      setShowVideo(false);
    }
  }, [embedUrl]);

  const statusText = goalReached
    ? '100,0% · ¡Meta alcanzada!'
    : `${formatPercent(visualProgress)} completado`;

  const scaleX = (visualProgress / 100).toFixed(4);

  return (
    <section aria-labelledby="resumen-heading">
      <article className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
        <header className="flex flex-wrap items-baseline justify-between gap-gutter-sm">
          <h2
            id="resumen-heading"
            className="font-body text-label-sm text-light-on-surface-variant"
          >
            Total ahorrado entre los dos
          </h2>
          <span className="inline-flex items-center rounded-full bg-light-primary-soft text-light-on-primary-soft px-2.5 py-0.5 font-body text-label-sm tabular-nums whitespace-nowrap">
            {statusText}
          </span>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          <p
            key={pulseKey}
            className={`font-headline text-display-lg-mobile sm:text-display-lg text-light-on-surface tabular-nums${pulseKey > 0 ? ' value-updated' : ''}`}
          >
            {formatCOP(total)}
          </p>

          <div
            className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden"
            role="progressbar"
            aria-label="Progreso hacia la meta financiera"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(visualProgress)}
          >
            <div
              className="w-full h-full rounded-full bg-light-primary progress-bar-fill"
              style={{ transform: `scaleX(${scaleX})` }}
            />
          </div>
        </div>

        <footer className="grid grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-light-surface-container">
          <div className="flex flex-col gap-0.5">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Meta financiera
            </span>
            <span className="font-headline text-title-md text-light-on-surface tabular-nums">
              {formatCOP(goal)}
            </span>
          </div>
          <div className="flex flex-col gap-0.5 text-right">
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Falta para la meta
            </span>
            <span className="font-headline text-title-md text-light-on-surface tabular-nums">
              {formatCOP(remaining)}
            </span>
          </div>
        </footer>

        {embedUrl && (
          <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t border-light-surface-container">
            <div>
              <button
                type="button"
                onClick={() => setShowVideo((prev) => !prev)}
                aria-expanded={showVideo}
                className="inline-flex items-center gap-gutter-xs rounded px-2 py-1.5 -ml-2 text-light-primary hover:bg-light-primary-soft transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              >
                {showVideo ? (
                  <ChevronUp className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4" strokeWidth={2} aria-hidden="true" />
                )}
                <span className="font-body text-label-lg">
                  {showVideo ? 'Ocultar video de motivación' : 'Ver video de motivación'}
                </span>
              </button>
            </div>

            {showVideo && (
              <div className="w-full aspect-video rounded-md overflow-hidden bg-light-surface-container">
                <iframe
                  src={embedUrl}
                  title="Video de motivación"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
            )}
          </div>
        )}
      </article>
    </section>
  );
}
