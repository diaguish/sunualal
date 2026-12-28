import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { LinkButton } from '@/features/comptes/LinkButton';
import { FormField } from '@/features/patrimoine/FormField';
import { colors, radius, ReceiptColor, receiptColors, spacing, typography } from '@/theme';

import { COLOR_COLUMNS, COLOR_NAMES, colorLabel, parseColorCode, receiptPalette } from './receipt-colors';

interface ColorPickerProps {
  value: ReceiptColor;
  onChange: (color: ReceiptColor) => void;
}

/** Couleur des quittances : quelques suggestions, puis toute la palette ou le code exact de sa marque. */
export function ColorPicker({ value, onChange }: ColorPickerProps) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');

  const typeCode = (text: string) => {
    setCode(text);
    const color = parseColorCode(text);
    if (color) onChange(color);
  };

  const choose = (color: ReceiptColor) => {
    setCode('');
    onChange(color);
  };

  return (
    <>
      <View style={styles.title}>
        <View style={[styles.sample, { backgroundColor: receiptPalette(value).main }]} />
        <Text style={[typography.bodyStrong, styles.text]}>Couleur : {colorLabel(value)}</Text>
      </View>
      <View style={styles.suggestions}>
        {COLOR_NAMES.map((name) => (
          <Pressable
            key={name}
            onPress={() => choose(name)}
            accessibilityRole="radio"
            accessibilityLabel={colorLabel(name)}
            accessibilityState={{ selected: name === value, checked: name === value }}
            style={[styles.ring, name === value && { borderColor: receiptColors[name].main }]}>
            <View style={[styles.dot, { backgroundColor: receiptColors[name].main }]} />
          </Pressable>
        ))}
      </View>
      <LinkButton label={open ? 'Masquer la palette' : 'Voir toutes les couleurs'} onPress={() => setOpen(!open)} />
      {open && (
        <>
          <Text style={[typography.caption, styles.muted]}>Faites glisser la palette vers la gauche pour en voir plus.</Text>
          <ScrollView horizontal>
            {COLOR_COLUMNS.map((column) => (
              <View key={column[0]}>
                {column.map((color) => (
                  <Pressable
                    key={color}
                    onPress={() => choose(color)}
                    accessibilityRole="radio"
                    accessibilityLabel={`Couleur ${color}`}
                    accessibilityState={{ selected: color === value, checked: color === value }}
                    style={[styles.cell, { backgroundColor: color }, color === value && styles.chosen]}
                  />
                ))}
              </View>
            ))}
          </ScrollView>
          <View style={styles.code}>
            <FormField
              label="Ou le code exact de votre couleur, si vous le connaissez"
              value={code}
              onChangeText={typeCode}
              placeholder="#1F6FA8"
            />
          </View>
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  text: { color: colors.text },
  muted: { color: colors.textMuted },
  title: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  sample: { width: 24, height: 24, borderRadius: spacing.xs, borderWidth: 1, borderColor: colors.border },
  suggestions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  ring: { padding: 3, borderWidth: 2, borderColor: 'transparent', borderRadius: radius.pill },
  dot: { width: 34, height: 34, borderRadius: radius.pill },
  // Le champ s'étire dans une ligne ; directement dans la carte, il s'écraserait en hauteur.
  code: { flexDirection: 'row' },
  cell: { width: 40, height: 40 },
  chosen: { borderWidth: 3, borderColor: colors.surface, outlineWidth: 2, outlineColor: colors.text, zIndex: 1 },
});
