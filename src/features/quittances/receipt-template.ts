import { A4, receiptHtml } from '@/features/argent/receipt-pdf';
import type { ReceiptView } from '@/features/argent/receipts';
import { colors, receiptColors } from '@/theme';
import type { Profile, ReceiptColor, ReceiptStyle } from '@/types/models';

export const RECEIPT_STYLES: { key: ReceiptStyle; label: string }[] = [
  { key: 'classique', label: 'Classique' },
  { key: 'moderne', label: 'Moderne' },
  { key: 'sobre', label: 'Sobre' },
  { key: 'encadre', label: 'Encadré' },
];

export const RECEIPT_COLORS: { key: ReceiptColor; label: string }[] = [
  { key: 'vert', label: 'Vert' },
  { key: 'bleu', label: 'Bleu' },
  { key: 'bordeaux', label: 'Bordeaux' },
  { key: 'terracotta', label: 'Terracotta' },
  { key: 'violet', label: 'Violet' },
  { key: 'noir', label: 'Noir' },
];

/** Couleurs de fond imprimées, et espaces resserrés : avec logo et signature, tout tient sur une page A4. */
const commonCss = (main: string, soft: string) => `
    * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { padding-top: 32px; padding-bottom: 20px; line-height: 1.35; color: ${receiptColors.noir.main}; }
    .logo, .signature { max-height: 52px; }
    .top { padding-bottom: 12px; border-color: ${main}; }
    .brand, .amount .value { color: ${main}; }
    .contact { margin: 2px 0 8px; font-size: 11px; color: ${colors.textMuted}; }
    .amount .value { font-size: 25px; }
    table { margin-top: 16px; }
    td { padding: 5px 0; }
    .amount { margin-top: 16px; padding: 12px 20px; background: ${soft}; }
    .statement { margin-top: 16px; margin-bottom: 0; }
    .sign { margin-top: 20px; }
    .foot { margin-top: 12px; margin-bottom: 0; }`;

/** L'habillage de chaque modèle, posé sur la quittance classique : le contenu reste le même partout. */
const STYLE_CSS: Record<ReceiptStyle, (main: string, soft: string) => string> = {
  classique: () => '',
  moderne: (main) => `
    body { padding-top: 0; }
    .top { margin: 0 -52px; padding: 28px 52px 18px; background: ${main}; border-bottom: 6px solid ${colors.accent}; }
    .top, .top .brand, .top .contact, .top .kind { color: ${colors.textOnPrimary}; }
    .logo { background: ${colors.surface}; border-radius: 8px; padding: 6px; }
    .amount { background: ${colors.accentSoft}; }`,
  sobre: (main) => `
    body { font-family: 'Times New Roman', Times, serif; }
    .contact, .kind, td.label, .sign div, .foot { color: ${receiptColors.noir.main}; }
    .top { border-bottom-width: 1px; }
    .amount { background: none; border-top: 1px solid ${main}; border-bottom: 1px solid ${main}; border-radius: 0; padding-left: 0; }`,
  encadre: (main, soft) => `
    body { padding: 24px; }
    body::before { content: ''; position: absolute; top: 24px; left: 24px; right: 24px; height: ${A4.height - 48}px;
                   border: 3px double ${main}; border-radius: 6px; }
    .top, table, .amount, .statement, .sign, .foot { margin-left: 28px; margin-right: 28px; }
    .top { margin-top: 16px; }
    table { width: calc(100% - 56px); }
    td { border: 1px solid ${colors.border}; padding: 5px 12px; }
    td.label { background: ${soft}; }`,
};

/** L'adresse vient de la saisie : on l'échappe avant de la mettre dans le HTML. */
const escape = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Page HTML de la quittance avec le modèle, la couleur et les coordonnées du propriétaire, à convertir en PDF.
 * Mêmes paramètres que `receiptHtml`, dont elle garde le contenu.
 */
export function receiptDocumentHtml(view: ReceiptView, appName: string, profile: Profile): string {
  const { main, soft } = receiptColors[profile.receiptColor ?? 'vert'];
  const css = commonCss(main, soft) + STYLE_CSS[profile.receiptStyle ?? 'classique'](main, soft);
  const contact = [profile.address, profile.phone && `Tél. ${profile.phone}`]
    .filter((line) => !!line)
    .map((line) => escape(line as string))
    .join('<br />');
  // Les coordonnées vont sous le nom, juste avant « Quittance de loyer ».
  const title = '<div class="kind">';
  return receiptHtml(view, appName, profile)
    .replace('</head>', () => `<style>${css}</style></head>`)
    .replace(title, () => (contact ? `<div class="contact">${contact}</div>${title}` : title));
}
