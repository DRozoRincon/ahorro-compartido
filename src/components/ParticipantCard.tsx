import { formatCOP, formatPercent } from '../lib/savings';
import type { Participant } from '../types';

interface ParticipantCardProps {
  name: Participant;
  total: number;
  sharePercent: number;
  pulseKey: number;
}

export function ParticipantCard({
  name,
  total,
  sharePercent,
  pulseKey,
}: ParticipantCardProps) {
  const isPrimary = name === 'Nubia';
  const dotClass = isPrimary ? 'bg-light-primary' : 'bg-light-secondary';
  const badgeClass = isPrimary
    ? 'bg-light-primary-soft text-light-on-primary-soft'
    : 'bg-light-secondary-soft text-light-on-secondary-soft';
  const barClass = isPrimary ? 'bg-light-primary' : 'bg-light-secondary';
  const scaleX = (sharePercent / 100).toFixed(4);

  return (
    <article className="h-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col justify-between gap-gutter-md">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div className="flex items-center gap-gutter-sm">
          <span
            className={`inline-block w-2.5 h-2.5 rounded-full ${dotClass}`}
            aria-hidden="true"
          />
          <h3 className="font-headline text-title-md text-light-on-surface">
            {name}
          </h3>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-body text-label-sm tabular-nums whitespace-nowrap ${badgeClass}`}
        >
          {formatPercent(sharePercent)}
        </span>
      </header>

      <div className="flex flex-col gap-gutter-sm">
        <p
          key={pulseKey}
          className={`font-headline text-headline-lg text-light-on-surface tabular-nums${pulseKey > 0 ? ' value-updated' : ''}`}
        >
          {formatCOP(total)}
        </p>
        <div
          className="w-full h-2 rounded-full bg-light-surface-container overflow-hidden"
          role="progressbar"
          aria-label={`Porcentaje de aporte de ${name}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(sharePercent)}
        >
          <div
            className={`w-full h-full rounded-full ${barClass} progress-bar-fill`}
            style={{ transform: `scaleX(${scaleX})` }}
          />
        </div>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Aporte sobre el ahorro total
        </p>
      </div>
    </article>
  );
}
