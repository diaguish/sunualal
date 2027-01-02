import { allocateOldestFirst, outstandingMonths, trackedPeriods } from '@/domain/rent';
import type {
  Expense,
  ID,
  Lease,
  Payment,
  Profile,
  ProfileImage,
  Property,
  Receipt,
  SettlementInput,
  Tenant,
  Unit,
} from '@/types/models';

import { AccountError } from './account-error';
import * as db from './mock';

import { leaseEnding } from '@/domain/lease';

/**
 * Accès aux données fictives en mémoire (`mock.ts`), quand `DATA_SOURCE` vaut `mock`.
 *
 * Les écrans n'importent jamais ce fichier : ils passent par `@/data/api`.
 * `supabase-api.ts` fournit les mêmes fonctions, avec les mêmes signatures.
 */

const delay = <T>(value: T): Promise<T> => new Promise((resolve) => setTimeout(() => resolve(value), 150));

let nextId = 1000;
const newId = (prefix: string) => `${prefix}-${nextId++}`;

// ——— Comptes : simulés, rien n'est vérifié ni enregistré ———
// L'app s'ouvre connectée. Après une déconnexion, tout e-mail et tout mot de passe conviennent,
// et tout code convient sauf `000000`, qui permet de voir l'erreur.

let signedIn = true;
const signInListeners = new Set<(signedIn: boolean) => void>();
const setSignedIn = (value: boolean) => {
  signedIn = value;
  signInListeners.forEach((listener) => listener(value));
};
const checkCode = (code: string) => {
  if (code.trim() === '000000') throw new AccountError('Code incorrect ou expiré. Demandez-en un nouveau.');
};

export const isSignedIn = () => delay(signedIn);

export const onSignInChange = (listener: (signedIn: boolean) => void): (() => void) => {
  signInListeners.add(listener);
  return () => signInListeners.delete(listener);
};

export async function signIn(_email: string, _password: string): Promise<void> {
  await delay(undefined);
  setSignedIn(true);
}

export async function signOut(): Promise<void> {
  await delay(undefined);
  setSignedIn(false);
}

/** Crée un compte. `needsCode` : il reste à saisir le code reçu par e-mail ; sinon on est déjà connecté. */
export const signUp = (_email: string, _password: string): Promise<{ needsCode: boolean }> => delay({ needsCode: true });

/** Confirme l'adresse avec le code reçu par e-mail, puis connecte. */
export async function confirmSignUp(_email: string, code: string): Promise<void> {
  await delay(undefined);
  checkCode(code);
  setSignedIn(true);
}

export const resendSignUpCode = (_email: string): Promise<void> => delay(undefined);

/** Envoie par e-mail un code pour changer de mot de passe. Ne dit pas si le compte existe. */
export const requestPasswordReset = (_email: string): Promise<void> => delay(undefined);

/** Change le mot de passe avec le code reçu par e-mail, puis connecte. */
export async function resetPassword(_email: string, code: string, _password: string): Promise<void> {
  await delay(undefined);
  checkCode(code);
  setSignedIn(true);
}

// ——— Profil du propriétaire ———

export const getProfile = (): Promise<Profile> => delay({ ...db.profile });

/** Enregistre le nom, les numéros et les coordonnées ; `undefined` efface l'ancienne valeur. */
export async function updateProfile(
  input: Pick<Profile, 'fullName' | 'waveNumber' | 'orangeMoneyNumber' | 'address' | 'phone'>,
): Promise<Profile> {
  Object.assign(db.profile, input);
  return getProfile();
}

/** Remplace le logo ou la signature par une image PNG en base64 ; `undefined` la retire. */
export async function setProfileImage(image: ProfileImage, png: string | undefined): Promise<Profile> {
  db.profile[`${image}Url`] = png && `data:image/png;base64,${png}`;
  return getProfile();
}

/** Choisit le modèle ou la couleur des quittances ; ce qui est absent ne change pas. */
export async function setReceiptDesign(design: Pick<Profile, 'receiptStyle' | 'receiptColor'>): Promise<Profile> {
  Object.assign(db.profile, design);
  return getProfile();
}

/** Vide les données fictives jusqu'au prochain démarrage de l'app ; le profil est gardé. */
export async function eraseAllData(): Promise<void> {
  [db.receipts, db.payments, db.expenses, db.leases, db.tenants, db.units, db.properties].forEach((list) => {
    list.length = 0;
  });
  settlements.clear();
  await delay(undefined);
}

// ——— Contexte ———

