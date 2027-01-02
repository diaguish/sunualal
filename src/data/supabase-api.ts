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

import { leaseEnding } from '@/domain/lease';

import { AccountError } from './account-error';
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
  profiles: 'fullName:full_name, waveNumber:wave_number, orangeMoneyNumber:orange_money_number, logo_path, signature_path, address, phone, receiptStyle:receipt_style, receiptColor:receipt_color',
  properties: 'id, name, type, address',
  units: 'id, propertyId:property_id, label, floor, description, rent',
  tenants: 'id, fullName:full_name, phone',
  leases: 'id, unitId:unit_id, tenantId:tenant_id, rent, dueDay:due_day, startDate:start_date, endDate:end_date, endedOn:ended_on',
  payments: 'id, leaseId:lease_id, period, amount, method, reference, status, paidAt:paid_at, recordedAt:created_at',
  receipts: 'id, paymentId:payment_id, number, issuedAt:issued_at',
  expenses: 'id, propertyId:property_id, unitId:unit_id, label, category, amount, date',
} as const;

// ——— Comptes ———
// Les e-mails de confirmation et de réinitialisation doivent contenir le code `{{ .Token }}` :
// voir « Comptes » dans `supabase/README.md`.

const ACCOUNT_MESSAGES: Record<string, string> = {
  invalid_credentials: 'E-mail ou mot de passe incorrect.',
  email_not_confirmed: "Votre adresse e-mail n'est pas encore confirmée.",
  user_already_exists: 'Un compte existe déjà avec cette adresse. Connectez-vous.',
  email_exists: 'Un compte existe déjà avec cette adresse. Connectez-vous.',
  email_address_invalid: "Cette adresse e-mail n'est pas valable.",
  email_address_not_authorized: "L'envoi d'e-mails n'est pas encore ouvert à cette adresse.",
  weak_password: 'Mot de passe trop simple. Choisissez-en un plus long, avec des lettres et des chiffres.',
  same_password: "Choisissez un mot de passe différent de l'ancien.",
  otp_expired: 'Code incorrect ou expiré. Demandez-en un nouveau.',
  over_email_send_rate_limit: "Trop d'e-mails envoyés. Attendez un peu avant de réessayer.",
  over_request_rate_limit: 'Trop de tentatives. Attendez quelques minutes.',
  signup_disabled: "L'inscription est fermée pour le moment.",
};

/** Arrête l'appel si Supabase refuse, avec un message en français. */
function checkAccount(error: { code?: string; name: string } | null) {
  if (!error) return;
  if (error.name === 'AuthRetryableFetchError') {
    throw new AccountError('Connexion au serveur impossible. Vérifiez votre réseau et réessayez.');
  }
  const message = ACCOUNT_MESSAGES[error.code ?? ''] ?? "L'opération n'a pas abouti. Réessayez.";
  throw new AccountError(message, error.code === 'email_not_confirmed' ? 'email_non_confirme' : 'autre');
}

/**
 * Adresse dont le code de réinitialisation est accepté, mais pas encore le nouveau mot de passe.
 * Supabase ouvre la session dès le code : tant que ceci est rempli, l'app reste « non connectée »,
 * pour ne pas s'ouvrir avant que le mot de passe soit changé.
 */
let recovering: string | undefined;
const signInListeners = new Set<(signedIn: boolean) => void>();

/** Abandonne une réinitialisation restée en route, et la session qu'elle avait ouverte. */
async function dropRecovery() {
  if (!recovering) return;
  await db().auth.signOut({ scope: 'local' });
  recovering = undefined;
}

export async function isSignedIn(): Promise<boolean> {
  const { data } = await db().auth.getSession();
  return !!data.session && !recovering;
}

/** Prévient à chaque connexion ou déconnexion ; renvoie de quoi arrêter l'écoute. */
export function onSignInChange(listener: (signedIn: boolean) => void): () => void {
  signInListeners.add(listener);
  const { data } = db().auth.onAuthStateChange((_event, session) => listener(!!session && !recovering));
  return () => {
    signInListeners.delete(listener);
    data.subscription.unsubscribe();
  };
}

export async function signIn(email: string, password: string): Promise<void> {
  await dropRecovery();
  const { error } = await db().auth.signInWithPassword({ email: email.trim(), password });
  checkAccount(error);
}

/** Déconnecte ce téléphone seulement, même sans réseau. */
export async function signOut(): Promise<void> {
  await db().auth.signOut({ scope: 'local' });
}

/** Crée un compte. `needsCode` : il reste à saisir le code reçu par e-mail ; sinon on est déjà connecté. */
export async function signUp(email: string, password: string): Promise<{ needsCode: boolean }> {
  await dropRecovery();
  const { data, error } = await db().auth.signUp({ email: email.trim(), password });
  checkAccount(error);
  return { needsCode: !data.session };
}

/** Confirme l'adresse avec le code reçu par e-mail, puis connecte. */
export async function confirmSignUp(email: string, code: string): Promise<void> {
  const { error } = await db().auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' });
  checkAccount(error);
}

