import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import type { Participant, SavingEntry } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

// Blueprint-synced constraints (from firebase-blueprint.json)
export const MAX_TITLE_LENGTH = 80;
export const MAX_DESCRIPTION_LENGTH = 80;
export const MAX_INVITED_EMAILS = 2;
export const MAX_AMOUNT = 1_000_000_000_000;
export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

export const ALLOWED_EMAILS = [
  'drozorincon@gmail.com',
  'cnubiaortiz18@gmail.com',
] as const;

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ALLOWED_EMAILS as readonly string[]).includes(normalized);
}

export interface GoalDocument {
  id: string;
  title: string;
  targetAmount: number;
  motivationVideoUrl: string;
  ownerId: string;
  memberUids: string[];
  invitedEmails: string[];
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidEmail(email: string): boolean {
  const normalized = normalizeEmail(email);
  return (
    normalized.length >= 3 &&
    normalized.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)
  );
}

export async function createSharedGoal(params: {
  uid: string;
  creatorEmail?: string | null;
  title: string;
  targetAmount: number;
  seedEntries?: Array<{
    person: Participant;
    description: string;
    amount: number;
  }>;
}): Promise<string> {
  const safeTitle = params.title.trim().slice(0, MAX_TITLE_LENGTH) || 'Casa';
  const safeTarget = Math.min(MAX_AMOUNT, Math.max(1, Math.round(params.targetAmount)));
  const goalRef = doc(collection(db, 'goals'));
  const path = `goals/${goalRef.id}`;

  const creatorNormalized = params.creatorEmail ? normalizeEmail(params.creatorEmail) : null;
  const defaultInvited = creatorNormalized
    ? ALLOWED_EMAILS.filter((email) => email !== creatorNormalized)
    : [];

  try {
    await setDoc(goalRef, {
      title: safeTitle,
      targetAmount: safeTarget,
      ownerId: params.uid,
      memberUids: [params.uid],
      invitedEmails: defaultInvited,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  if (params.seedEntries && params.seedEntries.length > 0) {
    const entriesPath = `goals/${goalRef.id}/entries`;
    try {
      const batch = writeBatch(db);
      // Strictly cap seeding batch to <= 10 documents
      for (const entry of params.seedEntries.slice(0, 10)) {
        const desc = entry.description.trim().slice(0, MAX_DESCRIPTION_LENGTH);
        const amt = Math.min(MAX_AMOUNT, Math.max(1, Math.round(entry.amount)));
        if (!desc || !Number.isFinite(amt) || amt <= 0) continue;

        const entryRef = doc(collection(db, 'goals', goalRef.id, 'entries'));
        batch.set(entryRef, {
          person: entry.person,
          description: desc,
          amount: amt,
          createdBy: params.uid,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, entriesPath);
    }
  }

  return goalRef.id;
}

export async function updateGoalSettings(
  goalId: string,
  payload: {
    targetAmount: number;
    motivationVideoUrl: string;
  }
): Promise<void> {
  if (!ID_PATTERN.test(goalId)) {
    throw new Error('Identificador de meta inválido.');
  }
  const safeTarget = Math.min(
    MAX_AMOUNT,
    Math.max(1, Math.round(payload.targetAmount))
  );
  const safeVideoUrl = payload.motivationVideoUrl.trim().slice(0, 200);
  const path = `goals/${goalId}`;
  try {
    await updateDoc(doc(db, 'goals', goalId), {
      targetAmount: safeTarget,
      motivationVideoUrl: safeVideoUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGoalInvites(
  goalId: string,
  invitedEmails: string[]
): Promise<void> {
  if (!ID_PATTERN.test(goalId)) {
    throw new Error('Identificador de meta inválido.');
  }
  const cleaned = Array.from(
    new Set(
      invitedEmails
        .map(normalizeEmail)
        .filter((email) => isValidEmail(email) && isAllowedEmail(email))
    )
  ).slice(0, MAX_INVITED_EMAILS);

  const path = `goals/${goalId}`;
  try {
    await updateDoc(doc(db, 'goals', goalId), {
      invitedEmails: cleaned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function acceptGoalInvite(
  goalId: string,
  uid: string
): Promise<void> {
  if (!ID_PATTERN.test(goalId) || !ID_PATTERN.test(uid)) {
    throw new Error('Identificador inválido.');
  }
  const path = `goals/${goalId}`;
  try {
    await updateDoc(doc(db, 'goals', goalId), {
      memberUids: arrayUnion(uid),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addSavingEntry(
  goalId: string,
  uid: string,
  payload: {
    person: Participant;
    description: string;
    amount: number;
  }
): Promise<void> {
  if (!ID_PATTERN.test(goalId)) {
    throw new Error('Identificador de meta inválido.');
  }
  const safeDesc = payload.description.trim().slice(0, MAX_DESCRIPTION_LENGTH);
  const safeAmount = Math.min(MAX_AMOUNT, Math.max(1, Math.round(payload.amount)));
  if (!safeDesc || !Number.isFinite(safeAmount) || safeAmount <= 0) {
    throw new Error('Completa la descripción y un monto válido mayor a cero.');
  }

  const path = `goals/${goalId}/entries`;
  try {
    await addDoc(collection(db, 'goals', goalId, 'entries'), {
      person: payload.person,
      description: safeDesc,
      amount: safeAmount,
      createdBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteSavingEntry(
  goalId: string,
  entryId: string
): Promise<void> {
  if (!ID_PATTERN.test(goalId) || !ID_PATTERN.test(entryId)) {
    throw new Error('Identificador inválido.');
  }
  const path = `goals/${goalId}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'goals', goalId, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function mapEntryDoc(
  id: string,
  data: Record<string, unknown>
): SavingEntry | null {
  const person = data.person;
  const description = data.description;
  const amount = data.amount;

  if (
    (person === 'Nubia' || person === 'David') &&
    typeof description === 'string' &&
    typeof amount === 'number' &&
    Number.isFinite(amount)
  ) {
    return { id, person, description, amount };
  }
  return null;
}

export function mapGoalDoc(
  id: string,
  data: Record<string, unknown>
): GoalDocument | null {
  if (
    typeof data.title === 'string' &&
    typeof data.targetAmount === 'number' &&
    Number.isFinite(data.targetAmount) &&
    typeof data.ownerId === 'string' &&
    Array.isArray(data.memberUids) &&
    Array.isArray(data.invitedEmails)
  ) {
    return {
      id,
      title: data.title,
      targetAmount: data.targetAmount,
      motivationVideoUrl:
        typeof data.motivationVideoUrl === 'string'
          ? data.motivationVideoUrl
          : '',
      ownerId: data.ownerId,
      memberUids: data.memberUids.filter(
        (item): item is string => typeof item === 'string'
      ),
      invitedEmails: data.invitedEmails.filter(
        (item): item is string => typeof item === 'string'
      ),
    };
  }
  return null;
}
