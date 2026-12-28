import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';
import type { PropertyType } from '@/types/models';

import { FormField } from './FormField';
import { HousingTypeField } from './HousingTypeField';
import { hasHousingType, LotErrors, LotValues } from './lot-form';

interface LotFieldsProps {
  propertyType: PropertyType | undefined;
  values: LotValues;
  onChange: (changes: Partial<LotValues>) => void;
  errors?: LotErrors;
  /** Affiché dans le champ loyer quand il est vide : le loyer habituel du bien. */
  rentPlaceholder?: string;
}

/** Les champs d'un lot : nom, étage, type de logement (ou description) et loyer. */
export function LotFields({ propertyType, values, onChange, errors, rentPlaceholder = '150000' }: LotFieldsProps) {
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
      {hasHousingType(propertyType) ? (
        <HousingTypeField value={values.description} onChange={(description) => onChange({ description })} />
      ) : (
        <FormField
          label="Description (facultatif)"
          value={values.description}
          onChangeText={(description) => onChange({ description })}
          placeholder={propertyType === 'maison_chambres' ? 'Avec douche' : '40 m², avec vitrine'}
          autoCapitalize="sentences"
        />
      )}
      <FormField
        label="Loyer (FCFA)"
        value={values.rent}
        onChangeText={(rent) => onChange({ rent })}
        placeholder={rentPlaceholder}
        keyboardType="number-pad"
        error={errors?.rent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
});
