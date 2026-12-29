import { PAYMENT_METHOD_LABELS } from '@/domain/rent';
import { ofPeriod, ReceiptView } from '@/features/argent/receipts';
import type { Profile, ReceiptStyle } from '@/types/models';
import { formatFCFA, formatPeriod } from '@/utils/format';

/** Un paiement, avec ce qui restait dû sur les mois d'avant quand l'écran le connaît. */
export type ReceiptDocument = ReceiptView & { previousBalance?: number };

/** Une ligne de tableau ; `total` la met en valeur (`'label'` : son libellé seulement). */
export interface DetailRow {
  label: string;
  value: string;
  total?: boolean | 'label';
}

export const receiptTitle = (view: ReceiptView) => (view.partial ? 'Reçu d’acompte' : 'Quittance de loyer');

/** Le logement loué et le numéro du document. */
export const housingRows = ({ property, unit, receipt }: ReceiptView, style?: ReceiptStyle): DetailRow[] =>
  [
    { label: 'Adresse de location', value: [property?.name, property?.address].filter(Boolean).join(', ') },
    { label: 'Référence de l’appartement', value: unit?.label ?? '' },
    { label: 'Numéro du document', value: style === 'sobre' ? '' : receipt.number },
  ].filter((row) => row.value);

/** Comment le loyer du mois est réglé, du loyer dû au reste à payer : chaque montant découle des précédents. */
export function settlementRows(view: ReceiptDocument, style?: ReceiptStyle): DetailRow[] {
  const { lease, payment, remaining, previousBalance } = view;
  const others = Math.max(0, lease.rent - remaining - payment.amount);
  if (style === 'sobre') {
    // Un paiement ne règle que du loyer dans l'app : les autres lignes sont donc bien à zéro sur ce document.
    const none = formatFCFA(0);
    const before = previousBalance ?? 0;
    return [
      { label: 'Solde mois précédent', value: previousBalance === undefined ? '—' : formatFCFA(before), total: true },
      { label: 'Dépôt de garantie', value: none },
      { label: 'Loyer', value: formatFCFA(lease.rent) },
      { label: 'Charges', value: none },
      { label: 'Autres charges', value: none },
      ...(others > 0 ? [{ label: 'Déjà versé pour ce mois', value: `- ${formatFCFA(others)}` }] : []),
      { label: 'Total à payer', value: formatFCFA(before + lease.rent - others), total: 'label' },
      { label: 'Somme reçue', value: formatFCFA(payment.amount) },
      { label: 'Nouveau solde', value: formatFCFA(before + remaining), total: true },
    ];
  }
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

/** « du 1er au 31 octobre 2026 » */
export function monthRange(period: string): string {
  const [year, month] = period.split('-').map(Number);
  return `du 1er au ${new Date(year, month, 0).getDate()} ${formatPeriod(period)}`;
}

/** « 5 octobre 2026 » */
export const longDate = (iso: string) => {
  const day = Number(iso.slice(8, 10));
  return `${day === 1 ? '1er' : day} ${formatPeriod(iso.slice(0, 7))}`;
};

/** La ville du bailleur, si son adresse finit par « , Dakar » : elle sert à « Fait à Dakar ». */
export const landlordCity = ({ address }: Profile) => /,\s*([^,\d]+)$/.exec(address ?? '')?.[1].trim();
