import { leaseEnding } from '@/domain/lease';
import { outstandingMonths, trackedPeriods } from '@/domain/rent';
import type { Lease, Payment } from '@/types/models';
import { formatDate } from '@/utils/format';

import { inputToIso } from './tenant-form';

/** Vérifie le jour du départ : une vraie date, après le début du bail et pas dans le futur. */
export function parseDeparture(text: string, lease: Lease, today: string): { error: string } | { endedOn: string } {
  const endedOn = inputToIso(text);
  if (!endedOn) return { error: 'Date attendue : JJ/MM/AAAA.' };
  if (endedOn > today) return { error: 'Terminez le bail le jour du départ, ou après.' };
  if (endedOn <= lease.startDate) return { error: `Le bail a commencé le ${formatDate(lease.startDate, true)}.` };
  return { endedOn };
}

/** Ce que le locataire doit encore s'il part ce jour-là. */
export const owedAtDeparture = (lease: Lease, endedOn: string, payments: Payment[], period: string): number =>
  outstandingMonths({ ...lease, ...leaseEnding(lease, endedOn) }, payments, trackedPeriods(payments, period)).reduce(
    (sum, month) => sum + month.remaining,
    0,
  );
