import { previousPeriods, rentPunctuality } from '@/domain/rent';
import type { Lease, Payment, Property, Tenant } from '@/types/models';

import type { MonthRegularity } from './RegularityDots';
import type { UnitView } from './units';

/** En dessous de ce nombre de jours, un bail est signalé « fin de bail proche ». */
const LEASE_ENDING_SOON_DAYS = 90;

/** Nombre de mois passés affichés dans les points de régularité. */
const REGULARITY_MONTHS = 5;

/** Une ligne de la liste : un locataire avec le lot qu'il occupe. */
export interface TenantEntry {
  tenant: Tenant;
  lease: Lease;
  /** Lot occupé et situation du loyer. */
  view: UnitView;
  propertyName: string;
  /** Loyer en retard sur la période en cours. */
  unpaid: boolean;
  /** Jours restants avant la fin du bail ; négatif si le bail est terminé. */
  daysLeft: number;
  endingSoon: boolean;
  /** Comment les derniers loyers ont été payés, du plus ancien au plus récent ; vide pour un nouveau locataire. */
  regularity: MonthRegularity[];
}

export function buildTenantEntries(
  views: UnitView[],
  properties: Property[],
  payments: Payment[],
  period: string,
  today: string,
): TenantEntry[] {
  return views.flatMap((view) => {
    const { unit, lease, tenant, status } = view;
    if (!lease || !tenant) return [];
    const daysLeft = Math.ceil((Date.parse(lease.endDate) - Date.parse(today)) / 86_400_000);
    return [
      {
        tenant,
        lease,
        view,
        propertyName: properties.find((p) => p.id === unit.propertyId)?.name ?? '',
        unpaid: status === 'en_retard',
        daysLeft,
        endingSoon: daysLeft <= LEASE_ENDING_SOON_DAYS,
        regularity: previousPeriods(period, REGULARITY_MONTHS).flatMap((month) => {
          const punctuality = rentPunctuality(lease, month, payments);
          return punctuality === 'hors_bail' ? [] : [{ period: month, punctuality }];
        }),
      },
    ];
  });
}

/** « dans 47 jours », ou « Bail terminé » une fois la date passée. */
export function remainingLabel(daysLeft: number): string {
  if (daysLeft < 0) return 'Bail terminé';
  if (daysLeft === 0) return "Se termine aujourd'hui";
  return `dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}`;
}

/** Minuscules et sans accents, pour que « mariama ba » trouve « Mariama Bâ ». */
const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();

/** Chaque mot cherché se trouve dans le texte. */
function containsWords(text: string, query: string): boolean {
  const target = normalize(text);
  return normalize(query)
    .split(/\s+/)
    .every((word) => target.includes(word));
}

/** Recherche sur le nom du locataire, le lot et le bien. */
export const matchesSearch = (entry: TenantEntry, query: string): boolean =>
  containsWords(`${entry.tenant.fullName} ${entry.view.unit.label} ${entry.propertyName}`, query);

/** Un locataire déjà enregistré, qu'on peut choisir pour louer un lot. */
export interface TenantChoice {
  tenant: Tenant;
  /** Lots qu'il occupe déjà ; vide s'il n'en loue aucun. */
  units: string[];
}

/** Tous les locataires, par ordre alphabétique, y compris ceux qui n'ont pas de bail. */
export const buildTenantChoices = (tenants: Tenant[], views: UnitView[]): TenantChoice[] =>
  tenants
    .map((tenant) => ({
      tenant,
      units: views.filter((v) => v.lease?.tenantId === tenant.id).map((v) => v.unit.label),
    }))
    .sort((a, b) => a.tenant.fullName.localeCompare(b.tenant.fullName, 'fr'));

/** Locataires enregistrés sans bail en cours : partis, ou dont le bien a été supprimé. */
export const withoutLease = (choices: TenantChoice[]): TenantChoice[] => choices.filter((c) => c.units.length === 0);

/** Recherche sur le nom ou le numéro (« 771234567 » trouve « +221 77 123 45 67 »). */
export const matchesChoice = ({ tenant }: TenantChoice, query: string): boolean =>
  containsWords(`${tenant.fullName} ${tenant.phone} ${tenant.phone.replace(/\D/g, '')}`, query);
