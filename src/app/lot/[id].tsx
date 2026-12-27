import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Screen } from '@/components/ui';
import * as api from '@/data/api';
import { isCurrentLease } from '@/domain/lease';
import { LotErrors, LotValues, parseLot } from '@/features/patrimoine/lot-form';
import { LotFields } from '@/features/patrimoine/LotFields';
import { useData } from '@/hooks/use-data';
import { colors, spacing, typography } from '@/theme';
import type { Property, Unit } from '@/types/models';

/** Modifier un lot existant : son nom, son étage, son type de logement et son loyer. Pas de maquette. */
export default function ModifierLotScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, loading } = useData(async () => {
    const [units, leases, properties] = await Promise.all([api.listUnits(), api.listLeases(), api.listProperties()]);
    const unit = units.find((u) => u.id === id);
    return {
      unit,
      property: properties.find((p) => p.id === unit?.propertyId),
      otherLabels: units.filter((u) => u.propertyId === unit?.propertyId && u.id !== id).map((u) => u.label),
      rented: leases.some((l) => l.unitId === id && isCurrentLease(l)),
    };
  }, [id]);

  if (loading || !data) return <Screen edges={['top', 'bottom']}>{null}</Screen>;
  if (!data.unit) {
    return (
      <Screen edges={['top', 'bottom']}>
        <Text style={[typography.body, styles.text]}>Ce lot n’existe pas.</Text>
        <Button label="Retour" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }
  return (
    <EditForm
      key={data.unit.id}
      unit={data.unit}
      property={data.property}
      otherLabels={data.otherLabels}
      rented={data.rented}
    />
  );
}

interface EditFormProps {
  unit: Unit;
  property: Property | undefined;
  otherLabels: string[];
  rented: boolean;
}

function EditForm({ unit, property, otherLabels, rented }: EditFormProps) {
  const [values, setValues] = useState<LotValues>({
    label: unit.label,
    floor: unit.floor ?? '',
    description: unit.description ?? '',
    rent: String(unit.rent),
  });
  const [errors, setErrors] = useState<LotErrors>({});
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const change = (changes: Partial<LotValues>) => {
    setValues((v) => ({ ...v, ...changes }));
    setErrors((e) => ({
      ...e,
      ...('label' in changes ? { label: undefined } : {}),
      ...('rent' in changes ? { rent: undefined } : {}),
    }));
  };

  const save = async () => {
    const parsed = parseLot(values, otherLabels);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      return;
    }
    setSaveError(undefined);
    setSaving(true);
    try {
      await api.updateUnit(unit.id, parsed.lot);
      router.back();
    } catch {
      setSaveError("Le lot n'a pas pu être enregistré. Réessayez.");
      setSaving(false);
    }
  };

  return (
    <Screen scroll={false} edges={['top', 'bottom']} contentStyle={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        <View>
          <Text style={[typography.title, styles.text]}>Modifier ce lot</Text>
          <Text style={[typography.caption, styles.muted]}>{property?.name}</Text>
        </View>

        <LotFields propertyType={property?.type} values={values} onChange={change} errors={errors} />

        {rented && (
          <Text style={[typography.caption, styles.muted]}>
            Ce lot est loué : son bail garde le loyer en cours. Le nouveau loyer servira pour le prochain locataire.
          </Text>
        )}

        {saveError && <Text style={[typography.body, styles.error]}>{saveError}</Text>}
        <View style={styles.actions}>
          <Button label="Annuler" variant="secondary" style={styles.action} onPress={() => router.back()} />
          <Button label="Enregistrer" style={styles.submit} disabled={saving} onPress={save} />
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  content: { padding: spacing.lg, gap: spacing.lg },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { alignSelf: 'auto' },
  submit: { flex: 1, alignSelf: 'auto' },
});
