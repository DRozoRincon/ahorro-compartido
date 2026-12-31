import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ALLOWED_EMAILS, normalizeEmail } from '../lib/firestoreSavings';
import { DialogShell } from './DialogShell';

interface ShareGoalModalProps {
  open: boolean;
  isOwner: boolean;
  userEmail: string | null;
  invitedEmails: string[];
  onClose: () => void;
  onSaveInvites: (emails: string[]) => Promise<void>;
}

export function ShareGoalModal({
  open,
  isOwner,
  userEmail,
  invitedEmails,
  onClose,
  onSaveInvites,
}: ShareGoalModalProps) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setError(null);
      setBusy(false);
    }
  }, [open]);

  const currentNormalized = userEmail ? normalizeEmail(userEmail) : null;
  const partnerEmails = ALLOWED_EMAILS.filter(
    (email) => email !== currentNormalized
  );

  const handleToggleInvite = async (email: string) => {
    if (!isOwner) return;
    setBusy(true);
    setError(null);
    try {
      const next = invitedEmails.includes(email)
        ? invitedEmails.filter((item) => item !== email)
        : [...invitedEmails, email];
      await onSaveInvites(next);
    } catch {
      setError('No pudimos actualizar el acceso. Intenta de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <DialogShell
      open={open}
      onClose={onClose}
      ariaLabelledBy="modal-share-title"
      ariaDescribedBy="modal-share-desc"
      maxWidthClass="max-w-md"
    >
      <header className="flex items-start justify-between gap-gutter-md mb-gutter-md">
        <div>
          <h2
            id="modal-share-title"
            className="font-headline text-title-md text-light-on-surface"
          >
            Cuentas autorizadas
          </h2>
          <p
            id="modal-share-desc"
            className="font-body text-body-sm text-light-on-surface-variant mt-0.5"
          >
            Solo estas dos cuentas de Google pueden acceder a la meta.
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
        <ul className="divide-y divide-light-surface-container border border-light-outline-variant rounded">
          {ALLOWED_EMAILS.map((email) => {
            const isSelf = email === currentNormalized;
            const isInvited = invitedEmails.includes(email);

            return (
              <li
                key={email}
                className="flex items-center justify-between gap-gutter-sm px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="font-body text-body-md text-light-on-surface truncate">
                    {email}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {isSelf
                      ? 'Tu sesión actual'
                      : isInvited
                        ? 'Invitada a esta meta'
                        : 'Autorizada (sin invitar a esta meta)'}
                  </p>
                </div>

                {!isSelf && isOwner && partnerEmails.includes(email) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleToggleInvite(email)}
                    className={`inline-flex items-center justify-center rounded px-3 py-1.5 font-body text-label-sm transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                      isInvited
                        ? 'border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low'
                        : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                    }`}
                  >
                    {isInvited ? 'Quitar' : 'Permitir'}
                  </button>
                )}
              </li>
            );
          })}
        </ul>

        {error && (
          <p role="alert" className="font-body text-body-sm text-light-error">
            {error}
          </p>
        )}
      </div>

      <footer className="flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-2 hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer whitespace-nowrap shrink-0"
        >
          <span className="font-body text-label-lg">Cerrar</span>
        </button>
      </footer>
    </DialogShell>
  );
}
