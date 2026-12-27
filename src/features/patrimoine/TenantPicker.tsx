import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, radius, spacing, typography } from '@/theme';

import { FormField } from './FormField';
import { matchesChoice, TenantChoice } from './tenants';

/** Au-delà, on propose une recherche et on limite la liste affichée. */
const MAX_VISIBLE = 6;

interface TenantPickerProps {
  tenants: TenantChoice[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  error?: string;
}

/** Choix d'un locataire déjà enregistré : nom, numéro et lots qu'il occupe déjà. */
export function TenantPicker({ tenants, selectedId, onSelect, error }: TenantPickerProps) {
  const [query, setQuery] = useState('');
  const found = tenants.filter((t) => matchesChoice(t, query.trim()));
  // Le locataire choisi reste affiché, même au-delà de la limite.
  const shown = found.filter((t, i) => i < MAX_VISIBLE || t.tenant.id === selectedId);
  const hidden = found.length - shown.length;

  return (
    <View style={styles.root}>
      {tenants.length > MAX_VISIBLE && (
        <FormField label="Rechercher" value={query} onChangeText={setQuery} placeholder="Nom ou téléphone" />
      )}
      <View style={styles.list}>
        {shown.map(({ tenant, units }) => {
          const selected = tenant.id === selectedId;
          return (
            <Pressable
              key={tenant.id}
              onPress={() => onSelect(tenant.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.row, selected && styles.selected]}>
              <Text style={[typography.bodyStrong, styles.text]}>{tenant.fullName}</Text>
              <Text style={[typography.caption, styles.muted]}>
                {[tenant.phone, units.length > 0 ? `Loue déjà ${units.join(', ')}` : 'Sans lot'].join(' · ')}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {found.length === 0 && <Text style={[typography.body, styles.muted]}>Aucun locataire trouvé.</Text>}
      {hidden > 0 && (
        <Text style={[typography.caption, styles.muted]}>
          {hidden} autre{hidden > 1 ? 's' : ''} : précisez la recherche.
        </Text>
      )}
      {error && <Text style={[typography.caption, styles.error]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  list: { gap: spacing.sm },
  row: {
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
});
