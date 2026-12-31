import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import {
  isValidMotivationVideoInput,
  MAX_VIDEO_URL_LENGTH,
} from '../lib/youtube';
import { DialogShell } from './DialogShell';

interface GoalModalProps {
  open: boolean;
  currentGoal: number;
  currentVideoUrl: string;
  onClose: () => void;
  onSubmit: (payload: {
    targetAmount: number;
    motivationVideoUrl: string;
  }) => void;
}

export function GoalModal({
  open,
  currentGoal,
  currentVideoUrl,
  onClose,
  onSubmit,
}: GoalModalProps) {
  const [goalRaw, setGoalRaw] = useState(String(currentGoal));
  const [videoUrl, setVideoUrl] = useState(currentVideoUrl);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setGoalRaw(String(currentGoal));
      setVideoUrl(currentVideoUrl);
      setError(null);
      window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [open, currentGoal, currentVideoUrl]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedGoal = Number(goalRaw);
    const trimmedUrl = videoUrl.trim();

    if (!Number.isFinite(parsedGoal) || parsedGoal <= 0) {
      setError('Ingresa una meta válida mayor a cero.');
      return;
    }

    if (!isValidMotivationVideoInput(trimmedUrl)) {
      setError('Pega un enlace válido de YouTube (https://youtube.com/... o https://youtu.be/...).');
      return;
    }

    setError(null);
    onSubmit({
      targetAmount: Math.round(parsedGoal),
      motivationVideoUrl: trimmedUrl,
    });
    onClose();
  };

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      ariaLabelledBy="modal-goal-title"
      ariaDescribedBy="modal-goal-desc"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate>
        <header className="flex items-start justify-between gap-gutter-md mb-gutter-md">
          <div>
            <h2
              id="modal-goal-title"
              className="font-headline text-title-md text-light-on-surface"
            >
              Configurar meta
            </h2>
            <p
              id="modal-goal-desc"
              className="font-body text-body-sm text-light-on-surface-variant mt-0.5"
            >
              Define el monto objetivo en pesos colombianos y un video opcional.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar diálogo"
            className="inline-flex items-center justify-center rounded p-1 text-light-on-surface-variant hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <X className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        <div className="flex flex-col gap-gutter-md mb-gutter-lg">
          <label className="w-full flex flex-col gap-gutter-xs">
            <span className="font-body text-label-lg text-light-on-surface">
              Meta financiera (COP)
            </span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-3 font-body text-body-md text-light-on-surface-variant"
              >
                $
              </span>
              <input
                ref={inputRef}
                name="goal"
                type="number"
                required
                min={1}
                step={10000}
                inputMode="numeric"
                value={goalRaw}
                onChange={(event) => {
                  setGoalRaw(event.target.value);
                  if (error) setError(null);
                }}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-7 pr-3 py-2 font-body text-body-md text-light-on-surface tabular-nums focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>
          </label>

          <label className="w-full flex flex-col gap-gutter-xs">
            <span className="font-body text-label-lg text-light-on-surface">
              Video de motivación (YouTube)
            </span>
            <input
              name="motivationVideoUrl"
              type="url"
              maxLength={MAX_VIDEO_URL_LENGTH}
              value={videoUrl}
              onChange={(event) => {
                setVideoUrl(event.target.value);
                if (error) setError(null);
              }}
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Opcional. Déjalo vacío para quitar el video.
            </span>
          </label>

          {error && (
            <p role="alert" className="font-body text-body-sm text-light-error">
              {error}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-gutter-sm">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-2 hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
          >
            <span className="font-body text-label-lg">Cancelar</span>
          </button>
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2 hover:bg-light-primary-container transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <span className="font-body text-label-lg">Actualizar meta</span>
          </button>
        </footer>
      </form>
    </DialogShell>
  );
}
