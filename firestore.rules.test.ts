/**
 * Phase 0 Security Expectations Suite for Sablon Kaos Conspiracy Firestore Rules.
 * Intended for verification against @firebase/rules-unit-testing when emulator is attached.
 */

export interface SecurityExpectation {
  id: number;
  name: string;
  collectionPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
}

export const DIRTY_DOZEN_EXPECTATIONS: SecurityExpectation[] = [
  {
    id: 1,
    name: 'Unverified admin email spoof on product create',
    collectionPath: 'products/prod-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'spoof-1', email: 'dewaberlin66@gmail.com', email_verified: false },
    payload: { id: 'prod-1', name: 'Kaos Spoof', price: 95000 },
  },
  {
    id: 2,
    name: 'Non-admin privilege escalation on admins collection',
    collectionPath: 'admins/attacker-uid',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'attacker-uid', email: 'attacker@example.com', email_verified: true },
    payload: { uid: 'attacker-uid', email: 'attacker@example.com', role: 'admin', active: true },
  },
  {
    id: 3,
    name: 'Non-admin blanket list on customers PII',
    collectionPath: 'customers',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user-123', email: 'customer@example.com', email_verified: true },
  },
  {
    id: 4,
    name: 'Cross-tenant order PII read',
    collectionPath: 'orders/ORD-001',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'other-user', email: 'other@example.com', email_verified: true },
  },
  {
    id: 5,
    name: 'Shadow field injection on product create',
    collectionPath: 'products/prod-2',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'admin-1', email: 'ayuariindahyani95@gmail.com', email_verified: true },
    payload: { id: 'prod-2', name: 'Kaos Valid', ghostField: 'inject' },
  },
  {
    id: 6,
    name: 'ID poisoning with invalid characters',
    collectionPath: 'products/bad id with spaces!!',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'admin-1', email: 'ayuariindahyani95@gmail.com', email_verified: true },
  },
  {
    id: 7,
    name: 'Client-forged createdAt timestamp',
    collectionPath: 'banners/ban-1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'admin-2', email: 'dewaberlin66@gmail.com', email_verified: true },
    payload: { id: 'ban-1', title: 'Promo', createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 8,
    name: 'Tampering immutable ownerUid on update',
    collectionPath: 'orders/ORD-001',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user-123', email: 'customer@example.com', email_verified: true },
    payload: { ownerUid: 'someone-else' },
  },
  {
    id: 9,
    name: 'Array bounds overflow (>12 images) on product',
    collectionPath: 'products/prod-3',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'admin-3', email: 'iberlin01@guru.smp.belajar.id', email_verified: true },
    payload: { images: new Array(15).fill('https://example.com/img.jpg') },
  },
  {
    id: 10,
    name: 'Oversized description exhaustion (>4000 chars)',
    collectionPath: 'products/prod-4',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'admin-3', email: 'iberlin01@guru.smp.belajar.id', email_verified: true },
    payload: { description: 'A'.repeat(4500) },
  },
  {
    id: 11,
    name: 'Non-admin update on order document',
    collectionPath: 'orders/ORD-001',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    auth: { uid: 'user-123', email: 'customer@example.com', email_verified: true },
    payload: { status: 'Selesai' },
  },
  {
    id: 12,
    name: 'Unauthenticated read of unpublished draft product',
    collectionPath: 'products/prod-draft',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    auth: null,
  },
];
