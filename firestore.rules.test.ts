/**
 * Security Rules TDD Specification for Ahorro compartido (Nubia y David).
 * Run with @firebase/rules-unit-testing against a local Firestore emulator.
 */

export const dirtyDozenCases = [
  {
    name: '1. Unauthenticated read on /goals/goal-1',
    operation: 'get',
    path: 'goals/goal-1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unverified email write on /goals/goal-2',
    operation: 'create',
    path: 'goals/goal-2',
    auth: { uid: 'nubia-1', token: { email: 'nubia@example.com', email_verified: false } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Owner spoofing on create (/goals/goal-3)',
    operation: 'create',
    path: 'goals/goal-3',
    auth: { uid: 'alice', token: { email: 'alice@example.com', email_verified: true } },
    payload: { ownerId: 'bob', memberUids: ['alice'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection on goal create',
    operation: 'create',
    path: 'goals/goal-4',
    auth: { uid: 'nubia-1', token: { email: 'nubia@example.com', email_verified: true } },
    payload: { isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Client timestamp forgery on goal create',
    operation: 'create',
    path: 'goals/goal-5',
    auth: { uid: 'nubia-1', token: { email: 'nubia@example.com', email_verified: true } },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Non-member entry list scraping',
    operation: 'list',
    path: 'goals/goal-1/entries',
    auth: { uid: 'eve', token: { email: 'eve@example.com', email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Orphan entry creation without parent goal',
    operation: 'create',
    path: 'goals/missing-goal/entries/e1',
    auth: { uid: 'nubia-1', token: { email: 'nubia@example.com', email_verified: true } },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Invalid person enum in entry',
    operation: 'create',
    path: 'goals/goal-1/entries/e2',
    payload: { person: 'Carlos', description: 'Test', amount: 1000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Negative amount value poisoning',
    operation: 'create',
    path: 'goals/goal-1/entries/e3',
    payload: { person: 'Nubia', description: 'Test', amount: -50000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Oversized description attack (> 80 chars)',
    operation: 'create',
    path: 'goals/goal-1/entries/e4',
    payload: { person: 'David', description: 'a'.repeat(500), amount: 50000 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. ID poisoning attack with invalid characters',
    operation: 'create',
    path: 'goals/goal-1/entries/bad id with spaces!$',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unauthorized self-join by non-invited user',
    operation: 'update',
    path: 'goals/goal-1',
    auth: { uid: 'eve', token: { email: 'eve@example.com', email_verified: true } },
    payload: { memberUids: ['nubia-1', 'eve'] },
    expected: 'PERMISSION_DENIED',
  },
] as const;
