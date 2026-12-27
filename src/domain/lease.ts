import type { Lease } from '@/types/models';

/** Le locataire occupe encore le lot. Un bail dont la fin prévue est passée se poursuit tant qu'il n'est pas terminé. */
export const isCurrentLease = (lease: Lease): boolean => !lease.endedOn;

/**
 * Ce qui change quand le locataire part : plus aucun loyer n'est dû après son départ.
 * La fin prévue est avancée si besoin, jamais repoussée : cela créerait des loyers dus que l'app n'a pas suivis.
 */
export const leaseEnding = (lease: Lease, endedOn: string): { endedOn: string; endDate: string } => ({
  endedOn,
  endDate: endedOn < lease.endDate ? endedOn : lease.endDate,
});
