export type Participant = 'Nubia' | 'David';

export interface SavingEntry {
  id: string;
  person: Participant;
  description: string;
  amount: number;
}

export interface SavingsState {
  goal: number;
  entries: SavingEntry[];
}