export async function resendSignUpCode(email: string): Promise<void> {
  const { error } = await db().auth.resend({ type: 'signup', email: email.trim() });
  checkAccount(error);
}

/** Envoie par e-mail un code pour changer de mot de passe. Ne dit pas si le compte existe. */
export async function requestPasswordReset(email: string): Promise<void> {
  await dropRecovery();
  const { error } = await db().auth.resetPasswordForEmail(email.trim());
  checkAccount(error);
}

/** Change le mot de passe avec le code reçu par e-mail, puis connecte. */
export async function resetPassword(email: string, code: string, password: string): Promise<void> {
  const address = email.trim();
  // Le code ne sert qu'une fois : si seul le mot de passe a été refusé, on ne le revérifie pas.
  if (recovering !== address) {
    await dropRecovery();
    recovering = address;
    const { error } = await db().auth.verifyOtp({ email: address, token: code.trim(), type: 'recovery' });
    if (error) recovering = undefined;
    checkAccount(error);
  }
  const { error } = await db().auth.updateUser({ password });
  checkAccount(error);
  recovering = undefined;
  signInListeners.forEach((listener) => listener(true));
}

// ——— Profil du propriétaire ———

/** Espace de stockage privé ; chaque compte n'a accès qu'au dossier à son nom. */
const images = () => db().storage.from('profils');
const IMAGE_URL_SECONDS = 3600;

type ProfileRow = Omit<Profile, 'logoUrl' | 'signatureUrl'> & { logo_path?: string; signature_path?: string };

const profileRow = async () => maybeOne<ProfileRow>(await db().from('profiles').select(COLUMNS.profiles).maybeSingle());

/** Adresse temporaire d'une image ; `undefined` si elle manque, pour que le reste du profil s'affiche. */
async function imageUrl(path: string | undefined): Promise<string | undefined> {
  if (!path) return undefined;
  const { data } = await images().createSignedUrl(path, IMAGE_URL_SECONDS);
  return data?.signedUrl;
}

/** Crée ou modifie la ligne du compte connecté ; les colonnes absentes de `values` ne changent pas. */
async function saveProfile(ownerId: string, values: Record<string, string | null>) {
  rows(await db().from('profiles').upsert({ owner_id: ownerId, ...values }, { onConflict: 'owner_id' }));
}

async function ownerId(): Promise<string> {
  const { data } = await db().auth.getSession();
  if (!data.session) throw new Error('Reconnectez-vous pour continuer.');
  return data.session.user.id;
}

/** Le profil du compte connecté, vide s'il n'a encore rien enregistré. */
export async function getProfile(): Promise<Profile> {
  const row = await profileRow();
  if (!row) return { fullName: '' };
  const { logo_path, signature_path, ...profile } = row;
  const [logoUrl, signatureUrl] = await Promise.all([imageUrl(logo_path), imageUrl(signature_path)]);
  return { ...profile, logoUrl, signatureUrl };
}

/** Enregistre le nom, les numéros et les coordonnées ; `undefined` efface l'ancienne valeur. */
export async function updateProfile(
  input: Pick<Profile, 'fullName' | 'waveNumber' | 'orangeMoneyNumber' | 'address' | 'phone'>,
): Promise<Profile> {
  await saveProfile(await ownerId(), {
    full_name: input.fullName,
    wave_number: input.waveNumber ?? null,
    orange_money_number: input.orangeMoneyNumber ?? null,
    address: input.address ?? null,
    phone: input.phone ?? null,
  });
  return getProfile();
}

/** Remplace le logo ou la signature par une image PNG en base64 ; `undefined` la retire. */
export async function setProfileImage(image: ProfileImage, png: string | undefined): Promise<Profile> {
  const owner = await ownerId();
  const column = `${image}_path` as const;
  const previous = (await profileRow())?.[column];

  let path: string | null = null;
  if (png) {
    // Un nouveau nom à chaque envoi : sinon l'ancienne image resterait affichée depuis le cache.
    path = `${owner}/${image}-${Date.now()}.png`;
    const bytes = Uint8Array.from(atob(png), (char) => char.charCodeAt(0));
    const { error } = await images().upload(path, bytes.buffer, { contentType: 'image/png' });
    if (error) throw new Error(`Supabase : ${error.message}`);
  }
  await saveProfile(owner, { [column]: path });
  // L'ancienne image n'est supprimée qu'une fois la nouvelle enregistrée.
  if (previous) await images().remove([previous]);
  return getProfile();
}

/** Choisit le modèle ou la couleur des quittances ; ce qui est absent ne change pas. */
export async function setReceiptDesign(design: Pick<Profile, 'receiptStyle' | 'receiptColor'>): Promise<Profile> {
  await saveProfile(await ownerId(), {
    ...(design.receiptStyle && { receipt_style: design.receiptStyle }),
    ...(design.receiptColor && { receipt_color: design.receiptColor }),
  });
  return getProfile();
}

