import { formatPhone } from '@/features/patrimoine/tenant-form';
import type { Profile } from '@/types/models';

/** Ce que l'utilisateur saisit dans Paramètres, tel quel. */
export interface ProfileFormValues {
  fullName: string;
  address: string;
  phone: string;
  waveNumber: string;
  orangeMoneyNumber: string;
}

export type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

type ProfileInput = Pick<Profile, 'fullName' | 'address' | 'phone' | 'waveNumber' | 'orangeMoneyNumber'>;

/** Texte saisi, sans espaces en trop ; `undefined` s'il est vide. */
const clean = (text: string) => text.trim().replace(/\s+/g, ' ') || undefined;

const PHONE_ERROR = 'Numéro à 9 chiffres attendu, ex. 77 123 45 67.';

/**
 * Vérifie la saisie : soit les erreurs à afficher, soit le profil à enregistrer. Seul le nom est obligatoire,
 * et seulement si `nameRequired`.
 */
export function parseProfileForm(
  values: ProfileFormValues,
  nameRequired = true,
): { errors: ProfileFormErrors } | { profile: ProfileInput } {
  const errors: ProfileFormErrors = {};

  const fullName = clean(values.fullName) ?? '';
  if (!fullName && nameRequired) errors.fullName = 'Indiquez votre nom, ou celui de votre agence.';

  const phone = formatPhone(values.phone);
  if (values.phone.trim() && !phone) errors.phone = PHONE_ERROR;

  const waveNumber = formatPhone(values.waveNumber);
  if (values.waveNumber.trim() && !waveNumber) errors.waveNumber = PHONE_ERROR;

  const orangeMoneyNumber = formatPhone(values.orangeMoneyNumber);
  if (values.orangeMoneyNumber.trim() && !orangeMoneyNumber) errors.orangeMoneyNumber = PHONE_ERROR;

  if (Object.keys(errors).length > 0) return { errors };
  return { profile: { fullName, address: clean(values.address), phone, waveNumber, orangeMoneyNumber } };
}

/** Le profil enregistré, tel qu'on le montre dans le formulaire. */
export const profileFormValues = (profile: Profile): ProfileFormValues => ({
  fullName: profile.fullName,
  address: profile.address ?? '',
  phone: profile.phone ?? '',
  waveNumber: profile.waveNumber ?? '',
  orangeMoneyNumber: profile.orangeMoneyNumber ?? '',
});
