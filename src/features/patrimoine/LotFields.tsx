import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { FormField } from './FormField';
import type { LotErrors, LotValues } from './lot-form';

interface LotFieldsProps {
  values: LotValues;
  onChange: (changes: Partial<LotValues>) => void;
  errors?: LotErrors;
  /** Affiché dans le champ loyer quand il est vide : le loyer habituel du bien. */
  rentPlaceholder?: string;
}

/** Les quatre champs d'un lot : nom, étage, pièces et loyer. */
export function LotFields({ values, onChange, errors, rentPlaceholder = '150000' }: LotFieldsProps) {
  return (
    <View style={styles.root}>
      <View style={styles.row}>
        <FormField
          label="Nom du lot"
          value={values.label}
          onChangeText={(label) => onChange({ label })}
          placeholder="A1"
          autoCapitalize="sentences"
          error={errors?.label}
        />
        <FormField
          label="Étage"
          value={values.floor}
          onChangeText={(floor) => onChange({ floor })}
          placeholder="Niv. A"
          autoCapitalize="sentences"
        />
      </View>
      <View style={styles.row}>
        <FormField
          label="Pièces"
          value={values.description}
          onChangeText={(description) => onChange({ description })}
          placeholder="F2"
          autoCapitalize="sentences"
        />
        <FormField
          label="Loyer (FCFA)"
          value={values.rent}
          onChangeText={(rent) => onChange({ rent })}
          placeholder={rentPlaceholder}
          keyboardType="number-pad"
          error={errors?.rent}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
});
