import { useEffect, useRef, type MouseEvent, type ReactNode } from 'react';

interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy: string;
  ariaDescribedBy?: string;
  role?: 'dialog' | 'alertdialog';
  maxWidthClass?: string;
  children: ReactNode;
}

export function DialogShell({
  open,
  onClose,
  ariaLabelledBy,
  ariaDescribedBy,
  role = 'dialog',
  maxWidthClass = 'max-w-md',
  children,
}: DialogShellProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (open && !dlg.open) {
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const handleBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === dialogRef.current) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      role={role}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      className={`dialog-panel w-[calc(100%-2rem)] ${maxWidthClass} rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg text-light-on-surface shadow-none m-auto`}
    >
      {children}
    </dialog>
  );
}
