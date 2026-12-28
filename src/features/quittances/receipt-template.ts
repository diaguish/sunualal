import { A4 } from '@/features/argent/receipt-pdf';
import { ofPeriod, ReceiptView } from '@/features/argent/receipts';
import { colors, ReceiptColor, receiptColors } from '@/theme';
import type { Profile, ReceiptStyle } from '@/types/models';
import { formatDate, formatFCFA } from '@/utils/format';

import { amountInWords } from './amount-in-words';
import { DetailRow, housingRows, receiptPalette, receiptTitle, settlementRows } from './receipt-details';

export const RECEIPT_STYLES: { key: ReceiptStyle; label: string }[] = [
  { key: 'classique', label: 'Classique' },
  { key: 'moderne', label: 'Moderne' },
  { key: 'sobre', label: 'Sobre' },
  { key: 'encadre', label: 'Encadré' },
];

export const RECEIPT_COLOR_LABELS: Record<ReceiptColor, string> = {
  vert: 'Vert',
  emeraude: 'Émeraude',
  olive: 'Olive',
  turquoise: 'Turquoise',
  ciel: 'Bleu ciel',
  bleu: 'Bleu',
  marine: 'Bleu marine',
  indigo: 'Indigo',
  violet: 'Violet',
  prune: 'Prune',
  rose: 'Rose',
  bordeaux: 'Bordeaux',
  rouge: 'Rouge',
  orange: 'Orange',
  terracotta: 'Terracotta',
  marron: 'Marron',
  ardoise: 'Ardoise',
  noir: 'Noir',
};

const INK = receiptColors.noir.main;

const baseCss = (main: string, soft: string) => `
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; padding: 28px 48px 16px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
         color: ${INK}; font-size: 12px; line-height: 1.3; }
  .top { display: flex; justify-content: space-between; align-items: center; min-height: 52px; }
  .brand { font-size: 18px; font-weight: 700; color: ${main}; }
  .logo { display: block; max-width: 170px; max-height: 56px; }
  .number { text-align: right; color: ${colors.textMuted}; }
  .number b { color: ${INK}; }
  h1 { margin: 14px 0 0; text-align: center; font-size: 25px; line-height: 1.2; letter-spacing: 0.5px;
       text-transform: uppercase; color: ${main}; }
  .parties { display: flex; justify-content: space-between; margin: 16px 0 12px; }
  .parties div { width: 47%; }
  .parties .tenant { text-align: right; }
  .role { font-size: 10px; letter-spacing: 1px; text-transform: uppercase; font-weight: 700; color: ${main}; }
  .name { font-size: 14px; font-weight: 700; }
  table { width: 100%; border-collapse: separate; border-spacing: 0; border: 1px solid ${main}; border-radius: 6px; overflow: hidden; }
  th { padding: 6px 12px; background: ${main}; color: ${colors.textOnPrimary}; font-size: 12px; text-align: center; }
  td { padding: 4.5px 12px; border-top: 1px solid ${colors.border}; vertical-align: top; }
  tr:first-child td { border-top: 0; }
  td:first-child { width: 42%; border-right: 1px solid ${colors.border}; }
  .settlement td:last-child { text-align: right; }
  .total td { font-weight: 700; background: ${soft}; }
  .statement { margin: 12px 0; text-align: justify; }
  .sign { margin-top: 14px; display: flex; justify-content: space-between; min-height: 84px; }
  .sign .landlord { width: 200px; text-align: center; }
  .signature { display: block; max-width: 180px; max-height: 62px; margin: 6px auto 0; }
  .foot { margin: 8px 0 0; padding-top: 8px; border-top: 1px solid ${colors.border}; text-align: center;
          font-size: 9px; color: ${colors.textMuted}; }`;

