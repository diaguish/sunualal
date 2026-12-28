import type { PropertyType, Unit } from '@/types/models';

import { parseAmountInput } from './tenant-form';

/** Types proposés d'un geste ; enregistrés tels quels dans `description`. */
export const HOUSING_TYPES = ['F1', 'F2', 'F3', 'F4'];

/** Un appartement ou une maison a un type (F1 à F4) ; une chambre ou un local, seulement une description. */
export const hasHousingType = (type: PropertyType | undefined) => type === 'immeuble' || type === 'maison_entiere';

/** Ce que l'utilisateur saisit pour un lot, tel quel (tout en texte). */
export interface LotValues {
  label: string;
  floor: string;
  description: string; // « F2 », « Studio », « Avec douche »
  rent: string;
}

export type LotErrors = Partial<Record<'label' | 'rent', string>>;

export type LotInput = Pick<Unit, 'label' | 'floor' | 'description' | 'rent'>;

export const clean = (text: string) => text.trim().replace(/\s+/g, ' ');

/** « 150 000 » ou « 150.000 » → 150000 ; `undefined` si le montant est vide ou nul. */
export const parseRent = (rentText: string) => {
  const rent = parseAmountInput(rentText);
  return rent > 0 ? rent : undefined;
};

/**
 * Vérifie un lot : soit les erreurs à afficher, soit le lot à enregistrer.
 * `otherLabels` : les noms déjà pris par les autres lots du même bien.
 */
export function parseLot(values: LotValues, otherLabels: string[]): { errors: LotErrors } | { lot: LotInput } {
  const errors: LotErrors = {};

  const label = clean(values.label);
  if (!label) errors.label = 'Indiquez le nom du lot.';
  else if (otherLabels.some((other) => clean(other).toLowerCase() === label.toLowerCase())) {
    errors.label = 'Ce nom existe déjà dans ce bien.';
  }

  const rent = parseRent(values.rent);
  if (rent === undefined) errors.rent = 'Loyer en FCFA, sans centimes.';

  if (Object.keys(errors).length > 0 || rent === undefined) return { errors };
  return {
    lot: {
      label,
      // `undefined` efface l'étage ou le type d'un lot quand on les vide.
      floor: clean(values.floor) || undefined,
      description: clean(values.description) || undefined,
      rent,
    },
  };
}
