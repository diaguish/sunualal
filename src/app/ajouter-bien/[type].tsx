import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Screen } from '@/components/ui';
import * as api from '@/data/api';
import { FormField } from '@/features/patrimoine/FormField';
import { HousingTypeField } from '@/features/patrimoine/HousingTypeField';
import { hasHousingType, LotErrors, LotValues } from '@/features/patrimoine/lot-form';
import { LotFields } from '@/features/patrimoine/LotFields';
import {
  buildLots,
  lotCount,
  parsePropertyForm,
  PROPERTY_FORMS,
  PropertyFormErrors,
  PropertyFormValues,
} from '@/features/patrimoine/property-form';
import { colors, spacing, typography } from '@/theme';
import type { Property, PropertyType } from '@/types/models';

/** Formulaire adapté à chaque type de bien. Maquette : « Ajouter un bien — maison en chambres ». */
export default function FormulaireBienScreen() {
  const { type } = useLocalSearchParams<{ type: PropertyType }>();
  const form = PROPERTY_FORMS[type];

  const [values, setValues] = useState<PropertyFormValues>({ name: '', address: '', count: '', rent: '' });
  const [housingType, setHousingType] = useState('');
  const [lotEdits, setLotEdits] = useState<Record<number, Partial<LotValues>>>({});
  const [errors, setErrors] = useState<PropertyFormErrors>({});
  const [lotErrors, setLotErrors] = useState<Record<number, LotErrors>>({});
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);
  // Bien déjà créé par un essai interrompu avant ses lots : réessayer ne doit pas le créer deux fois.
  const created = useRef<Property>(undefined);

  // Adresse saisie à la main avec un type inconnu : `form` est alors vide.
  if (!form) {
    return (
      <Screen edges={['bottom']}>
        <Text style={[typography.body, styles.text]}>Ce type de bien n’existe pas.</Text>
        <Button label="Retour" variant="secondary" onPress={() => router.back()} />
      </Screen>
    );
  }

  const lots = buildLots(type, lotCount(type, values.count), lotEdits, housingType);

  const set = (key: keyof PropertyFormValues) => (text: string) => {
    setValues((v) => ({ ...v, [key]: text }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const changeLot = (index: number, changes: Partial<LotValues>) => {
    setLotEdits((edits) => ({ ...edits, [index]: { ...edits[index], ...changes } }));
    setLotErrors((all) => ({ ...all, [index]: { ...all[index], ...cleared(changes) } }));
    // Un loyer propre au lot peut lever l'erreur affichée sur le loyer habituel.
    if ('rent' in changes) setErrors((e) => ({ ...e, rent: undefined }));
  };

  const submit = async () => {
    const parsed = parsePropertyForm(type, values, lots);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      setLotErrors(parsed.lotErrors);
      return;
    }
    setErrors({});
    setLotErrors({});
    setSaveError(undefined);
    setSaving(true);
    try {
      created.current ??= await api.createProperty(parsed.property, []);
      const property = created.current;
      await api.createUnits(property.id, parsed.lots);
      // Ferme tout le parcours et montre le nouveau bien.
      router.dismissTo({ pathname: '/immeubles', params: { bien: property.id } });
    } catch {
      setSaveError("Le bien n'a pas pu être enregistré. Réessayez.");
      setSaving(false);
    }
  };

  return (
    <Screen scroll={false} edges={['bottom']} contentStyle={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        <Text style={[typography.title, styles.text]}>{form.title}</Text>

        <FormField
          label={form.nameLabel}
          value={values.name}
          onChangeText={set('name')}
          placeholder={form.namePlaceholder}
          autoCapitalize="words"
          error={errors.name}
        />
        <FormField
          label="Adresse"
          value={values.address}
          onChangeText={set('address')}
          placeholder="Mermoz, Dakar"
          autoCapitalize="words"
          error={errors.address}
        />
        {form.countLabel && (
          <FormField
            label={form.countLabel}
            value={values.count}
            onChangeText={set('count')}
            placeholder="6"
            keyboardType="number-pad"
            error={errors.count}
          />
        )}
        <FormField
          label={form.rentLabel}
          value={values.rent}
          onChangeText={set('rent')}
          placeholder="150000"
          keyboardType="number-pad"
          error={errors.rent}
        />

        {form.countLabel && hasHousingType(type) && (
          <HousingTypeField label="Type de logement habituel" value={housingType} onChange={setHousingType} />
        )}

        {lots.length > 0 && (
          <View style={styles.lots}>
            <View>
              <Text style={[typography.heading, styles.text]}>Détail des lots</Text>
              <Text style={[typography.caption, styles.muted]}>
                Changez ce qui diffère d’un lot à l’autre. Sans loyer, c’est le loyer ci-dessus qui s’applique.
                Saisissez les étages du plus bas au plus haut.
              </Text>
            </View>
            {lots.map((lot, index) => (
              <Card key={index}>
                <LotFields
                  propertyType={type}
                  values={lot}
                  onChange={(changes) => changeLot(index, changes)}
                  errors={lotErrors[index]}
                  rentPlaceholder={values.rent.trim() || '150000'}
                />
              </Card>
            ))}
          </View>
        )}

        {saveError && <Text style={[typography.body, styles.error]}>{saveError}</Text>}
        <View style={styles.actions}>
          <Button label="Annuler" variant="secondary" style={styles.action} onPress={() => router.back()} />
          <Button label={form.submitLabel} style={styles.submit} disabled={saving} onPress={submit} />
        </View>
      </ScrollView>
    </Screen>
  );
}

/** Efface l'erreur des champs que l'utilisateur vient de modifier. */
function cleared(changes: Partial<LotValues>): LotErrors {
  return Object.fromEntries(Object.keys(changes).map((key) => [key, undefined]));
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  content: { padding: spacing.lg, gap: spacing.lg },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
  lots: { gap: spacing.md },
  actions: { flexDirection: 'row', gap: spacing.md },
  action: { alignSelf: 'auto' },
  submit: { flex: 1, alignSelf: 'auto' },
});
