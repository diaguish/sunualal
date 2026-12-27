import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button, Card } from '@/components/ui';
import * as api from '@/data/api';
import { isCurrentLease } from '@/domain/lease';
import { ConfirmAction } from '@/features/patrimoine/ConfirmAction';
import { EditScreen } from '@/features/patrimoine/EditScreen';
import { FormField } from '@/features/patrimoine/FormField';
import { useData } from '@/hooks/use-data';
import { colors, spacing, typography } from '@/theme';
import type { Property } from '@/types/models';

/** Modifier le nom et l'adresse d'un bien, ou le supprimer. Pas de maquette. */
export default function BienScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading, error, reload } = useData(async () => {
    const [property, units, leases, payments, expenses] = await Promise.all([
      api.getProperty(id),
      api.listUnits(id),
      api.listLeases(),
      api.listPayments(),
      api.listExpenses(),
    ]);
    const own = leases.filter((l) => units.some((u) => u.id === l.unitId));
    return {
      property,
      unitCount: units.length,
      rentedCount: own.filter(isCurrentLease).length,
      hasMoney: payments.some((p) => own.some((l) => l.id === p.leaseId)) || expenses.some((e) => e.propertyId === id),
    };
  }, [id]);
  // Suppression refusée par la base : un paiement ou une dépense a été enregistré entre-temps.
  const [refused, setRefused] = useState(false);

  if (!data?.property) {
    return (
      <EditScreen title="Bien">
        {!loading && (
          <Text style={[typography.body, styles.muted]}>
            {error ? 'Ce bien n’a pas pu être chargé.' : 'Ce bien n’existe pas.'}
          </Text>
        )}
        {error && <Button label="Réessayer" onPress={reload} />}
        <Button label="Retour" variant="secondary" onPress={close} />
      </EditScreen>
    );
  }

  const { property, unitCount, rentedCount } = data;
  const remove = async () => {
    if (await api.deleteProperty(property.id)) close();
    else setRefused(true);
  };

  return (
    <EditScreen title="Modifier le bien" subtitle={property.name}>
      <PropertyForm key={property.id} property={property} />

      <Card style={styles.card}>
        <Text style={[typography.heading, styles.text]}>Supprimer</Text>
        {data.hasMoney || refused ? (
          <Text style={[typography.body, styles.muted]}>
            Ce bien a des paiements ou des dépenses enregistrés : il ne peut pas être supprimé, pour garder
            l’historique.
          </Text>
        ) : (
          <ConfirmAction
            label="Supprimer le bien"
            message={[
              `${property.name} sera supprimé définitivement, avec ${unitCount > 1 ? `ses ${unitCount} lots` : 'son lot'}.`,
              rentedCount > 0
                ? `Baux supprimés aussi : ${rentedCount}. Les locataires restent enregistrés, sans lot.`
                : '',
            ]
              .filter(Boolean)
              .join(' ')}
            confirmLabel="Supprimer"
            onConfirm={remove}
          />
        )}
      </Card>
    </EditScreen>
  );
}

/** Ouvert par un lien direct, il n'y a rien dessous : on va à la liste. */
const close = () => (router.canGoBack() ? router.back() : router.replace('/immeubles'));

function PropertyForm({ property }: { property: Property }) {
  const [name, setName] = useState(property.name);
  const [address, setAddress] = useState(property.address);
  const [errors, setErrors] = useState<{ name?: string; address?: string }>({});
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const changes = { name: name.trim(), address: address.trim() };
    if (!changes.name || !changes.address) {
      setErrors({
        name: changes.name ? undefined : 'Indiquez le nom du bien.',
        address: changes.address ? undefined : "Indiquez l'adresse.",
      });
      return;
    }
    setFailed(false);
    setSaving(true);
    try {
      await api.updateProperty(property.id, changes);
      close();
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  return (
    <Card style={styles.card}>
      <FormField
        label="Nom du bien"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setErrors((e) => ({ ...e, name: undefined }));
        }}
        placeholder="Résidence Teranga"
        autoCapitalize="sentences"
        error={errors.name}
      />
      <FormField
        label="Adresse"
        value={address}
        onChangeText={(text) => {
          setAddress(text);
          setErrors((e) => ({ ...e, address: undefined }));
        }}
        placeholder="Mermoz, Dakar"
        autoCapitalize="sentences"
        error={errors.address}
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
