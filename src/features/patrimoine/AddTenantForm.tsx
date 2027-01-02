import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui';
import * as api from '@/data/api';
import { isCurrentLease } from '@/domain/lease';
import { ChoiceChips } from '@/features/argent/ChoiceChips';
import { colors, spacing, typography } from '@/theme';
import type { Lease, Tenant } from '@/types/models';

import { FilterChip } from './FilterChip';
import { FormField as Field } from './FormField';
import { TenantPicker } from './TenantPicker';
import { defaultEndDate, isoToInput, parseTenantForm, TenantFormErrors, TenantFormValues } from './tenant-form';
import type { TenantChoice } from './tenants';
import type { UnitView } from './units';

interface RentableUnit {
  view: UnitView;
  propertyName: string;
}

interface AddTenantFormProps {
  visible: boolean;
  today: string;
  /** Lots sans bail : les seuls qu'on peut louer. Ouvert depuis un lot, il n'y a que lui, déjà choisi. */
  freeUnits: RentableUnit[];
  /** Locataires déjà enregistrés, proposés quand on loue un lot précis. */
  tenants?: TenantChoice[];
  onClose: () => void;
  onSaved: (lease: Lease) => void;
}

const MODES: { key: TenantFormValues['mode']; label: string }[] = [
  { key: 'nouveau', label: 'Nouveau locataire' },
  { key: 'existant', label: 'Déjà enregistré' },
];

const DURATIONS: { key: TenantFormValues['duration']; label: string }[] = [
  { key: 'sans_fin', label: 'Sans date de fin' },
  { key: 'avec_fin', label: 'Avec une date de fin' },
];

/** Fenêtre « Ajouter un locataire » ou « Louer » un lot : locataire, lot loué et conditions du bail. */
export function AddTenantForm({ visible, ...props }: AddTenantFormProps) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={props.onClose}>
      {/* Monté seulement à l'ouverture : le formulaire repart vide à chaque fois. */}
      {visible && <FormContent {...props} />}
    </Modal>
  );
}

