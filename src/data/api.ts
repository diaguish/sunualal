import * as mockApi from './mock-api';
import { DATA_SOURCE } from './source';
import * as supabaseApi from './supabase-api';

export { AccountError } from './account-error';

/**
 * Point d'accès UNIQUE aux données pour les écrans.
 *
 * Selon `EXPO_PUBLIC_DATA_SOURCE` (voir `source.ts`) :
 * - `mock` : données fictives en mémoire (`mock-api.ts`) ;
 * - `supabase` : la base Supabase du projet (`supabase-api.ts`).
 *
 * Les deux fichiers exposent exactement les mêmes fonctions : la ligne ci-dessous
 * ne compile que si `supabase-api.ts` a toutes celles de `mock-api.ts`, avec les mêmes signatures.
 * Les écrans n'ont donc rien à changer d'une source à l'autre.
 */
const source: typeof mockApi = DATA_SOURCE === 'supabase' ? supabaseApi : mockApi;

export const {
  // Comptes (connecté d'office avec les données fictives)
  isSignedIn,
  onSignInChange,
  signIn,
  signOut,
  signUp,
  confirmSignUp,
  resendSignUpCode,
  requestPasswordReset,
  resetPassword,
  // Profil du propriétaire
  getProfile,
  updateProfile,
  setProfileImage,
  setReceiptDesign,
  eraseAllData,
  // Contexte
  getToday,
  getCurrentPeriod,
  // Patrimoine
  listProperties,
  getProperty,
  listUnits,
  createUnits,
  updateUnit,
  listTenants,
  getTenant,
  listLeases,
  createProperty,
  createTenant,
  createLease,
  updateProperty,
  deleteProperty,
  updateTenant,
  deleteTenant,
  endLease,
  // Argent
  listPayments,
  listReceipts,
  listExpenses,
  createExpense,
  recordLeasePayment,
  confirmPayment,
  cancelPayments,
} = source;