/** Efface définitivement toutes les données du compte connecté, et de lui seul. Garde le compte et le profil. */
export async function eraseAllData(): Promise<void> {
  rows(await db().rpc('erase_my_data'));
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

/** Ajoute des lots à un bien, tous ou aucun (un seul envoi). */
export async function createUnits(propertyId: ID, inputs: Omit<Unit, 'id' | 'propertyId'>[]): Promise<Unit[]> {
  const units = inputs.map(({ label, floor, description, rent }) => ({
    property_id: propertyId,
    label,
    floor: floor ?? null,
    description: description ?? null,
    rent,
  }));
  return rows(await db().from('units').insert(units).select(COLUMNS.units));
}

/** Modifie un lot. Un champ présent mais `undefined` (étage, description) est vidé. */
export async function updateUnit(id: ID, changes: Partial<Omit<Unit, 'id' | 'propertyId'>>): Promise<Unit | undefined> {
  // `undefined` disparaîtrait de l'envoi : la base attend `null` pour vider une colonne.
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

export async function updateProperty(id: ID, changes: Pick<Property, 'name' | 'address'>): Promise<Property | undefined> {
  const { name, address } = changes;
  return maybeOne(
    await db().from('properties').update({ name, address }).eq('id', id).select(COLUMNS.properties).maybeSingle(),
  );
}

export async function updateTenant(id: ID, changes: Omit<Tenant, 'id'>): Promise<Tenant | undefined> {
  const values = { full_name: changes.fullName, phone: changes.phone };
  return maybeOne(await db().from('tenants').update(values).eq('id', id).select(COLUMNS.tenants).maybeSingle());
}

/** Termine un bail : le lot redevient libre, les paiements et les quittances sont gardés. */
export async function endLease(lease: Lease, endedOn: string): Promise<Lease> {
  const ending = leaseEnding(lease, endedOn);
  return one(
    await db()
      .from('leases')
      .update({ ended_on: ending.endedOn, end_date: ending.endDate })
      .eq('id', lease.id)
      .is('ended_on', null)
      .select(COLUMNS.leases)
      .single(),
  );
}

/** Supprime un locataire et ses baux. `false` : il a des paiements, rien n'est supprimé. */
export async function deleteTenant(id: ID): Promise<boolean> {
  const { data, error } = await db().rpc('delete_tenant', { p_tenant_id: id });
  if (error) throw new Error(`Supabase : ${error.message}`);
  return data === true;
}

/**
 * Supprime un bien, ses lots et leurs baux ; les locataires restent enregistrés.
 * `false` : il a des paiements ou des dépenses, rien n'est supprimé.
 */
export async function deleteProperty(id: ID): Promise<boolean> {
  const { data, error } = await db().rpc('delete_property', { p_property_id: id });
  if (error) throw new Error(`Supabase : ${error.message}`);
  return data === true;
}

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

// ——— Encaissements ———
// Un règlement touche plusieurs mois et crée leurs quittances. La base fait tout en une seule fois
// (tout ou rien) : voir `supabase/migrations/20261226000000_encaissements.sql`.

type Settlement = { payments: Payment[]; receipts: Receipt[] };

const RETRY_MESSAGE =
  'Vérifiez votre connexion, puis réessayez. Si le paiement est déjà passé, il ne sera pas compté deux fois.';

/** Erreur à afficher quand une fonction de la base refuse ou ne répond pas. */
function failure(error: { message: string; code?: string }, retryMessage: string): Error {
  // P0001 : refus prévu par nos fonctions, avec un message en français prêt à afficher.
  // Sinon, souvent le réseau : on ne sait pas si l'envoi est passé, mais réessayer est sans risque.
  return new Error(error.code === 'P0001' ? error.message : retryMessage, { cause: error });
}

function settlement({ data, error }: { data: unknown; error: { message: string; code?: string } | null }): Settlement {
  if (error) throw failure(error, RETRY_MESSAGE);
  const result = one<{ payments: Record<string, unknown>[]; receipts: Receipt[] }>({ data, error });
  return { payments: result.payments.map(withoutNulls) as unknown as Payment[], receipts: result.receipts };
}

/** Enregistre un règlement confirmé, imputé sur les mois dus les plus anciens d'abord. Renvoyé avec le même `requestId`, il n'est pas recompté. */
export const recordLeasePayment = async (input: SettlementInput): Promise<Settlement> =>
  settlement(
    await db().rpc('record_lease_payment', {
      p_lease_id: input.leaseId,
      p_amount: input.amount,
      p_method: input.method,
      p_reference: input.reference ?? null,
      p_paid_at: input.paidAt,
      p_period: await getCurrentPeriod(),
      p_payment_id: input.requestId,
    }),
  );

/** Confirme un paiement mobile money déclaré par un locataire ; sans effet s'il l'est déjà. */
export const confirmPayment = async (paymentId: ID): Promise<Settlement> =>
  settlement(await db().rpc('confirm_payment', { p_payment_id: paymentId, p_period: await getCurrentPeriod() }));

/** Annule des paiements confirmés d'un même bail, tous ou aucun. Voir `20261228000001_annulation_paiement.sql`. */
export async function cancelPayments(paymentIds: ID[]): Promise<void> {
  const { error } = await db().rpc('cancel_payments', { p_payment_ids: paymentIds });
  if (error) throw failure(error, 'Vérifiez votre connexion, puis réessayez.');
}
