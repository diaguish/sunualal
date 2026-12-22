import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Screen } from '@/components/ui';
import { APP_NAME } from '@/constants/app';
import * as api from '@/data/api';
import { FormField } from '@/features/patrimoine/FormField';
import { colors, spacing, typography } from '@/theme';

/**
 * Connexion du propriétaire, en attendant de choisir entre SMS et e-mail.
 * N'apparaît qu'avec la base Supabase (`EXPO_PUBLIC_DATA_SOURCE=supabase`) :
 * le compte se crée dans le tableau de bord Supabase (Authentication → Users).
 * Une fois connecté, `_layout.tsx` ouvre l'app tout seul.
 */
export default function ConnexionScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Renseignez votre e-mail et votre mot de passe.');
      return;
    }
    setError(undefined);
    setSending(true);
    try {
      await api.signIn(email, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Connexion impossible.');
      setSending(false);
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Text style={[typography.title, styles.title]}>{APP_NAME}</Text>
        <Text style={[typography.body, styles.subtitle]}>Connectez-vous pour retrouver vos biens.</Text>
      </View>
      <FormField
        label="E-mail"
        value={email}
        onChangeText={setEmail}
        placeholder="vous@exemple.com"
        keyboardType="email-address"
      />
      <FormField
        label="Mot de passe"
        value={password}
        onChangeText={setPassword}
        placeholder="Votre mot de passe"
        secureTextEntry
        error={error}
      />
      <Button label={sending ? 'Connexion…' : 'Se connecter'} onPress={submit} disabled={sending} fullWidth />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { marginTop: spacing.xxl, marginBottom: spacing.xl, gap: spacing.sm },
  title: { color: colors.text },
  subtitle: { color: colors.textMuted },
});
