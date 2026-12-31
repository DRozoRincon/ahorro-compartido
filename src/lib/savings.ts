import type { SavingEntry, SavingsState } from '../types';

export const STORAGE_KEY = 'ahorro_compartido_v1';

export const DEFAULT_STATE: SavingsState = {
  goal: 18_000_000,
  entries: [
    { id: '1', person: 'Nubia', description: 'Prima de mitad de año', amount: 3_400_000 },
    { id: '2', person: 'David', description: 'Bono de proyecto', amount: 2_850_000 },
    { id: '3', person: 'Nubia', description: 'Ahorro quincenal', amount: 1_600_000 },
    { id: '4', person: 'David', description: 'Venta bicicleta de ruta', amount: 2_400_000 },
    { id: '5', person: 'Nubia', description: 'Reembolso gastos médicos', amount: 1_200_000 },
  ],
};

function normalizeParticipant(value: unknown): SavingEntry['person'] | null {
  if (value === 'Nubia' || value === 'Sofía') return 'Nubia';
  if (value === 'David' || value === 'Mateo') return 'David';
  return null;
}

function parseEntry(value: unknown): SavingEntry | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Record<string, unknown>;
  const person = normalizeParticipant(candidate.person);
  if (
    typeof candidate.id === 'string' &&
    person !== null &&
    typeof candidate.description === 'string' &&
    typeof candidate.amount === 'number' &&
    Number.isFinite(candidate.amount)
  ) {
    return {
      id: candidate.id,
      person,
      description: candidate.description,
      amount: candidate.amount,
    };
  }
  return null;
}

export function loadSavingsState(): SavingsState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const record = parsed as Record<string, unknown>;
        if (
          typeof record.goal === 'number' &&
          Number.isFinite(record.goal) &&
          record.goal > 0 &&
          Array.isArray(record.entries)
        ) {
          const entries = record.entries
            .map(parseEntry)
            .filter((entry): entry is SavingEntry => entry !== null);
          if (entries.length === record.entries.length) {
            return {
              goal: record.goal,
              entries,
            };
          }
        }
      }
    }
  } catch {
    // Fallback to default in-memory state when storage is unavailable
  }

  return {
    goal: DEFAULT_STATE.goal,
    entries: DEFAULT_STATE.entries.map((entry) => ({ ...entry })),
  };
}

export function saveSavingsState(nextState: SavingsState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}

export function formatCOP(value: number): string {
  const rounded = Math.round(Number(value) || 0);
  return '$ ' + rounded.toLocaleString('es-CO');
}

export function formatPercent(value: number): string {
  return value.toFixed(1).replace('.', ',') + '%';
}

export interface SavingsMetrics {
  total: number;
  nubiaTotal: number;
  davidTotal: number;
  goal: number;
  visualProgress: number;
  remaining: number;
  goalReached: boolean;
  nubiaShare: number;
  davidShare: number;
}

export function calculateMetrics(state: SavingsState): SavingsMetrics {
  let total = 0;
  let nubiaTotal = 0;
  let davidTotal = 0;

  for (const item of state.entries) {
    const amt = Number(item.amount) || 0;
    total += amt;
    if (item.person === 'Nubia') {
      nubiaTotal += amt;
    } else {
      davidTotal += amt;
    }
  }

  const goal = Math.max(1, Number(state.goal) || 1);
  const rawProgress = (total / goal) * 100;
  const visualProgress = Math.min(100, Math.max(0, rawProgress));
  const remaining = Math.max(0, state.goal - total);

  const nubiaShare = total > 0 ? (nubiaTotal / total) * 100 : 0;
  const davidShare = total > 0 ? (davidTotal / total) * 100 : 0;

  return {
    total,
    nubiaTotal,
    davidTotal,
    goal: state.goal,
    visualProgress,
    remaining,
    goalReached: total >= state.goal,
    nubiaShare,
    davidShare,
  };
}
