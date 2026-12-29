import { A4 } from '@/features/argent/receipt-pdf';
import { ofPeriod } from '@/features/argent/receipts';
import { colors, receiptColors } from '@/theme';
import type { Profile, ReceiptStyle } from '@/types/models';
import { formatDate, formatFCFA } from '@/utils/format';

import { amountInWords } from './amount-in-words';
import { ReceiptPalette, receiptPalette, ROW_GREY } from './receipt-colors';
import {
  DetailRow,
  housingRows,
  landlordCity,
  longDate,
  monthRange,
  ReceiptDocument,
  receiptTitle,
  settlementRows,
} from './receipt-details';

export const RECEIPT_STYLES: { key: ReceiptStyle; label: string }[] = [
  { key: 'classique', label: 'Classique' },
  { key: 'moderne', label: 'Moderne' },
  { key: 'sobre', label: 'Sobre' },
  { key: 'encadre', label: 'Encadré' },
];

const INK = receiptColors.noir.main;

const baseCss = ({ main, soft, onMain, title }: ReceiptPalette) => `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; padding: 24px 48px 12px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
         color: ${INK}; font-size: 12px; line-height: 1.3; }
  .top { min-height: 56px; }
  .brand { font-size: 20px; font-weight: 700; color: ${title}; }
  .logo { display: block; max-width: 170px; max-height: 56px; }
  h1 { margin: 10px 0 0; text-align: center; font-size: 28px; line-height: 1.2; text-transform: uppercase; color: ${title}; }
  .parties { display: flex; justify-content: space-between; margin: 16px 0 12px; }
  .parties div { width: 47%; }
  .parties .tenant { text-align: right; }
  .role { text-transform: uppercase; }
  .name { font-weight: 700; }
  table { width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid ${main}; border-radius: 6px; overflow: hidden; }
  th { padding: 6px 12px; background: ${main}; color: ${onMain}; font-size: 12px; text-align: center; }
  td { padding: 4.5px 12px; border-top: 1px solid ${colors.border}; vertical-align: top; }
  tr:first-child td { border-top: 0; }
  td:first-child { width: 46%; border-right: 1px solid ${colors.border}; }
  .housing td, .total td { background: ${soft}; }
  .total td { font-weight: 700; }
  .statement { margin: 12px 0; }
  .made { margin: 10px 0 0; }
  .sign { margin: 4px 0 0 auto; width: 200px; min-height: 84px; text-align: center;
          display: flex; flex-direction: column; justify-content: flex-end; }
  .signature { display: block; max-width: 180px; max-height: 62px; margin: 0 auto 4px; }
  .keep { margin: 10px 0 0; font-size: 9px; font-style: italic; color: ${colors.textMuted}; }
  .foot { margin: 6px 0 0; text-align: center; font-size: 10px; }`;

/** L'habillage de chaque modèle. « Sobre » a aussi ses propres lignes et sa propre phrase. */
const STYLE_CSS: Record<ReceiptStyle, (palette: ReceiptPalette) => string> = {
  classique: () => '',
  moderne: ({ main, onMain }) => `
  body { padding-top: 0; }
  .top { margin: 0 -48px; padding: 22px 48px; background: ${main}; border-bottom: 5px solid ${colors.accent}; }
  .top .brand { color: ${onMain}; }
  .logo { background: ${colors.surface}; border-radius: 8px; padding: 6px; }
  table { border: 0; border-radius: 0; border-bottom: 2px solid ${main}; }
  td:first-child { border-right: 0; }
  .housing td, .total td { background: ${colors.accentSoft}; }`,
  sobre: ({ main }) => `
  body { display: flex; flex-direction: column; min-height: ${A4.height - 10}px; padding: 50px 41px 20px; font-size: 10px; }
  .top { min-height: 30px; }
  .top .brand { font-size: 16px; }
  .logo { max-width: 130px; max-height: 32px; }
  h1 { margin-top: 6px; font-size: 24px; }
  .parties { margin: 14px 0 12px; line-height: 1.45; }
  .name, .statement b { font-weight: 400; }
  td { padding: 2px 12px; background: ${ROW_GREY}; border-top-color: ${main}; }
  td:first-child { border-right-color: ${main}; }
  .housing td, .total td { background: ${ROW_GREY}; }
  .settlement td:first-child { width: 64%; }
  .settlement tbody tr:first-child td { border-top: 0; }
  .total.label td:last-child { font-weight: 400; }
  th { padding: 3px 12px; font-size: 10px; }
  .statement { margin: 13px 0 20px; line-height: 1.15; }
  .sign { width: 160px; min-height: 100px; margin: 14px 82px 0 auto; }
  .keep { margin: auto 12px 0; padding-top: 24px; font-size: 7.5px; }
  .foot { margin-top: 30px; }
  .foot .brand { margin-top: 6px; }`,
  encadre: ({ main }) => `
  body { padding: 36px 48px 0; }
  body::before { content: ''; position: absolute; top: 20px; left: 20px; right: 20px; height: ${A4.height - 40}px;
                 border: 4px double ${main}; border-radius: 6px; }
  h1 { padding: 8px 0; border-top: 1px solid ${main}; border-bottom: 1px solid ${main}; }
  table { border-radius: 0; }`,
};

