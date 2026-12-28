import { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/ui';
import { colors, spacing, typography } from '@/theme';

interface EditScreenProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/** Mise en page des écrans « Modifier » : titre et contenu qui défile sans passer sous le clavier. */
export function EditScreen({ title, subtitle, children }: EditScreenProps) {
  return (
    <Screen scroll={false} edges={['top', 'bottom']} contentStyle={styles.screen}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}>
        <View>
          <Text style={[typography.title, styles.text]}>{title}</Text>
          {subtitle && <Text style={[typography.caption, styles.muted]}>{subtitle}</Text>}
        </View>
        {children}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  content: { padding: spacing.lg, gap: spacing.lg },
  text: { color: colors.text },
  muted: { color: colors.textMuted },
});
