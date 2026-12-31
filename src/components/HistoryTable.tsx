import { Trash2 } from 'lucide-react';
import { formatCOP } from '../lib/savings';
import type { SavingEntry } from '../types';

interface HistoryTableProps {
  entries: SavingEntry[];
  onRequestDelete: (entry: SavingEntry) => void;
}

export function HistoryTable({ entries, onRequestDelete }: HistoryTableProps) {
  const countLabel =
    entries.length === 1 ? '1 registro' : `${entries.length} registros`;

  return (
    <section
      aria-labelledby="historial-heading"
      className="flex flex-col gap-gutter-sm"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2
          id="historial-heading"
          className="font-headline text-title-md text-light-on-surface"
        >
          Historial
        </h2>
        <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
          {countLabel}
        </span>
      </div>

      <div className="w-full overflow-x-auto rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
              <th
                scope="col"
                className="px-gutter-md py-2.5 font-body text-label-sm text-light-on-surface-variant"
              >
                Persona
              </th>
              <th
                scope="col"
                className="px-gutter-md py-2.5 font-body text-label-sm text-light-on-surface-variant"
              >
                Descripción
              </th>
              <th
                scope="col"
                className="px-gutter-md py-2.5 text-right font-body text-label-sm text-light-on-surface-variant"
              >
                Monto
              </th>
              <th
                scope="col"
                className="px-gutter-sm py-2.5 w-10 text-right font-body text-label-sm text-light-on-surface-variant"
              >
                <span className="sr-only">Acción</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-surface-container">
            {entries.map((entry) => {
              const isNubia = entry.person === 'Nubia';
              const badgeClass = isNubia
                ? 'bg-light-primary-soft text-light-on-primary-soft'
                : 'bg-light-secondary-soft text-light-on-secondary-soft';

              return (
                <tr
                  key={entry.id}
                  className="hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change"
                >
                  <td className="px-gutter-md py-3 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-body text-label-sm ${badgeClass}`}
                    >
                      {entry.person}
                    </span>
                  </td>
                  <td className="px-gutter-md py-3 font-body text-body-md text-light-on-surface">
                    {entry.description}
                  </td>
                  <td className="px-gutter-md py-3 text-right font-headline text-label-lg text-light-on-surface tabular-nums whitespace-nowrap">
                    {formatCOP(entry.amount)}
                  </td>
                  <td className="px-gutter-sm py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onRequestDelete(entry)}
                      aria-label={`Eliminar ahorro de ${entry.person}: ${entry.description}`}
                      className="inline-flex items-center justify-center rounded p-1.5 text-light-on-surface-variant hover:bg-light-error-container hover:text-light-on-error-container transition-colors duration-state-change ease-state-change cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-error"
                    >
                      <Trash2 className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {entries.length === 0 && (
          <div className="px-gutter-lg py-gutter-xl text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">
              Aún no hay ahorros registrados. Usa &quot;Agregar ahorro&quot; para comenzar.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
