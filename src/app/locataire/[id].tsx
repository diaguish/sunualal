import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button, Card } from '@/components/ui';
import * as api from '@/data/api';
import { isCurrentLease } from '@/domain/lease';
import { ConfirmAction } from '@/features/patrimoine/ConfirmAction';
import { EditScreen } from '@/features/patrimoine/EditScreen';
import { EndLeaseCard } from '@/features/patrimoine/EndLeaseCard';
import { FormField } from '@/features/patrimoine/FormField';
import { parseIdentity, TenantFormErrors } from '@/features/patrimoine/tenant-form';
import { useData } from '@/hooks/use-data';
import { colors, spacing, typography } from '@/theme';
import type { Tenant } from '@/types/models';

/** Modifier un locataire, terminer son bail ou le supprimer. Pas de maquette. */
export default function LocataireScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, error, reload } = useData(async () => {
    const [today, period, tenant, leases, payments, units, properties] = await Promise.all([
      api.getToday(),
      api.getCurrentPeriod(),
      api.getTenant(id),
      api.listLeases(),
      api.listPayments(),
      api.listUnits(),
      api.listProperties(),
    ]);
    const own = leases.filter((l) => l.tenantId === id);
    const current = own.filter(isCurrentLease).map((lease) => {
      const unit = units.find((u) => u.id === lease.unitId);
      const property = properties.find((p) => p.id === unit?.propertyId);
      return { lease, place: [property?.name, unit?.label].filter(Boolean).join(' · ') };
    });
    return { today, period, tenant, current, payments, hasPayments: payments.some((p) => own.some((l) => l.id === p.leaseId)) };
  }, [id]);
  // Suppression refusée par la base : un paiement a été enregistré entre-temps.
  const [refused, setRefused] = useState(false);

  if (!data?.tenant) {
    return (
      <EditScreen title="Locataire">
        {!loading && (
          <Text style={[typography.body, styles.muted]}>
            {error ? 'Ce locataire n’a pas pu être chargé.' : 'Ce locataire n’existe pas.'}
          </Text>
        )}
        {error && <Button label="Réessayer" onPress={reload} />}
        <Button label="Retour" variant="secondary" onPress={close} />
      </EditScreen>
    );
  }

  const { tenant, current } = data;
  const remove = async () => {
    if (await api.deleteTenant(tenant.id)) close();
    else setRefused(true);
  };

  return (
    <EditScreen title="Modifier le locataire" subtitle={tenant.fullName}>
      <IdentityForm key={tenant.id} tenant={tenant} />

      {current.map(({ lease, place }) => (
        <EndLeaseCard
          key={lease.id}
          lease={lease}
          place={place}
          payments={data.payments}
          period={data.period}
          today={data.today}
          onEnded={reload}
        />
      ))}

      <Card style={styles.card}>
        <Text style={[typography.heading, styles.text]}>Supprimer</Text>
        {data.hasPayments || refused ? (
          <Text style={[typography.body, styles.muted]}>
            Ce locataire a des paiements enregistrés : il ne peut pas être supprimé, pour garder l’historique et les
            quittances.{current.length > 0 ? ' S’il part, terminez son bail.' : ''}
          </Text>
        ) : (
          <ConfirmAction
            label="Supprimer le locataire"
            message={`${tenant.fullName} sera supprimé définitivement${current.length > 0 ? ', avec son bail. Le lot redevient libre' : ''}.`}
            confirmLabel="Supprimer"
            onConfirm={remove}
          />
        )}
      </Card>
    </EditScreen>
  );
}

/** Ouvert par un lien direct, il n'y a rien dessous : on va à la liste. */
const close = () => (router.canGoBack() ? router.back() : router.replace('/locataires'));

function IdentityForm({ tenant }: { tenant: Tenant }) {
  const [fullName, setFullName] = useState(tenant.fullName);
  const [phone, setPhone] = useState(tenant.phone);
  const [errors, setErrors] = useState<Pick<TenantFormErrors, 'fullName' | 'phone'>>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const parsed = parseIdentity(fullName, phone);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      return;
    }
    setFailed(false);
    setSaving(true);
    try {
      await api.updateTenant(tenant.id, parsed.tenant);
      close();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  return (
    <Card style={styles.card}>
      <FormField
        label="Nom complet"
        value={fullName}
        onChangeText={(text) => {
          setFullName(text);
          setErrors((e) => ({ ...e, fullName: undefined }));
        }}
        placeholder="Awa Ndiaye"
        autoCapitalize="words"
        error={errors.fullName}
      />
      <FormField
        label="Téléphone"
        value={phone}
        onChangeText={(text) => {
          setPhone(text);
          setErrors((e) => ({ ...e, phone: undefined }));
        }}
        placeholder="77 123 45 67"
        keyboardType="phone-pad"
        error={errors.phone}
      />
      {failed && <Text style={[typography.body, styles.error]}>L’enregistrement n’a pas abouti. Réessayez.</Text>}
      <Button label={saving ? 'Enregistrement…' : 'Enregistrer'} fullWidth disabled={saving} onPress={save} />
      <Button label="Annuler" variant="secondary" fullWidth disabled={saving} onPress={close} />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
});
