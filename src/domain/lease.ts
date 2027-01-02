import type { Lease } from '@/types/models';

/** Le locataire occupe encore le lot. Un bail dont la fin prévue est passée se poursuit tant qu'il n'est pas terminé. */
export const isCurrentLease = (lease: Lease): boolean => !lease.endedOn;

/**
 * Fin enregistrée pour un bail à durée indéterminée. Une date très lointaine plutôt qu'un champ vide :
 * les loyers dus se calculent alors comme pour les autres baux, dans l'app comme dans la base.
 * Ne jamais l'afficher : passer par `hasEndDate`.
 */
export const NO_END_DATE = '9999-12-31';

/** Le bail a une date de fin prévue ; sinon il court jusqu'au départ du locataire. */
export const hasEndDate = (lease: Lease): boolean => lease.endDate !== NO_END_DATE;

/**
 * Ce qui change quand le locataire part : plus aucun loyer n'est dû après son départ.
 * La fin prévue est avancée si besoin, jamais repoussée : cela créerait des loyers dus que l'app n'a pas suivis.
 */
export const leaseEnding = (lease: Lease, endedOn: string): { endedOn: string; endDate: string } => ({
  endedOn,
  endDate: endedOn < lease.endDate ? endedOn : lease.endDate,
});
