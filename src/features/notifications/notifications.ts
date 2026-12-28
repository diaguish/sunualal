import type { Href } from 'expo-router';

import * as api from '@/data/api';
import { PAYMENT_METHOD_LABELS } from '@/domain/rent';
import { buildArrears } from '@/features/argent/arrears';
import { buildTenantEntries } from '@/features/patrimoine/tenants';
import { buildUnitViews } from '@/features/patrimoine/units';
import type { ColorName } from '@/theme';
import { formatDate, formatFCFA } from '@/utils/format';

/** Une chose à traiter : combien, de quoi il s'agit, et l'écran où s'en occuper. */
export interface Notification {
  id: 'retards' | 'reliquats' | 'a-confirmer' | 'baux' | 'vacants';
  count: number;
  title: string; // « 3 loyers en retard »
  detail: string; // « 550 000 FCFA à recouvrer »
  href: Href;
  color: ColorName;
  background: ColorName;
}

const plural = (count: number, one: string, many: string) => `${count} ${count > 1 ? many : one}`;

/**
 * Ce qui attend le propriétaire, calculé à partir de ses données : rien n'est enregistré,
 * une ligne disparaît d'elle-même une fois le problème réglé.
 */
export async function loadNotifications(): Promise<Notification[]> {
  const [today, period, properties, units, leases, tenants, payments] = await Promise.all([
    api.getToday(),
    api.getCurrentPeriod(),
    api.listProperties(),
    api.listUnits(),
    api.listLeases(),
    api.listTenants(),
    api.listPayments(),
  ]);
  const { current, previous } = buildArrears(leases, tenants, units, properties, payments, period, today).summary;
  const views = buildUnitViews(units, leases, tenants, payments, period, today);
  const ending = buildTenantEntries(views, properties, payments, period, today)
    .filter((e) => e.endingSoon)
    .sort((a, b) => a.lease.endDate.localeCompare(b.lease.endDate));
  const declared = payments.filter((p) => p.status === 'a_verifier');
  const vacant = views.filter((v) => v.status === 'libre');

  const items: Notification[] = [
    {
      id: 'retards',
      count: current.count,
      title: plural(current.count, 'loyer en retard', 'loyers en retard'),
      detail: `${formatFCFA(current.amount)} à recouvrer`,
      href: '/espace/relances',
      color: 'late',
      background: 'lateSoft',
    },
    {
      id: 'reliquats',
      count: previous.count,
      title: plural(previous.count, 'reliquat des mois précédents', 'reliquats des mois précédents'),
      detail: `${formatFCFA(previous.amount)} encore dus`,
      href: '/argent/reliquats',
      color: 'late',
      background: 'lateSoft',
    },
  ];

  if (declared.length > 0) {
    const lease = leases.find((l) => l.id === declared[0].leaseId);
    const tenant = tenants.find((t) => t.id === lease?.tenantId);
    items.push({
      id: 'a-confirmer',
      count: declared.length,
      title: plural(declared.length, 'paiement à confirmer', 'paiements à confirmer'),
      detail: `${PAYMENT_METHOD_LABELS[declared[0].method]} déclaré par ${tenant?.fullName ?? 'un locataire'}`,
      href: '/argent',
      color: 'toVerify',
      background: 'toVerifySoft',
    });
  }
  if (ending.length > 0) {
    const { tenant, lease } = ending[0];
    items.push({
      id: 'baux',
      count: ending.length,
      title: plural(ending.length, 'bail à renouveler', 'baux à renouveler'),
      detail: `${tenant.fullName} : fin le ${formatDate(lease.endDate, true)}`,
      href: '/locataires',
      color: 'primary',
      background: 'accentSoft',
    });
  }
  items.push({
    id: 'vacants',
    count: vacant.length,
    title: plural(vacant.length, 'lot vacant à louer', 'lots vacants à louer'),
    detail: `${formatFCFA(vacant.reduce((sum, v) => sum + v.unit.rent, 0))} / mois non perçus`,
    href: '/immeubles',
    color: 'primary',
    background: 'primarySoft',
  });

  return items.filter((item) => item.count > 0);
}
