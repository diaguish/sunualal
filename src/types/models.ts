/**
 * Modèle de données partagé de Keur Clair.
 *
 * Conventions :
 * - Les montants sont des entiers en FCFA (pas de centimes).
 * - Les dates sont des chaînes ISO "YYYY-MM-DD" ; les périodes de loyer sont "YYYY-MM".
 * - Les identifiants sont des chaînes (compatibles avec un futur backend).
 *
 * Toute modification de ce fichier impacte les deux parties de l'app : en discuter avant.
 */
import type { ReceiptColor } from '@/theme';


export type ID = string;

export type PropertyType = 'immeuble' | 'maison_entiere' | 'maison_chambres' | 'local_commercial';

/** Un bien : immeuble, maison, local… */
export interface Property {
  id: ID;
  name: string; // « Résidence Teranga »
  type: PropertyType;
  address: string; // « Mermoz, Dakar »
}

/** Une unité louable dans un bien : appartement, chambre, boutique… */
export interface Unit {
  id: ID;
  propertyId: ID;
  label: string; // « B1 », « RDC 2 », « Chambre 3 »
  floor?: string; // « Niv. B », « 2e étage »
  description?: string; // type de logement (« F2 ») ou texte libre (« Studio »)
  rent: number; // loyer mensuel de référence
}

export interface Tenant {
  id: ID;
  fullName: string;
  phone: string; // format international : +221 77 123 45 67
}

/** Un bail relie un locataire à une unité. */
export interface Lease {
  id: ID;
  unitId: ID;
  tenantId: ID;
  rent: number;
  dueDay: number; // jour du mois où le loyer est dû (1–28)
  startDate: string;
  endDate: string; // fin prévue ; `NO_END_DATE` (domain/lease) si le bail n'en a pas
  /** Jour du départ. Absent tant que le locataire occupe le lot, même si `endDate` est passée. */
  endedOn?: string;
}

export type PaymentMethod = 'wave' | 'orange_money' | 'especes' | 'virement';

/**
 * `confirme` : encaissé et vérifié par le propriétaire.
 * `a_verifier` : déclaré par le locataire (Wave / Orange Money), en attente de confirmation.
 * `annule` : saisi par erreur puis annulé ; gardé pour mémoire, il ne compte plus nulle part.
 */
export type PaymentStatus = 'confirme' | 'a_verifier' | 'annule';

export interface Payment {
  id: ID;
  leaseId: ID;
  period: string; // mois de loyer concerné, "YYYY-MM"
  amount: number;
  method: PaymentMethod;
  reference?: string; // référence de transaction Wave / OM
  status: PaymentStatus;
  paidAt: string;
  /** Moment de l'enregistrement : le même pour tous les mois réglés d'un coup (voir `sameSettlement`). */
  recordedAt?: string;
}

/** Règlement à enregistrer ; il sera réparti sur les mois dus. */
export interface SettlementInput extends Omit<Payment, 'id' | 'period' | 'status' | 'recordedAt'> {
  /** UUID choisi par l'écran et gardé d'un essai à l'autre : un même règlement n'est jamais compté deux fois. */
  requestId: ID;
}

/** Quittance générée pour un paiement confirmé. */
export interface Receipt {
  id: ID;
  paymentId: ID;
  number: string; // « Q-2026-10-0012 »
  issuedAt: string;
}

export type ExpenseCategory = 'travaux' | 'entretien' | 'charges' | 'taxes' | 'autre';

export interface Expense {
  id: ID;
  propertyId: ID;
  unitId?: ID;
  label: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
}

/** Statut d'une unité pour une période donnée (couleurs de la grille des lots). */
export type RentStatus = 'paye' | 'en_retard' | 'a_verifier' | 'a_payer' | 'libre';

/** Profil du propriétaire (Mon espace → Paramètres), repris sur les quittances et les demandes de paiement. */
export interface Profile {
  fullName: string; // vide tant qu'il n'est pas renseigné
  waveNumber?: string; // « +221 77 123 45 67 »
  orangeMoneyNumber?: string;
  /** Adresse de l'image, à mettre dans `<Image>` ou dans le `<img>` d'un PDF. Valable une heure : ne pas la garder. */
  logoUrl?: string;
  signatureUrl?: string;
  /** Coordonnées écrites en haut des quittances. */
  address?: string;
  phone?: string; // « +221 77 123 45 67 »
  /** Modèle de quittance choisi ; absent = `classique`. */
  receiptStyle?: ReceiptStyle;
  /** Couleur des quittances ; absente = `vert`. */
  receiptColor?: ReceiptColor;
}

export type ReceiptStyle = 'classique' | 'moderne' | 'sobre' | 'encadre';

export type ProfileImage = 'logo' | 'signature';

/** Ton du message de relance. */
export type ReminderTone = 'amical' | 'ferme' | 'mise_en_demeure';