export const getToday = () => delay(db.MOCK_TODAY);
export const getCurrentPeriod = () => delay(db.MOCK_PERIOD);

// ——— Patrimoine : biens, unités, locataires, baux ———

export const listProperties = (): Promise<Property[]> => delay(db.properties);
export const getProperty = (id: ID): Promise<Property | undefined> => delay(db.properties.find((p) => p.id === id));
export const listUnits = (propertyId?: ID): Promise<Unit[]> =>
  delay(propertyId ? db.units.filter((u) => u.propertyId === propertyId) : db.units);

/** Ajoute des lots à un bien, tous ou aucun. */
export async function createUnits(propertyId: ID, inputs: Omit<Unit, 'id' | 'propertyId'>[]): Promise<Unit[]> {
  const units = inputs.map((input): Unit => ({ ...input, propertyId, id: newId('u') }));
  db.units.push(...units);
  return delay(units);
}

/** Modifie un lot. Un champ présent mais `undefined` (étage, description) est vidé. */
export async function updateUnit(id: ID, changes: Partial<Omit<Unit, 'id' | 'propertyId'>>): Promise<Unit | undefined> {
  const unit = db.units.find((u) => u.id === id);
  if (unit) Object.assign(unit, changes);
  return delay(unit);
}

export const listTenants = (): Promise<Tenant[]> => delay(db.tenants);
export const getTenant = (id: ID): Promise<Tenant | undefined> => delay(db.tenants.find((t) => t.id === id));

export const listLeases = (): Promise<Lease[]> => delay(db.leases);

export async function createProperty(input: Omit<Property, 'id'>, unitLabels: string[], rent = 0): Promise<Property> {
  const property: Property = { ...input, id: newId('p') };
  db.properties.push(property);
  unitLabels.forEach((label) => db.units.push({ id: newId('u'), propertyId: property.id, label, rent }));
  return delay(property);
}

export async function createTenant(input: Omit<Tenant, 'id'>): Promise<Tenant> {
  const tenant: Tenant = { ...input, id: newId('t') };
  db.tenants.push(tenant);
  return delay(tenant);
}

export async function createLease(input: Omit<Lease, 'id'>): Promise<Lease> {
  const lease: Lease = { ...input, id: newId('l') };
  db.leases.push(lease);
  return delay(lease);
}

export async function updateProperty(id: ID, changes: Pick<Property, 'name' | 'address'>): Promise<Property | undefined> {
  const property = db.properties.find((p) => p.id === id);
  if (property) Object.assign(property, changes);
  return delay(property);
}

export async function updateTenant(id: ID, changes: Omit<Tenant, 'id'>): Promise<Tenant | undefined> {
  const tenant = db.tenants.find((t) => t.id === id);
  if (tenant) Object.assign(tenant, changes);
  return delay(tenant);
}

/** Termine un bail : le lot redevient libre, les paiements et les quittances sont gardés. */
export async function endLease(lease: Lease, endedOn: string): Promise<Lease> {
  const stored = db.leases.find((l) => l.id === lease.id && !l.endedOn);
  if (!stored) throw new Error('Bail introuvable ou déjà terminé.');
  return delay(Object.assign(stored, leaseEnding(stored, endedOn)));
}

/** Retire du tableau, sur place, les lignes qui correspondent. */
function removeWhere<T>(list: T[], matches: (item: T) => boolean) {
  for (let i = list.length - 1; i >= 0; i--) if (matches(list[i])) list.splice(i, 1);
}

const hasPayments = (leases: Lease[]) => db.payments.some((p) => leases.some((l) => l.id === p.leaseId));

/** Supprime un locataire et ses baux. `false` : il a des paiements, rien n'est supprimé. */
export async function deleteTenant(id: ID): Promise<boolean> {
  const leases = db.leases.filter((l) => l.tenantId === id);
  if (hasPayments(leases)) return delay(false);
  removeWhere(db.leases, (l) => leases.includes(l));
  removeWhere(db.tenants, (t) => t.id === id);
  return delay(true);
}

/**
 * Supprime un bien, ses lots et leurs baux ; les locataires restent enregistrés.
 * `false` : il a des paiements ou des dépenses, rien n'est supprimé.
 */
export async function deleteProperty(id: ID): Promise<boolean> {
  const units = db.units.filter((u) => u.propertyId === id);
  const leases = db.leases.filter((l) => units.some((u) => u.id === l.unitId));
  if (hasPayments(leases) || db.expenses.some((e) => e.propertyId === id)) return delay(false);
  removeWhere(db.leases, (l) => leases.includes(l));
  removeWhere(db.units, (u) => units.includes(u));
  removeWhere(db.properties, (p) => p.id === id);
  return delay(true);
}

