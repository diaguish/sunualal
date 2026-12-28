import type { Property, PropertyType } from '@/types/models';

import { clean, LotErrors, LotInput, LotValues, parseLot, parseRent } from './lot-form';

const MAX_UNITS = 50;

/** Ce qui change d'un type de bien à l'autre dans le formulaire. */
interface PropertyFormConfig {
  title: string;
  submitLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  /** Question sur le nombre de lots ; absente si le bien se loue d'un seul tenant. */
  countLabel?: string;
  /** Nom des lots : « Chambre » donne « Chambre 1 », « Chambre 2 »… */
  unitName: string;
  rentLabel: string;
}

export const PROPERTY_FORMS: Record<PropertyType, PropertyFormConfig> = {
  immeuble: {
    title: 'Ajouter un immeuble',
    submitLabel: "Ajouter l'immeuble",
    nameLabel: "Nom de l'immeuble",
    namePlaceholder: 'Résidence Teranga',
    countLabel: "Nombre d'appartements",
    unitName: 'Appart',
    rentLabel: 'Loyer par appartement (FCFA)',
  },
  maison_entiere: {
    title: 'Ajouter une maison entière',
    submitLabel: 'Ajouter la maison',
    nameLabel: 'Nom de la maison',
    namePlaceholder: 'Villa Sacré-Cœur',
    unitName: 'Maison',
    rentLabel: 'Loyer de la maison (FCFA)',
  },
  maison_chambres: {
    title: 'Ajouter une maison en chambres',
    submitLabel: 'Ajouter la maison',
    nameLabel: 'Nom de la maison',
    namePlaceholder: 'Maison Liberté 6',
    countLabel: 'Nombre de chambres',
    unitName: 'Chambre',
    rentLabel: 'Loyer par chambre (FCFA)',
  },
  local_commercial: {
    title: 'Ajouter un local commercial',
    submitLabel: 'Ajouter le local',
    nameLabel: 'Nom du local',
    namePlaceholder: 'Boutique Sandaga',
    countLabel: 'Nombre de locaux',
    unitName: 'Local',
    rentLabel: 'Loyer par local (FCFA)',
  },
};

/** Ce que l'utilisateur saisit, tel quel (tout en texte). */
export interface PropertyFormValues {
  name: string;
  address: string;
  count: string;
  rent: string;
}

export type PropertyFormErrors = Partial<Record<keyof PropertyFormValues, string>>;

/** Nombre de lots à détailler ; 0 tant que le nombre saisi n'est pas valable. */
export function lotCount(type: PropertyType, countText: string): number {
  if (!PROPERTY_FORMS[type].countLabel) return 1;
  const count = Number(countText);
  return Number.isInteger(count) && count >= 1 && count <= MAX_UNITS ? count : 0;
}

/**
 * Les lots tels qu'affichés : le nom par défaut (« Chambre 1 ») tant que l'utilisateur ne l'a pas changé.
 * `edits` garde les modifications par position, pour ne rien perdre si le nombre de lots change.
 * `description` : type de logement habituel, pour les lots dont on n'a pas choisi le type.
 */
export function buildLots(
  type: PropertyType,
  count: number,
  edits: Record<number, Partial<LotValues>>,
  description = '',
): LotValues[] {
  const { countLabel, unitName } = PROPERTY_FORMS[type];
  return Array.from({ length: count }, (_, i) => ({
    label: countLabel ? `${unitName} ${i + 1}` : unitName,
    floor: '',
    description,
    rent: '',
    ...edits[i],
  }));
}

/** Vérifie la saisie : soit les erreurs à afficher, soit le bien et ses lots à créer. */
export function parsePropertyForm(
  type: PropertyType,
  values: PropertyFormValues,
  lots: LotValues[],
):
  | { errors: PropertyFormErrors; lotErrors: Record<number, LotErrors> }
  | { property: Omit<Property, 'id'>; lots: LotInput[] } {
  const errors: PropertyFormErrors = {};
  const lotErrors: Record<number, LotErrors> = {};

  const name = clean(values.name);
  if (!name) errors.name = 'Indiquez le nom du bien.';

  const address = clean(values.address);
  if (!address) errors.address = "Indiquez l'adresse du bien.";

  if (lotCount(type, values.count) === 0) errors.count = `Entre 1 et ${MAX_UNITS}.`;

  const defaultRent = values.rent.trim();
  if (defaultRent && parseRent(defaultRent) === undefined) errors.rent = 'Indiquez le loyer en FCFA, sans centimes.';

  const parsedLots: LotInput[] = [];
  lots.forEach((lot, i) => {
    const otherLabels = lots.filter((_, other) => other !== i).map((other) => other.label);
    const blankRent = !lot.rent.trim();
    // Sans loyer propre au lot, c'est le loyer habituel qui s'applique : l'erreur va sur ce champ.
    if (blankRent && !defaultRent) errors.rent = 'Indiquez le loyer habituel, ou celui de chaque lot.';
    const parsed = parseLot({ ...lot, rent: blankRent ? defaultRent : lot.rent }, otherLabels);
    if ('lot' in parsed) parsedLots.push(parsed.lot);
    else {
      const { label, rent } = parsed.errors;
      const shown = { label, rent: blankRent ? undefined : rent };
      if (label || shown.rent) lotErrors[i] = shown;
    }
  });

  if (Object.keys(errors).length > 0 || Object.keys(lotErrors).length > 0 || parsedLots.length !== lots.length) {
    return { errors, lotErrors };
  }
  return { property: { name, address, type }, lots: parsedLots };
}
