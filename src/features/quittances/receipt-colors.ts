import { colors, ReceiptColor, ReceiptColorName, receiptColors } from '@/theme';

export const RECEIPT_COLOR_LABELS: Record<ReceiptColorName, string> = {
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

export const COLOR_NAMES = Object.keys(receiptColors) as ReceiptColorName[];

export interface ReceiptPalette {
  /** La couleur choisie : bandeaux et traits. */
  main: string;
  /** Fond pâle des totaux. */
  soft: string;
  /** Texte posé sur `main` : blanc ou noir, le plus lisible des deux. */
  onMain: string;
  /** Titres sur fond blanc : `main`, foncée juste ce qu'il faut pour rester lisible. */
  title: string;
}

/** Contraste minimal d'un texte lisible (norme WCAG AA). */
const READABLE = 4.5;
const SOFT = 0.12;

type Rgb = number[];

const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const toHex = (rgb: Rgb): `#${string}` =>
  `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase()}`;

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((v) => (v <= 10 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const soften = (rgb: Rgb, strength: number) => toHex(rgb.map((v) => 255 - (255 - v) * strength));

/** Gris très clair des lignes du modèle « Sobre ». */
export const ROW_GREY = soften(toRgb(receiptColors.noir.main), 0.05);

const contrastWithWhite = (rgb: Rgb) => 1.05 / (luminance(rgb) + 0.05);

/** Un code saisi à la main : « 1f6fa8 » → « #1F6FA8 » ; `undefined` s'il n'est pas complet. */
export function parseColorCode(text: string): `#${string}` | undefined {
  const digits = /^\s*#?([0-9a-f]{6})\s*$/i.exec(text)?.[1];
  return digits ? `#${digits.toUpperCase()}` : undefined;
}

/** Les teintes d'une couleur ; le vert si elle est absente ou inconnue (version plus récente de l'app). */
export function receiptPalette(color: ReceiptColor | undefined): ReceiptPalette {
  const named = receiptColors[color as ReceiptColorName];
  const code = named ? undefined : parseColorCode(color ?? '');
  if (!code) {
    const { main, soft } = named ?? receiptColors.vert;
    return { main, soft, onMain: colors.textOnPrimary, title: main };
  }
  const rgb = toRgb(code);
  const contrastWithInk = contrastWithWhite(toRgb(receiptColors.noir.main)) / contrastWithWhite(rgb);
  const whiteIsBetter = contrastWithWhite(rgb) >= contrastWithInk;
  let title = rgb;
  while (contrastWithWhite(title) < READABLE) title = title.map((v) => Math.floor(v * 0.95));
  return {
    main: code,
    soft: soften(rgb, SOFT),
    onMain: whiteIsBetter ? colors.textOnPrimary : receiptColors.noir.main,
    title: toHex(title),
  };
}

export const colorLabel = (color: ReceiptColor) =>
  RECEIPT_COLOR_LABELS[color as ReceiptColorName] ?? parseColorCode(color) ?? RECEIPT_COLOR_LABELS.vert;

const HUES = Array.from({ length: 24 }, (_, i) => i * 15);
const LIGHTNESS = [0.18, 0.28, 0.38, 0.48, 0.6, 0.72, 0.84];
const SATURATION = 0.75;

const fromHsl = (hue: number, saturation: number, lightness: number) => {
  const spread = saturation * Math.min(lightness, 1 - lightness);
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return 255 * (lightness - spread * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return toHex([channel(0), channel(8), channel(4)]);
};

/** Toute la palette, une colonne par teinte, du foncé au clair ; les gris à la fin. */
export const COLOR_COLUMNS = [
  ...HUES.map((hue) => LIGHTNESS.map((lightness) => fromHsl(hue, SATURATION, lightness))),
  LIGHTNESS.map((lightness) => fromHsl(0, 0, lightness)),
];
