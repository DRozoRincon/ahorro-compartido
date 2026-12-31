import { formatCOP } from '../lib/savings';
import type { SavingEntry } from '../types';
import { DialogShell } from './DialogShell';

interface DeleteConfirmModalProps {
  entry: SavingEntry | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteConfirmModal({
  entry,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  const message = entry
    ? `Se eliminará "${entry.description}" (${formatCOP(entry.amount)}) y se recalcularán los totales.`
    : 'Esta acción actualizará los totales y no se puede deshacer.';

  return (
    <DialogShell
      open={entry !== null}
      onClose={onClose}
      role="alertdialog"
      ariaLabelledBy="modal-delete-title"
      ariaDescribedBy="modal-delete-body"
      maxWidthClass="max-w-sm"
    >
      <header className="mb-gutter-sm">
        <h2
          id="modal-delete-title"
          className="font-headline text-title-md text-light-on-surface"
        >
          ¿Eliminar este ahorro?
        </h2>
      </header>

      <div id="modal-delete-body" className="mb-gutter-lg">
        <p className="font-body text-body-md text-light-on-surface-variant">
          {message}
        </p>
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
          type="button"
          onClick={onConfirm}
          className="inline-flex items-center justify-center rounded bg-light-error text-light-on-error px-gutter-md py-2 hover:opacity-90 transition-opacity duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error focus-visible:ring-offset-2"
        >
          <span className="font-body text-label-lg">Eliminar</span>
        </button>
      </footer>
    </DialogShell>
  );
}
