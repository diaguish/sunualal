import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, spacing, typography } from '@/theme';

interface LinkButtonProps {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}

/** Action secondaire en texte : « Mot de passe oublié ? », « Renvoyer le code »… */
export function LinkButton({ label, onPress, disabled }: LinkButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={spacing.xs}
      accessibilityRole="button"
      style={({ pressed }) => [styles.root, (pressed || disabled) && styles.dimmed]}>
      <Text style={[typography.bodyStrong, styles.label]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { alignSelf: 'center', paddingVertical: spacing.sm },
  label: { color: colors.primary },
  dimmed: { opacity: 0.6 },
});
