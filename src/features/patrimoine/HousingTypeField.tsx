import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ChoiceChips } from '@/features/argent/ChoiceChips';
import { colors, spacing, typography } from '@/theme';

import { FormField } from './FormField';
import { HOUSING_TYPES } from './lot-form';

const OPTIONS = [...HOUSING_TYPES, 'Autre'].map((type) => ({ key: type, label: type }));

interface HousingTypeFieldProps {
  label?: string;
  value: string;
  onChange: (type: string) => void;
}

/** Type de logement : F1 à F4 d'un geste, ou « Autre » en texte libre. Retoucher le choix l'efface. */
export function HousingTypeField({ label = 'Type de logement', value, onChange }: HousingTypeFieldProps) {
  const [otherOpen, setOtherOpen] = useState(false);
  const known = HOUSING_TYPES.includes(value);
  const other = !known && (otherOpen || value !== '');
  const selected = known ? value : other ? 'Autre' : '';

  const choose = (key: string) => {
    const opensOther = key === 'Autre' && !other;
    setOtherOpen(opensOther);
    onChange(key === selected || key === 'Autre' ? '' : key);
  };

  return (
    <View style={styles.root}>
      <Text style={[typography.caption, styles.label]}>{label}</Text>
      <ChoiceChips options={OPTIONS} value={selected} onChange={choose} />
      {other && (
        <FormField
          label="Précisez"
          value={value}
          onChangeText={(text) => {
            // Reste ouvert même si on vide le champ pour retaper.
            setOtherOpen(true);
            onChange(text);
          }}
          placeholder="Studio, duplex…"
          autoCapitalize="sentences"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing.sm },
  label: { color: colors.text, fontWeight: '600' },
});
