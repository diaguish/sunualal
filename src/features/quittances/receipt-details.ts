import { PAYMENT_METHOD_LABELS } from '@/domain/rent';
import { ofPeriod, ReceiptView } from '@/features/argent/receipts';
import { formatFCFA } from '@/utils/format';

/** Une ligne de tableau ; `total` la met en valeur. */
export interface DetailRow {
  label: string;
  value: string;
  total?: boolean;
}

export const receiptTitle = (view: ReceiptView) => (view.partial ? 'Reçu d’acompte' : 'Quittance de loyer');

/** Le logement loué et le numéro du document. */
export const housingRows = ({ property, unit, receipt }: ReceiptView): DetailRow[] =>
  [
    { label: 'Adresse de location', value: [property?.name, property?.address].filter(Boolean).join(', ') },
    { label: 'Référence de l’appartement', value: unit?.label ?? '' },
    { label: 'Numéro du document', value: receipt.number },
  ].filter((row) => row.value);

/** Comment le loyer du mois est réglé, du loyer dû au reste à payer : chaque montant découle des précédents. */
export function settlementRows({ lease, payment, remaining }: ReceiptView): DetailRow[] {
  const others = Math.max(0, lease.rent - remaining - payment.amount);
  const method = [PAYMENT_METHOD_LABELS[payment.method], payment.reference && `réf. ${payment.reference}`];
  return [
    { label: `Loyer ${ofPeriod(payment.period)}`, value: formatFCFA(lease.rent) },
    ...(others > 0 ? [{ label: 'Autres versements pour ce mois', value: `- ${formatFCFA(others)}` }] : []),
    { label: 'Total à payer', value: formatFCFA(lease.rent - others), total: true },
    { label: 'Mode de règlement', value: method.filter(Boolean).join(', ') },
    { label: 'Somme reçue', value: formatFCFA(payment.amount) },
    { label: 'Nouveau solde (reste à payer)', value: formatFCFA(remaining), total: true },
  ];
}