/** Les noms et adresses viennent de la saisie : on les échappe avant de les mettre dans le HTML. */
const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const tableRows = (rows: DetailRow[]) =>
  rows
    .map(({ label, value, total }) => `<tr${total ? ` class="total ${total === 'label' ? 'label' : ''}"` : ''}><td>${label}</td><td>${escape(value)}</td></tr>`)
    .join('');

const lines = (texts: (string | undefined)[]) => texts.flatMap((text) => (text ? [`<br />${escape(text)}`] : [])).join('');

/**
 * Page HTML de la quittance avec le modèle, la couleur et les coordonnées du propriétaire, à convertir en PDF.
 * Mêmes paramètres que `receiptHtml` (Argent), et même règle : un paiement qui ne solde pas le mois
 * donne un « reçu d'acompte », qui ne vaut pas quittance.
 */
export function receiptDocumentHtml(view: ReceiptDocument, appName: string, profile: Profile): string {
  const palette = receiptPalette(profile.receiptColor);
  const style = profile.receiptStyle;
  const plain = style === 'sobre';
  const css = baseCss(palette) + (STYLE_CSS[style ?? 'classique'] ?? STYLE_CSS.classique)(palette);
  const { receipt, payment, tenant, remaining } = view;
  const landlord = profile.fullName.trim() ? escape(profile.fullName.trim()) : undefined;
  const tenantName = escape(tenant?.fullName ?? '—');
  const image = (url: string | undefined, name: string) => (url ? `<img class="${name}" src="${escape(url)}" alt="" />` : '');

  const signatory = landlord ? `Je soussigné(e) <b>${landlord}</b>, propriétaire ou bailleur` : 'Je soussigné(e), propriétaire ou bailleur';
  const received =
    `${signatory} ` +
    `du logement désigné ci-dessus, déclare avoir reçu de <b>${tenantName}</b> la somme de <b>${formatFCFA(payment.amount)}</b> ` +
    `(${amountInWords(payment.amount)}) le ${formatDate(payment.paidAt, true)}`;
  const sum = `${signatory} du logement désigné ci-dessus, déclare avoir reçu la somme de ${formatFCFA(payment.amount)} le ${longDate(payment.paidAt)} de ${tenantName}`;
  const rental = `paiement du loyer pour la période de location ${monthRange(payment.period)}`;
  const plainStatement = view.partial
    ? `${sum}, à titre d’acompte sur le ${rental}. Ce reçu ne vaut pas quittance.`
    : `${sum} au titre du ${rental} et lui en donne quittance, sous réserve de tous ses droits.`;
  const statement = view.partial
    ? `${received}, à titre d’acompte sur le loyer ${ofPeriod(payment.period)}. Ce reçu ne vaut pas quittance.`
    : `${received}, au titre du loyer ${ofPeriod(payment.period)}, et lui en donne quittance, sous réserve de tous mes droits.`;

  const city = landlordCity(profile);
  const made = plain
    ? `Fait ${city ? `à ${escape(city)}, ` : ''}le ${longDate(receipt.issuedAt)}`
    : `Fait le ${formatDate(receipt.issuedAt, true)}`;
  const keep = plain
    ? `${view.partial ? 'Reçu' : 'Quittance'} n° ${escape(receipt.number)}. ${view.partial ? '' : 'Cette quittance annule les reçus établis auparavant en cas de paiement partiel du loyer de cette période. '}Document à conserver par le locataire.`
    : 'Document à conserver par le locataire.';

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=${A4.width}, initial-scale=1" />
<style>${css}
${plain ? '' : `  .settlement tr:last-child td { color: ${remaining > 0 ? colors.late : colors.paid}; }`}
</style>
</head>
<body>
  <div class="top">${image(profile.logoUrl, 'logo') || `<div class="brand">${landlord ?? escape(appName)}</div>`}</div>

  <h1>${receiptTitle(view)}</h1>

  <div class="parties">
    <div><span class="role">Bailleur :</span><br /><span class="name">${landlord ?? '—'}</span>${lines([profile.address, profile.phone && `Tél. ${profile.phone}`])}</div>
    <div class="tenant"><span class="role">Locataire :</span><br /><span class="name">${tenantName}</span>${lines([tenant?.phone && `Tél. ${tenant.phone}`])}</div>
  </div>

  <table class="housing">${tableRows(housingRows(view, style))}</table>

  <p class="statement">${plain ? plainStatement : statement}</p>

  <table class="settlement">
    <thead><tr><th colspan="2">Détail du règlement</th></tr></thead>
    <tbody>${tableRows(settlementRows(view, style))}</tbody>
  </table>

  <p class="made">${made}</p>
  <div class="sign">${image(profile.signatureUrl, 'signature')}Signature du bailleur</div>

  <p class="keep">${keep}</p>
  <div class="foot">${view.partial ? 'Reçu généré' : 'Quittance générée'} par ${plain ? `${escape(appName)}<div class="brand">${escape(appName)}</div>` : `<b>${escape(appName)}</b>`}</div>
</body>
</html>`;
}