/** L'habillage de chaque modèle : la mise en page et le contenu restent les mêmes partout. */
const STYLE_CSS: Record<ReceiptStyle, (main: string) => string> = {
  classique: () => '',
  moderne: (main) => `
  body { padding-top: 0; }
  .top { margin: 0 -48px; padding: 22px 48px; background: ${main}; border-bottom: 5px solid ${colors.accent}; }
  .top .brand, .top .number, .top .number b { color: ${colors.textOnPrimary}; }
  .logo { background: ${colors.surface}; border-radius: 8px; padding: 6px; }
  table { border: 0; border-radius: 0; border-bottom: 2px solid ${main}; }
  td:first-child { border-right: 0; }
  .total td { background: ${colors.accentSoft}; }`,
  sobre: (main) => `
  body { font-family: 'Times New Roman', Times, serif; font-size: 13px; }
  .top { padding-bottom: 12px; border-bottom: 1px solid ${main}; }
  h1 { font-weight: 400; letter-spacing: 3px; }
  table { border-width: 1px 0; border-radius: 0; }
  th { background: none; color: ${main}; border-bottom: 1px solid ${main}; }
  td { padding: 4px; }
  td:first-child { border-right: 0; }
  .total td { background: none; }`,
  encadre: (main) => `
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
    .map(({ label, value, total }) => `<tr${total ? ' class="total"' : ''}><td>${label}</td><td>${escape(value)}</td></tr>`)
    .join('');

const lines = (texts: (string | undefined)[]) => texts.flatMap((text) => (text ? [`<br />${escape(text)}`] : [])).join('');

/**
 * Page HTML de la quittance avec le modèle, la couleur et les coordonnées du propriétaire, à convertir en PDF.
 * Mêmes paramètres et même texte de quittance que `receiptHtml` (Argent) : un paiement qui ne solde pas le mois
 * donne un « reçu d'acompte », qui ne vaut pas quittance.
 */
export function receiptDocumentHtml(view: ReceiptView, appName: string, profile: Profile): string {
  const { main, soft } = receiptPalette(profile);
  const css = baseCss(main, soft) + (STYLE_CSS[profile.receiptStyle ?? 'classique'] ?? STYLE_CSS.classique)(main);
  const { receipt, payment, tenant, remaining } = view;
  const landlord = profile.fullName.trim() ? escape(profile.fullName.trim()) : undefined;
  const tenantName = escape(tenant?.fullName ?? '—');
  const issued = formatDate(receipt.issuedAt, true);
  const image = (url: string | undefined, name: string) => (url ? `<img class="${name}" src="${escape(url)}" alt="" />` : '');

  const statement =
    `${landlord ? `<b>${landlord}</b>, bailleur,` : 'Le bailleur'} reconnaît avoir reçu de <b>${tenantName}</b> la somme de ` +
    `<b>${formatFCFA(payment.amount)}</b> (${amountInWords(payment.amount)}) ` +
    (view.partial
      ? `à titre d’acompte sur le loyer ${ofPeriod(payment.period)} du logement ci-dessus. Ce reçu ne vaut pas quittance.`
      : `au titre du loyer ${ofPeriod(payment.period)} du logement ci-dessus, et lui en donne quittance, sous réserve de tous ses droits.`);

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=${A4.width}, initial-scale=1" />
<style>${css}
  .settlement tr:last-child td { color: ${remaining > 0 ? colors.late : colors.paid}; }
</style>
</head>
<body>
  <div class="top">
    ${image(profile.logoUrl, 'logo') || `<div class="brand">${landlord ?? escape(appName)}</div>`}
    <div class="number">N° <b>${escape(receipt.number)}</b><br />Émise le ${issued}</div>
  </div>

  <h1>${receiptTitle(view)}</h1>

  <div class="parties">
    <div><span class="role">Bailleur</span><br /><span class="name">${landlord ?? '—'}</span>${lines([profile.address, profile.phone])}</div>
    <div class="tenant"><span class="role">Locataire</span><br /><span class="name">${tenantName}</span>${lines([tenant?.phone])}</div>
  </div>

  <table>${tableRows(housingRows(view))}</table>

  <p class="statement">${statement}</p>

  <table class="settlement">
    <thead><tr><th colspan="2">Détail du règlement</th></tr></thead>
    <tbody>${tableRows(settlementRows(view))}</tbody>
  </table>

  <div class="sign">
    <div>Fait le ${issued}</div>
    <div class="landlord">Signature du bailleur${image(profile.signatureUrl, 'signature')}</div>
  </div>

  <p class="foot">Document généré par ${escape(appName)}. À conserver.</p>
</body>
</html>`;
}
