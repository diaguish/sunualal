import { formatPhone } from '@/features/patrimoine/tenant-form';
import type { Profile } from '@/types/models';

/** Ce que l'utilisateur saisit dans Paramètres, tel quel. */
export interface ProfileFormValues {
  fullName: string;
  waveNumber: string;
  orangeMoneyNumber: string;
}

export type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

type ProfileInput = Pick<Profile, 'fullName' | 'waveNumber' | 'orangeMoneyNumber'>;

const PHONE_ERROR = 'Numéro à 9 chiffres attendu, ex. 77 123 45 67.';

/** Vérifie la saisie : soit les erreurs à afficher, soit le profil à enregistrer. Un numéro vide est accepté. */
export function parseProfileForm(values: ProfileFormValues): { errors: ProfileFormErrors } | { profile: ProfileInput } {
  const errors: ProfileFormErrors = {};

  const fullName = values.fullName.trim().replace(/\s+/g, ' ');
  if (!fullName) errors.fullName = 'Indiquez votre nom, ou celui de votre agence.';

  const waveNumber = formatPhone(values.waveNumber);
  if (values.waveNumber.trim() && !waveNumber) errors.waveNumber = PHONE_ERROR;

  const orangeMoneyNumber = formatPhone(values.orangeMoneyNumber);
  if (values.orangeMoneyNumber.trim() && !orangeMoneyNumber) errors.orangeMoneyNumber = PHONE_ERROR;

  if (Object.keys(errors).length > 0) return { errors };
  return { profile: { fullName, waveNumber, orangeMoneyNumber } };
}