// ——— Argent : paiements, quittances, dépenses ———

export const listPayments = (period?: string): Promise<Payment[]> =>
  delay(period ? db.payments.filter((p) => p.period === period) : db.payments);

export const listReceipts = (): Promise<Receipt[]> => delay(db.receipts);
export const listExpenses = (): Promise<Expense[]> => delay(db.expenses);

export async function createExpense(input: Omit<Expense, 'id'>): Promise<Expense> {
  const expense: Expense = { ...input, id: newId('e') };
  db.expenses.push(expense);
  return delay(expense);
}

const issueReceipt = (payment: Payment): Receipt => {
  const receipt = { id: newId('r'), paymentId: payment.id, number: `Q-${payment.period}-${nextId}`, issuedAt: payment.paidAt };
  db.receipts.push(receipt);
  return receipt;
};

/** Répartit `amount` sur les mois dus du bail, le plus ancien d'abord (voir `allocateOldestFirst`). */
function allocate(leaseId: ID, amount: number) {
  const lease = db.leases.find((l) => l.id === leaseId);
  if (!lease) throw new Error('Bail introuvable.');
  const months = outstandingMonths(lease, db.payments, trackedPeriods(db.payments, db.MOCK_PERIOD));
  const { allocations, excess } = allocateOldestFirst(months, amount);
  if (excess > 0) throw new Error('Le montant dépasse ce que le locataire doit.');
  return allocations;
}

const settlements = new Map<ID, { payments: Payment[]; receipts: Receipt[] }>();

/**
 * Enregistre un règlement confirmé d'un locataire.
 * Il est imputé sur les mois dus les plus anciens d'abord : une ligne de paiement et une quittance par mois touché.
 * Renvoyé avec le même `requestId`, il n'est pas recompté.
 */
export async function recordLeasePayment({
  requestId,
  ...input
}: SettlementInput): Promise<{ payments: Payment[]; receipts: Receipt[] }> {
  const known = settlements.get(requestId);
  if (known) return delay(known);
  const recordedAt = new Date().toISOString();
  const payments = allocate(input.leaseId, input.amount).map(({ period, amount }) => {
    const payment: Payment = { ...input, id: newId('pay'), period, amount, status: 'confirme', recordedAt };
    db.payments.push(payment);
    return payment;
  });
  const settlement = { payments, receipts: payments.map(issueReceipt) };
  settlements.set(requestId, settlement);
  return delay(settlement);
}

/**
 * Confirme un paiement mobile money déclaré par un locataire.
 * Comme tout règlement, il est imputé sur les mois dus les plus anciens d'abord, et donne ses quittances.
 */
export async function confirmPayment(paymentId: ID): Promise<{ payments: Payment[]; receipts: Receipt[] }> {
  const declared = db.payments.find((p) => p.id === paymentId);
  if (!declared || declared.status !== 'a_verifier') return delay({ payments: [], receipts: [] });
  // Retiré le temps de calculer l'imputation, pour qu'il ne compte pas déjà dans les mois dus.
  db.payments.splice(db.payments.indexOf(declared), 1);
  const recordedAt = new Date().toISOString();
  const payments = allocate(declared.leaseId, declared.amount).map(({ period, amount }, i) => {
    // Le premier morceau garde l'identifiant de la déclaration.
    const id = i === 0 ? declared.id : newId('pay');
    const payment: Payment = { ...declared, id, period, amount, status: 'confirme', recordedAt };
    db.payments.push(payment);
    return payment;
  });
  return delay({ payments, receipts: payments.map(issueReceipt) });
}

/**
 * Annule des paiements confirmés d'un même bail, tous ou aucun. Déjà annulés : sans effet.
 * Ils restent visibles avec leur quittance, mais les mois redeviennent dus.
 */
export async function cancelPayments(paymentIds: ID[]): Promise<void> {
  const found = db.payments.filter((p) => paymentIds.includes(p.id) && p.status !== 'a_verifier');
  if (found.length === 0 || found.length !== new Set(paymentIds).size) throw new Error('Paiement introuvable.');
  if (new Set(found.map((p) => p.leaseId)).size > 1) throw new Error('Ces paiements ne concernent pas le même bail.');
  // Remplacés, pas modifiés : les écrans gardent les objets déjà lus.
  for (const p of found) db.payments[db.payments.indexOf(p)] = { ...p, status: 'annule' };
  return delay(undefined);
}
