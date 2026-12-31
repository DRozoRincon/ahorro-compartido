import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Participant } from '../types';
import { DialogShell } from './DialogShell';

interface AddSavingModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: {
    person: Participant;
    description: string;
    amount: number;
  }) => void;
}

export function AddSavingModal({
  open,
  onClose,
  onSubmit,
}: AddSavingModalProps) {
  const [person, setPerson] = useState<Participant>('Nubia');
  const [description, setDescription] = useState('');
  const [amountRaw, setAmountRaw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const descInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setPerson('Nubia');
      setDescription('');
      setAmountRaw('');
      setError(null);
      window.requestAnimationFrame(() => {
        descInputRef.current?.focus();
      });
    }
  }, [open]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = description.trim();
    const parsedAmount = Number(amountRaw);

    if (!trimmed || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Completa la descripción y un monto válido mayor a cero.');
      return;
    }

    setError(null);
    onSubmit({
      person,
      description: trimmed,
      amount: Math.round(parsedAmount),
    });
    onClose();
  };

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      ariaLabelledBy="modal-add-title"
      ariaDescribedBy="modal-add-desc"
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} noValidate>
        <header className="flex items-start justify-between gap-gutter-md mb-gutter-md">
          <div>
            <h2
              id="modal-add-title"
              className="font-headline text-title-md text-light-on-surface"
            >
              Agregar ahorro
            </h2>
            <p
              id="modal-add-desc"
              className="font-body text-body-sm text-light-on-surface-variant mt-0.5"
            >
              Registra un nuevo aporte a la meta compartida.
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
              Persona
            </span>
            <select
              name="person"
              value={person}
              onChange={(event) => setPerson(event.target.value as Participant)}
              required
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            >
              <option value="Nubia">Nubia</option>
              <option value="David">David</option>
            </select>
          </label>

          <label className="w-full flex flex-col gap-gutter-xs">
            <span className="font-body text-label-lg text-light-on-surface">
              Descripción
            </span>
            <input
              ref={descInputRef}
              name="description"
              type="text"
              required
              maxLength={80}
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Ej. Ahorro quincenal"
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </label>

          <label className="w-full flex flex-col gap-gutter-xs">
            <span className="font-body text-label-lg text-light-on-surface">
              Monto (COP)
            </span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-3 font-body text-body-md text-light-on-surface-variant"
              >
                $
              </span>
              <input
                name="amount"
                type="number"
                required
                min={1}
                step={1000}
                inputMode="numeric"
                value={amountRaw}
                onChange={(event) => {
                  setAmountRaw(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="500000"
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-7 pr-3 py-2 font-body text-body-md text-light-on-surface tabular-nums placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>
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
            <span className="font-body text-label-lg">Guardar ahorro</span>
          </button>
        </footer>
      </form>
    </DialogShell>
  );
}
