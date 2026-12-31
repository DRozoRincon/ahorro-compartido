/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import { Plus, SlidersHorizontal } from 'lucide-react';
import { AddSavingModal } from './components/AddSavingModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { useFirebaseAuth } from './components/FirebaseAuthGate';
import { GoalModal } from './components/GoalModal';
import { HistoryTable } from './components/HistoryTable';
import { ParticipantCard } from './components/ParticipantCard';
import { ShareGoalModal } from './components/ShareGoalModal';
import { SummaryCard } from './components/SummaryCard';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  acceptGoalInvite,
  addSavingEntry,
  createSharedGoal,
  deleteSavingEntry,
  isAllowedEmail,
  mapEntryDoc,
  mapGoalDoc,
  updateGoalInvites,
  updateGoalSettings,
  type GoalDocument,
} from './lib/firestoreSavings';
import {
  calculateMetrics,
  DEFAULT_STATE,
  loadSavingsState,
  STORAGE_KEY,
} from './lib/savings';
import type { Participant, SavingEntry } from './types';

function readLegacyLocalState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return loadSavingsState();
  } catch {
    return null;
  }
}

export default function App() {
  const { authReady, user, authBusy, authError, signInWithGoogle, signOutUser } =
    useFirebaseAuth();

  const [memberGoals, setMemberGoals] = useState<GoalDocument[]>([]);
  const [invitedGoals, setInvitedGoals] = useState<GoalDocument[]>([]);
  const [goalsLoaded, setGoalsLoaded] = useState(false);

  const [entries, setEntries] = useState<SavingEntry[]>([]);
  const [entriesLoaded, setEntriesLoaded] = useState(false);

  const [pulseKey, setPulseKey] = useState(0);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [pendingDeleteEntry, setPendingDeleteEntry] =
    useState<SavingEntry | null>(null);
  const [setupBusy, setSetupBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);
  const [includeSampleEntries, setIncludeSampleEntries] = useState(true);

  if (fatalError) {
    throw fatalError;
  }

  const uid = user?.uid ?? null;
  const userEmail = user?.email ? user.email.toLowerCase() : null;
  const emailVerified = user?.emailVerified ?? false;
  const isAuthorized = Boolean(uid && emailVerified && isAllowedEmail(userEmail));

  // Listen to goals where the current user is a member
  useEffect(() => {
    if (!authReady || !uid || !isAuthorized) {
      setMemberGoals([]);
      setGoalsLoaded(false);
      return;
    }

    const goalsRef = collection(db, 'goals');
    const q = query(
      goalsRef,
      where('memberUids', 'array-contains', uid),
      limit(10)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs
          .map((docSnap) => mapGoalDoc(docSnap.id, docSnap.data()))
          .filter((item): item is GoalDocument => item !== null);
        setMemberGoals(docs);
        setGoalsLoaded(true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'goals');
        } catch (wrapped) {
          setFatalError(
            wrapped instanceof Error ? wrapped : new Error(String(wrapped))
          );
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, isAuthorized]);

  // Listen to goals where the current user's verified email is invited
  useEffect(() => {
    if (!authReady || !uid || !isAuthorized || !userEmail) {
      setInvitedGoals([]);
      return;
    }

    const goalsRef = collection(db, 'goals');
    const q = query(
      goalsRef,
      where('invitedEmails', 'array-contains', userEmail),
      limit(10)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs
          .map((docSnap) => mapGoalDoc(docSnap.id, docSnap.data()))
          .filter((item): item is GoalDocument => item !== null);
        setInvitedGoals(docs);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, 'goals');
        } catch (wrapped) {
          setFatalError(
            wrapped instanceof Error ? wrapped : new Error(String(wrapped))
          );
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, isAuthorized, userEmail]);

  const activeGoal = memberGoals[0] ?? null;
  const activeGoalId = activeGoal?.id ?? null;

  const pendingInvites = useMemo(() => {
    if (!uid) return [];
    return invitedGoals.filter((goal) => !goal.memberUids.includes(uid));
  }, [invitedGoals, uid]);

  // Listen to entries of the active goal in real time
  useEffect(() => {
    if (!authReady || !uid || !isAuthorized || !activeGoalId) {
      setEntries([]);
      setEntriesLoaded(false);
      return;
    }

    const entriesPath = `goals/${activeGoalId}/entries`;
    const q = query(
      collection(db, entriesPath),
      orderBy('createdAt', 'desc'),
      limit(200)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const parsed = snapshot.docs
          .map((docSnap) => mapEntryDoc(docSnap.id, docSnap.data()))
          .filter((item): item is SavingEntry => item !== null);
        setEntries(parsed);
        setEntriesLoaded(true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, entriesPath);
        } catch (wrapped) {
          setFatalError(
            wrapped instanceof Error ? wrapped : new Error(String(wrapped))
          );
        }
      }
    );

    return unsubscribe;
  }, [authReady, uid, isAuthorized, activeGoalId]);

  const metrics = useMemo(
    () =>
      calculateMetrics({
        goal: activeGoal?.targetAmount ?? DEFAULT_STATE.goal,
        entries,
      }),
    [activeGoal?.targetAmount, entries]
  );

  const legacyLocalState = useMemo(() => {
    if (!user || activeGoal) return null;
    return readLegacyLocalState();
  }, [user, activeGoal]);

  const handleCreateGoal = async (importLocal: boolean) => {
    if (!uid) return;
    setSetupBusy(true);
    setActionError(null);
    try {
      const source = importLocal
        ? legacyLocalState
        : includeSampleEntries
          ? DEFAULT_STATE
          : null;

      await createSharedGoal({
        uid,
        creatorEmail: userEmail,
        title: 'Casa',
        targetAmount: source?.goal ?? DEFAULT_STATE.goal,
        seedEntries: source?.entries,
      });
    } catch (error) {
      setFatalError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSetupBusy(false);
    }
  };

  const handleJoinGoal = async (goalId: string) => {
    if (!uid) return;
    setSetupBusy(true);
    setActionError(null);
    try {
      await acceptGoalInvite(goalId, uid);
    } catch (error) {
      setFatalError(error instanceof Error ? error : new Error(String(error)));
    } finally {
      setSetupBusy(false);
    }
  };

  const handleAddSaving = (payload: {
    person: Participant;
    description: string;
    amount: number;
  }) => {
    if (!activeGoalId || !uid) return;
    setActionError(null);
    void addSavingEntry(activeGoalId, uid, payload)
      .then(() => {
        setPulseKey((prev) => prev + 1);
      })
      .catch((error: unknown) => {
        setFatalError(
          error instanceof Error ? error : new Error(String(error))
        );
      });
  };

  const handleUpdateGoal = (payload: {
    targetAmount: number;
    motivationVideoUrl: string;
  }) => {
    if (!activeGoalId) return;
    setActionError(null);
    void updateGoalSettings(activeGoalId, payload)
      .then(() => {
        setPulseKey((prev) => prev + 1);
      })
      .catch((error: unknown) => {
        setFatalError(
          error instanceof Error ? error : new Error(String(error))
        );
      });
  };

  const handleConfirmDelete = () => {
    if (!activeGoalId || !pendingDeleteEntry) return;
    const entryId = pendingDeleteEntry.id;
    setPendingDeleteEntry(null);
    setActionError(null);
    void deleteSavingEntry(activeGoalId, entryId)
      .then(() => {
        setPulseKey((prev) => prev + 1);
      })
      .catch((error: unknown) => {
        setFatalError(
          error instanceof Error ? error : new Error(String(error))
        );
      });
  };

  const handleSaveInvites = async (nextEmails: string[]) => {
    if (!activeGoalId) return;
    await updateGoalInvites(activeGoalId, nextEmails);
  };

  // Loading state while auth or initial goals load
  if (!authReady || (user && isAuthorized && !goalsLoaded)) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center px-page-margin py-gutter-lg sm:py-gutter-xl">
        <main className="w-full max-w-[720px] flex flex-col gap-section">
          <div className="h-14 w-64 rounded-md bg-light-surface-container-low animate-pulse" />
          <div className="h-48 w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="h-36 rounded-md border border-light-outline-variant bg-light-surface-container-lowest animate-pulse" />
            <div className="h-36 rounded-md border border-light-outline-variant bg-light-surface-container-lowest animate-pulse" />
          </div>
        </main>
      </div>
    );
  }

  // Signed-in user who is NOT in the authorized allowlist
  if (user && !isAuthorized) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center px-page-margin py-gutter-xl">
        <main className="w-full max-w-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-title-md text-light-on-surface">
              Acceso restringido
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Sesión iniciada como {user.email}
            </p>
          </div>

          <p className="font-body text-body-md text-light-on-surface-variant">
            Esta aplicación solo está autorizada para las cuentas de Google de Nubia y David. Inicia sesión con una cuenta autorizada.
          </p>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signOutUser()}
            className="w-full inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2.5 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container cursor-pointer disabled:opacity-60"
          >
            <span className="font-body text-label-lg">Cerrar sesión</span>
          </button>
        </main>
      </div>
    );
  }

  // Signed-out screen
  if (!user) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center px-page-margin py-gutter-xl">
        <main className="w-full max-w-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Ahorro compartido
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Nubia y David · Casa
            </p>
          </div>

          <p className="font-body text-body-md text-light-on-surface-variant">
            Inicia sesión con tu cuenta de Google para sincronizar la meta y el historial de ahorros en tiempo real entre todos tus dispositivos.
          </p>

          {authError && (
            <p role="alert" className="font-body text-body-sm text-light-error">
              {authError}
            </p>
          )}

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="w-full inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2.5 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
          >
            <span className="font-body text-label-lg">
              {authBusy ? 'Conectando...' : 'Continuar con Google'}
            </span>
          </button>
        </main>
      </div>
    );
  }

  // Signed-in user with no goal yet (first-time setup or pending invite)
  if (!activeGoal) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center px-page-margin py-gutter-lg sm:py-gutter-xl">
        <main className="w-full max-w-[720px] flex flex-col gap-section">
          <header className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-0.5">
              <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                Ahorro compartido
              </h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Nubia y David · {user.email} ·{' '}
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="underline hover:text-light-on-surface cursor-pointer"
                >
                  Cerrar sesión
                </button>
              </p>
            </div>
          </header>

          {pendingInvites.length > 0 && (
            <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
              <div>
                <h2 className="font-headline text-title-md text-light-on-surface">
                  Tienes una meta compartida pendiente
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                  Únete para ver y registrar ahorros junto con tu pareja en tiempo real.
                </p>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                {pendingInvites.map((invite) => (
                  <div
                    key={invite.id}
                    className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-surface-container"
                  >
                    <span className="font-headline text-title-md text-light-on-surface">
                      {invite.title}
                    </span>
                    <button
                      type="button"
                      disabled={setupBusy}
                      onClick={() => void handleJoinGoal(invite.id)}
                      className="inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2 hover:bg-light-primary-container transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60"
                    >
                      <span className="font-body text-label-lg">
                        Unirme a esta meta
                      </span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-headline text-title-md text-light-on-surface">
                Crea tu meta en la nube
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Aún no tienes una meta guardada en Firebase. Créala ahora para acceder desde cualquier dispositivo.
              </p>
            </div>

            {legacyLocalState ? (
              <div className="flex flex-wrap items-center gap-gutter-sm">
                <button
                  type="button"
                  disabled={setupBusy}
                  onClick={() => void handleCreateGoal(true)}
                  className="inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2.5 hover:bg-light-primary-container transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60"
                >
                  <span className="font-body text-label-lg">
                    {setupBusy
                      ? 'Creando...'
                      : 'Importar datos guardados en este dispositivo'}
                  </span>
                </button>
                <button
                  type="button"
                  disabled={setupBusy}
                  onClick={() => void handleCreateGoal(false)}
                  className="inline-flex items-center justify-center rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface px-gutter-md py-2.5 hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60"
                >
                  <span className="font-body text-label-lg">Empezar nueva</span>
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                <label className="inline-flex items-center gap-gutter-sm font-body text-body-md text-light-on-surface cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeSampleEntries}
                    onChange={(event) =>
                      setIncludeSampleEntries(event.target.checked)
                    }
                    className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                  />
                  <span>Incluir los 5 registros de ejemplo para Nubia y David</span>
                </label>

                <div>
                  <button
                    type="button"
                    disabled={setupBusy}
                    onClick={() => void handleCreateGoal(false)}
                    className="inline-flex items-center justify-center rounded bg-light-primary text-light-on-primary px-gutter-md py-2.5 hover:bg-light-primary-container transition-colors duration-state-change ease-state-change cursor-pointer disabled:opacity-60"
                  >
                    <span className="font-body text-label-lg">
                      {setupBusy ? 'Creando...' : 'Crear meta compartida'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full flex flex-col items-center px-page-margin py-gutter-lg sm:py-gutter-xl">
      <main className="w-full max-w-[720px] flex flex-col gap-section">
        <header className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-0.5">
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              Ahorro compartido
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Nubia y David · {activeGoal.title === 'Cuota inicial apartamento' ? 'Casa' : activeGoal.title}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {user.email}
              <span aria-hidden="true"> · </span>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="hover:text-light-on-surface underline-offset-2 hover:underline cursor-pointer"
              >
                Compartir
              </button>
              <span aria-hidden="true"> · </span>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="hover:text-light-on-surface underline-offset-2 hover:underline cursor-pointer"
              >
                Cerrar sesión
              </button>
            </p>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setIsGoalModalOpen(true)}
              className="inline-flex items-center justify-center gap-gutter-xs rounded px-gutter-sm py-2.5 text-light-on-surface-variant transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low hover:text-light-on-surface cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
            >
              <SlidersHorizontal
                className="w-[18px] h-[18px]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span className="font-body text-label-lg">Configurar meta</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="inline-flex items-center justify-center gap-gutter-sm rounded bg-light-primary text-light-on-primary px-gutter-md py-2.5 transition-colors duration-state-change ease-state-change hover:bg-light-primary-container cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2"
            >
              <Plus
                className="w-[18px] h-[18px]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span className="font-body text-label-lg">Agregar ahorro</span>
            </button>
          </div>
        </header>

        {actionError && (
          <p role="alert" className="font-body text-body-sm text-light-error">
            {actionError}
          </p>
        )}

        <SummaryCard
          total={metrics.total}
          goal={metrics.goal}
          remaining={metrics.remaining}
          visualProgress={metrics.visualProgress}
          goalReached={metrics.goalReached}
          motivationVideoUrl={activeGoal.motivationVideoUrl}
          pulseKey={pulseKey}
        />

        <section
          aria-labelledby="participantes-heading"
          className="flex flex-col gap-gutter-sm"
        >
          <h2
            id="participantes-heading"
            className="font-headline text-title-md text-light-on-surface"
          >
            Participación individual
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 items-stretch gap-gutter-md">
            <ParticipantCard
              name="Nubia"
              total={metrics.nubiaTotal}
              sharePercent={metrics.nubiaShare}
              pulseKey={pulseKey}
            />
            <ParticipantCard
              name="David"
              total={metrics.davidTotal}
              sharePercent={metrics.davidShare}
              pulseKey={pulseKey}
            />
          </div>
        </section>

        {!entriesLoaded ? (
          <div className="h-44 w-full rounded-md border border-light-outline-variant bg-light-surface-container-lowest animate-pulse" />
        ) : (
          <HistoryTable
            entries={entries}
            onRequestDelete={setPendingDeleteEntry}
          />
        )}
      </main>

      <AddSavingModal
        open={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddSaving}
      />

      <GoalModal
        open={isGoalModalOpen}
        currentGoal={activeGoal.targetAmount}
        currentVideoUrl={activeGoal.motivationVideoUrl}
        onClose={() => setIsGoalModalOpen(false)}
        onSubmit={handleUpdateGoal}
      />

      <ShareGoalModal
        open={isShareModalOpen}
        isOwner={activeGoal.ownerId === user.uid}
        userEmail={user.email}
        invitedEmails={activeGoal.invitedEmails}
        onClose={() => setIsShareModalOpen(false)}
        onSaveInvites={handleSaveInvites}
      />

      <DeleteConfirmModal
        entry={pendingDeleteEntry}
        onClose={() => setPendingDeleteEntry(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
