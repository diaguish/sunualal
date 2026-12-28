import { PAYMENT_METHOD_LABELS } from '@/domain/rent';
import { receiptPlace, ReceiptView } from '@/features/argent/receipts';
import { receiptColors } from '@/theme';
import type { Profile } from '@/types/models';
import { formatDate, formatFCFA, formatPeriod } from '@/utils/format';

/** Une ligne de tableau ; `total` la met en valeur. */
export interface DetailRow {
  label: string;
  value: string;
  total?: boolean;
}

/** Les couleurs choisies ; le vert si la couleur vient d'une version plus récente de l'app. */
export const receiptPalette = (profile: Profile) => receiptColors[profile.receiptColor ?? 'vert'] ?? receiptColors.vert;

export const receiptTitle = (view: ReceiptView) => (view.partial ? 'Reçu d’acompte' : 'Quittance de loyer');

/** Le logement loué et le mois payé. */
export const housingRows = (view: ReceiptView): DetailRow[] =>
  [
    { label: 'Logement', value: receiptPlace(view) },
    { label: 'Adresse', value: view.property?.address ?? '' },
    { label: 'Période', value: `Loyer de ${formatPeriod(view.payment.period)}`.replace(/ de (?=[ao])/, ' d’') },
  ].filter((row) => row.value);

/** Comment le loyer du mois est réglé, du loyer dû au reste à payer : chaque ligne découle de la précédente. */
export function settlementRows({ lease, payment, remaining }: ReceiptView): DetailRow[] {
  const others = Math.max(0, lease.rent - remaining - payment.amount);
  return [
    { label: 'Loyer du mois', value: formatFCFA(lease.rent) },
    ...(others > 0 ? [{ label: 'Autres versements pour ce mois', value: `- ${formatFCFA(others)}` }] : []),
    { label: 'Total à payer', value: formatFCFA(lease.rent - others), total: true },
    { label: 'Date du paiement', value: formatDate(payment.paidAt, true) },
    { label: 'Mode de règlement', value: PAYMENT_METHOD_LABELS[payment.method] },
    ...(payment.reference ? [{ label: 'Référence', value: payment.reference }] : []),
    { label: 'Somme reçue', value: formatFCFA(payment.amount), total: true },
    { label: 'Reste à payer', value: formatFCFA(remaining), total: true },
  ];
}
