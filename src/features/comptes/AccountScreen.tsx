import { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '@/components/ui';
import { colors, spacing, typography } from '@/theme';

interface AccountScreenProps {
  title: string;
  subtitle: string;
  /** Erreur de l'envoi, affichée sous les champs. */
  error?: string;
  /** Confirmation, ex. « Nouveau code envoyé. » */
  notice?: string;
  children: ReactNode;
  /** Boutons, sous les messages. */
  actions: ReactNode;
}

/** Mise en page commune aux écrans de compte ; le clavier ne cache pas les champs. Pas de maquette. */
export function AccountScreen({ title, subtitle, error, notice, children, actions }: AccountScreenProps) {
  return (
    <Screen scroll={false} edges={['top', 'bottom']} contentStyle={styles.screen}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Text style={[typography.title, styles.title]}>{title}</Text>
            <Text style={[typography.body, styles.muted]}>{subtitle}</Text>
          </View>
          {children}
          {error && <Text style={[typography.body, styles.error]}>{error}</Text>}
          {notice && <Text style={[typography.body, styles.muted]}>{notice}</Text>}
          {actions}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { padding: 0 },
  fill: { flex: 1 },
  content: { padding: spacing.lg, gap: spacing.md },
  header: { marginTop: spacing.xxl, marginBottom: spacing.xl, gap: spacing.sm },
  title: { color: colors.text },
  muted: { color: colors.textMuted },
  error: { color: colors.late },
});
