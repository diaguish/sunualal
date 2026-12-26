import type { ID, Intervention, Lease, Payment, Property, Receipt, Tenant, Unit, Expense } from '@/types/models';

import { getSupabase } from './supabase';

/**
 * Accès à la base Supabase, quand `DATA_SOURCE` vaut `supabase`.
 *
 * Les écrans n'importent jamais ce fichier : ils passent par `@/data/api`.
 * Mêmes fonctions et mêmes signatures que `mock-api.ts` (vérifié par `api.ts`).
 *
 * Les colonnes sont en snake_case dans la base (voir `supabase/migrations/`) :
 * les `select` les renomment en camelCase (`propertyId:property_id`), les écritures font l'inverse.
 * Chaque requête ne voit que les lignes du propriétaire connecté (règles RLS).
 */

const db = () => getSupabase();

/** Arrête l'appel si Supabase répond une erreur ; sinon renvoie les lignes, sans les champs vides. */
function rows<T>({ data, error }: { data: unknown; error: { message: string } | null }): T[] {
  if (error) throw new Error(`Supabase : ${error.message}`);
  return ((data as Record<string, unknown>[] | null) ?? []).map(withoutNulls) as T[];
}

const one = <T>(result: { data: unknown; error: { message: string } | null }): T => rows<T>({ ...result, data: [result.data] })[0];
const maybeOne = <T>(result: { data: unknown; error: { message: string } | null }): T | undefined =>
  result.data ? one<T>(result) : rows<T>({ ...result, data: [] })[0];

/** La base renvoie `null` pour un champ vide ; les modèles l'attendent absent (`floor?`, `unitId?`…). */
function withoutNulls(row: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(row).filter(([, value]) => value !== null));
}

const COLUMNS = {
  properties: 'id, name, type, address',
  units: 'id, propertyId:property_id, label, floor, description, rent',
  tenants: 'id, fullName:full_name, phone',
  leases: 'id, unitId:unit_id, tenantId:tenant_id, rent, dueDay:due_day, startDate:start_date, endDate:end_date',
  payments: 'id, leaseId:lease_id, period, amount, method, reference, status, paidAt:paid_at',
  receipts: 'id, paymentId:payment_id, number, issuedAt:issued_at',
  expenses: 'id, propertyId:property_id, unitId:unit_id, label, category, amount, date',
  interventions:
    'id, propertyId:property_id, unitId:unit_id, label, reportedByTenantId:reported_by_tenant_id, reportedAt:reported_at, estimatedCost:estimated_cost, status',
} as const;

// ——— Connexion ———

export async function isSignedIn(): Promise<boolean> {
  const { data } = await db().auth.getSession();
  return !!data.session;
}

/** Prévient à chaque connexion ou déconnexion ; renvoie de quoi arrêter l'écoute. */
export function onSignInChange(listener: (signedIn: boolean) => void): () => void {
  const { data } = db().auth.onAuthStateChange((_event, session) => listener(!!session));
  return () => data.subscription.unsubscribe();
}

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await db().auth.signInWithPassword({ email: email.trim(), password });
  if (error) {
    throw new Error(error.code === 'invalid_credentials' ? 'E-mail ou mot de passe incorrect.' : `Connexion impossible : ${error.message}`);
  }
}

export async function signOut(): Promise<void> {
  await db().auth.signOut();
}

// ——— Contexte : la vraie date du jour ———

/** Date du jour sur le téléphone, au format `YYYY-MM-DD`. */
function localToday() {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export const getToday = async () => localToday();
export const getCurrentPeriod = async () => localToday().slice(0, 7);

// ——— Patrimoine : biens, unités, locataires, baux ———

export const listProperties = async (): Promise<Property[]> =>
  rows(await db().from('properties').select(COLUMNS.properties).order('name'));

export const getProperty = async (id: ID): Promise<Property | undefined> =>
  maybeOne(await db().from('properties').select(COLUMNS.properties).eq('id', id).maybeSingle());

export async function listUnits(propertyId?: ID): Promise<Unit[]> {
  const query = db().from('units').select(COLUMNS.units).order('label');
  return rows(await (propertyId ? query.eq('property_id', propertyId) : query));
}

export const createUnit = async (input: Omit<Unit, 'id'>): Promise<Unit> =>
  one(
    await db()
      .from('units')
      .insert({
        property_id: input.propertyId,
        label: input.label,
        floor: input.floor,
        description: input.description,
        rent: input.rent,
      })
      .select(COLUMNS.units)
      .single(),
  );

/** Modifie un lot : son nom, son étage, ses pièces ou son loyer de référence. */
export async function updateUnit(id: ID, changes: Partial<Omit<Unit, 'id' | 'propertyId'>>): Promise<Unit | undefined> {
  // Un champ présent mais `undefined` doit être vidé : `undefined` disparaîtrait de l'envoi, la base attend `null`.
  const values = Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, value ?? null]));
  return maybeOne(await db().from('units').update(values).eq('id', id).select(COLUMNS.units).maybeSingle());
}