function FormContent({ today, freeUnits, tenants, onClose, onSaved }: Omit<AddTenantFormProps, 'visible'>) {
  const insets = useSafeAreaInsets();
  const lot = tenants && freeUnits[0];
  const [values, setValues] = useState<TenantFormValues>({
    mode: 'nouveau',
    tenantId: undefined,
    fullName: '',
    phone: '',
    unitId: lot?.view.unit.id,
    rent: lot ? String(lot.view.unit.rent || '') : '',
    dueDay: '5',
    startDate: isoToInput(today),
    duration: 'sans_fin',
    endDate: isoToInput(defaultEndDate(today)),
  });
  const [errors, setErrors] = useState<TenantFormErrors>({});
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);
  // Locataire déjà créé par un essai interrompu avant le bail : réessayer ne doit pas le créer deux fois.
  const created = useRef<Tenant>(undefined);

  const set = (key: keyof TenantFormValues) => (text: string) => {
    setValues((v) => ({ ...v, [key]: text }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  // Le loyer est pré-rempli avec celui du lot, et reste modifiable.
  const chooseUnit = ({ unit }: UnitView) => {
    setValues((v) => ({ ...v, unitId: unit.id, rent: String(unit.rent) }));
    setErrors((e) => ({ ...e, unitId: undefined, rent: undefined }));
  };

  const tenantIdFor = async (tenant: Omit<Tenant, 'id'> | { id: string }) => {
    if ('id' in tenant) return tenant.id;
    const previous = created.current;
    if (previous?.fullName === tenant.fullName && previous.phone === tenant.phone) return previous.id;
    created.current = await api.createTenant(tenant);
    return created.current.id;
  };

  const submit = async () => {
    const parsed = parseTenantForm(values);
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      return;
    }
    setErrors({});
    setSaveError(undefined);
    setSaving(true);
    try {
      // Loué entre-temps depuis un autre appareil, ou par un essai dont la réponse s'est perdue.
      const leases = await api.listLeases();
      if (leases.some((l) => l.unitId === parsed.lease.unitId && isCurrentLease(l))) {
        setSaveError('Ce lot est déjà loué. Fermez cette fenêtre pour voir sa fiche à jour.');
        setSaving(false);
        return;
      }
      const tenantId = await tenantIdFor(parsed.tenant);
      onSaved(await api.createLease({ ...parsed.lease, tenantId }));
    } catch {
      setSaveError("L'enregistrement n'a pas abouti. Réessayez.");
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: spacing.lg + (Platform.OS === 'ios' ? 0 : insets.top) }]}>
        <Text style={[typography.heading, styles.text, styles.title]} numberOfLines={1}>
          {lot ? `Louer ${lot.view.unit.label}` : 'Ajouter un locataire'}
        </Text>
        <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button">
          <Text style={[typography.bodyStrong, styles.text]}>Annuler</Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: spacing.xl + insets.bottom }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        {tenants && tenants.length > 0 && (
          <ChoiceChips options={MODES} value={values.mode} onChange={(mode) => setValues((v) => ({ ...v, mode }))} />
        )}
        {tenants && values.mode === 'existant' ? (
          <TenantPicker
            tenants={tenants}
            selectedId={values.tenantId}
            onSelect={set('tenantId')}
            error={errors.tenantId}
          />
        ) : (
          <>
            <Field
              label="Nom complet"
              value={values.fullName}
              onChangeText={set('fullName')}
              placeholder="Awa Ndiaye"
              autoCapitalize="words"
              error={errors.fullName}
            />
            <Field
              label="Téléphone"
              value={values.phone}
              onChangeText={set('phone')}
              placeholder="77 123 45 67"
              keyboardType="phone-pad"
              error={errors.phone}
            />
          </>
        )}

        <View style={styles.field}>
          <Text style={[typography.caption, styles.label]}>Lot loué</Text>
          {lot ? (
            <Text style={[typography.body, styles.text]}>
              {[lot.propertyName, lot.view.unit.label, lot.view.unit.description].filter(Boolean).join(' · ')}
            </Text>
          ) : freeUnits.length === 0 ? (
            <Text style={[typography.body, styles.muted]}>Aucun lot libre pour le moment.</Text>
          ) : (
            <View style={styles.units}>
              {freeUnits.map(({ view, propertyName }) => (
                <FilterChip
                  key={view.unit.id}
                  label={`${propertyName} · ${view.unit.label}`}
                  active={view.unit.id === values.unitId}
                  onPress={() => chooseUnit(view)}
                />
              ))}
            </View>
          )}
          {errors.unitId && <Text style={[typography.caption, styles.error]}>{errors.unitId}</Text>}
        </View>

        <View style={styles.row}>
          <Field
            label="Loyer (FCFA)"
            value={values.rent}
            onChangeText={set('rent')}
            placeholder="150000"
            keyboardType="number-pad"
            error={errors.rent}
          />
          <Field
            label="Jour d'échéance"
            value={values.dueDay}
            onChangeText={set('dueDay')}
            placeholder="5"
            keyboardType="number-pad"
            error={errors.dueDay}
          />
        </View>
        <View style={styles.field}>
          <Text style={[typography.caption, styles.label]}>Durée du bail</Text>
          <ChoiceChips
            options={DURATIONS}
            value={values.duration}
            onChange={(duration) => setValues((v) => ({ ...v, duration }))}
          />
        </View>
        <View style={styles.row}>
          <Field
            label="Début du bail"
            value={values.startDate}
            onChangeText={set('startDate')}
            placeholder="JJ/MM/AAAA"
            keyboardType="numbers-and-punctuation"
            error={errors.startDate}
          />
          {values.duration === 'avec_fin' && (
            <Field
              label="Fin du bail"
              value={values.endDate}
              onChangeText={set('endDate')}
              placeholder="JJ/MM/AAAA"
              keyboardType="numbers-and-punctuation"
              error={errors.endDate}
            />
          )}
        </View>

        {saveError && <Text style={[typography.body, styles.error]}>{saveError}</Text>}
        <Button label={saving ? 'Enregistrement…' : lot ? 'Louer ce lot' : 'Enregistrer le locataire'} fullWidth disabled={saving} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  content: { padding: spacing.lg, paddingTop: spacing.sm, gap: spacing.lg },
  text: { color: colors.text },
  title: { flex: 1 },
  muted: { color: colors.textMuted },
  row: { flexDirection: 'row', gap: spacing.md },
  field: { flex: 1, gap: spacing.xs },
  label: { color: colors.text, fontWeight: '600' },
  units: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  error: { color: colors.late },
});
