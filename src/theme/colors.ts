/**
 * Palette Keur Clair, relevée sur la maquette Figma.
 * Ne jamais écrire une couleur en dur dans un écran : toujours passer par `colors`.
 */
export const colors = {
  // Marque
  primary: '#1B3D2C', // vert foncé : en-tête Accueil, boutons principaux, titres
  primarySoft: '#E3EDE6', // fond vert pâle (grille des lots, avatars)
  accent: '#D9BE86', // doré : bouton « Encaisser », onglet actif, barre de progression
  accentSoft: '#F4E9D2', // fond doré pâle (pastilles de date, avatars)

  // Surfaces
  background: '#EEECE3', // fond crème des écrans
  surface: '#FFFFFF', // cartes
  border: '#E2DED3',

  // Texte
  text: '#1B3D2C',
  textMuted: '#6E7570',
  textOnPrimary: '#FFFFFF',

  // Statuts de loyer
  paid: '#2E7D57',
  late: '#C0392B',
  lateSoft: '#FBE3E1',
  toVerify: '#D4A62A',
  toVerifySoft: '#FBF1D9',
  toPay: '#C9C9C4',
  free: '#9AA19C',

  badge: '#C0392B', // pastille rouge de notification
} as const;

/** Couleurs proposées pour les quittances : `main` pour les titres et les bandeaux, `soft` pour les fonds. */
export const receiptColors = {
  vert: { main: colors.primary, soft: colors.primarySoft },
  emeraude: { main: '#0F6B4F', soft: '#E2EDEA' },
  olive: { main: '#5A6322', soft: '#EBECE4' },
  turquoise: { main: '#0F6670', soft: '#E2EDEE' },
  ciel: { main: '#1F6FA8', soft: '#E4EEF5' },
  bleu: { main: '#1F3F73', soft: '#E4E8EE' },
  marine: { main: '#003E6B', soft: '#E0E7ED' },
  indigo: { main: '#3A3F9E', soft: '#E7E8F3' },
  violet: { main: '#4B2E73', soft: '#E9E6EE' },
  prune: { main: '#6B2458', soft: '#EDE5EB' },
  rose: { main: '#A8326B', soft: '#F5E6ED' },
  bordeaux: { main: '#7A1F2E', soft: '#EFE4E6' },
  rouge: { main: '#B02A2A', soft: '#F6E5E5' },
  orange: { main: '#B4500F', soft: '#F6EAE2' },
  terracotta: { main: '#9A4A22', soft: '#F3E9E4' },
  marron: { main: '#5C3A24', soft: '#EBE7E5' },
  ardoise: { main: '#46525E', soft: '#E9EAEC' },
  noir: { main: '#222222', soft: '#E4E4E4' },
} as const;

export type ReceiptColorName = keyof typeof receiptColors;

/** Une couleur proposée, ou n'importe quelle autre : « #1F6FA8 ». */
export type ReceiptColor = ReceiptColorName | `#${string}`;

export type ColorName = keyof typeof colors;