export const listTenants = async (): Promise<Tenant[]> =>
  rows(await db().from('tenants').select(COLUMNS.tenants).order('full_name'));

export const getTenant = async (id: ID): Promise<Tenant | undefined> =>
  maybeOne(await db().from('tenants').select(COLUMNS.tenants).eq('id', id).maybeSingle());

export const listLeases = async (): Promise<Lease[]> =>
  rows(await db().from('leases').select(COLUMNS.leases).order('start_date'));

/** Crée le bien puis ses lots (deux envois : si le second échoue, le bien existe sans ses lots). */
export async function createProperty(input: Omit<Property, 'id'>, unitLabels: string[], rent = 0): Promise<Property> {
  const property = one<Property>(
    await db().from('properties').insert({ name: input.name, type: input.type, address: input.address }).select(COLUMNS.properties).single(),
  );
  if (unitLabels.length > 0) {
    rows(await db().from('units').insert(unitLabels.map((label) => ({ property_id: property.id, label, rent }))));
  }
  return property;
}

export const createTenant = async (input: Omit<Tenant, 'id'>): Promise<Tenant> =>
  one(await db().from('tenants').insert({ full_name: input.fullName, phone: input.phone }).select(COLUMNS.tenants).single());

export const createLease = async (input: Omit<Lease, 'id'>): Promise<Lease> =>
  one(
    await db()
      .from('leases')
      .insert({
        unit_id: input.unitId,
        tenant_id: input.tenantId,
        rent: input.rent,
        due_day: input.dueDay,
        start_date: input.startDate,
        end_date: input.endDate,
      })
      .select(COLUMNS.leases)
      .single(),
  );

// ——— Argent : paiements, quittances, dépenses ———

export async function listPayments(period?: string): Promise<Payment[]> {
  const query = db().from('payments').select(COLUMNS.payments).order('period').order('paid_at');
  return rows(await (period ? query.eq('period', period) : query));
}

export const listReceipts = async (): Promise<Receipt[]> =>
  rows(await db().from('receipts').select(COLUMNS.receipts).order('number'));

export const listExpenses = async (): Promise<Expense[]> =>
  rows(await db().from('expenses').select(COLUMNS.expenses).order('date'));

export const createExpense = async (input: Omit<Expense, 'id'>): Promise<Expense> =>
  one(
    await db()
      .from('expenses')
      .insert({
        property_id: input.propertyId,
        unit_id: input.unitId ?? null,
        label: input.label,
        category: input.category,
        amount: input.amount,
        date: input.date,
      })
      .select(COLUMNS.expenses)
      .single(),
  );

// ——— Travaux : interventions ———

export const listInterventions = async (): Promise<Intervention[]> =>
  rows(await db().from('interventions').select(COLUMNS.interventions).order('reported_at'));

/** Marque une intervention comme terminée. */
export const completeIntervention = async (id: ID): Promise<Intervention | undefined> =>
  maybeOne(await db().from('interventions').update({ status: 'termine' }).eq('id', id).select(COLUMNS.interventions).maybeSingle());

// ——— Encaissements : pas encore branchés ———
// Un règlement touche plusieurs mois et crée leurs quittances : il faut l'enregistrer en une fois
// (tout ou rien) avec une numérotation de quittances sans doublon. Ce sera une fonction de la base,
// dans une prochaine PR. D'ici là, ces actions refusent avec un message clair.

const notYet = (): never => {
  throw new Error("L'encaissement n'est pas encore disponible avec la base Supabase. Repassez en données fictives pour le tester.");
};

/** @deprecated Voir `mock-api.ts`. */
export async function recordPayment(_input: Omit<Payment, 'id'>): Promise<{ payment: Payment; receipt?: Receipt }> {
  return notYet();
}

export async function recordLeasePayment(
  _input: Omit<Payment, 'id' | 'period' | 'status'>,
): Promise<{ payments: Payment[]; receipts: Receipt[] }> {
  return notYet();
}

export async function confirmPayment(_paymentId: ID): Promise<{ payments: Payment[]; receipts: Receipt[] }> {
  return notYet();
}
