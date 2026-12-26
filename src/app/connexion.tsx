import { router } from 'expo-router';

import { Button } from '@/components/ui';
import { APP_NAME } from '@/constants/app';
import * as api from '@/data/api';
import { AccountScreen } from '@/features/comptes/AccountScreen';
import { LinkButton } from '@/features/comptes/LinkButton';
import { useAccountForm } from '@/features/comptes/use-account-form';
import { FormField } from '@/features/patrimoine/FormField';

/**
 * Connexion du propriétaire. Une fois connecté, `_layout.tsx` ouvre l'app tout seul.
 * Avec les données fictives, n'apparaît qu'après une déconnexion (Mon espace → Se déconnecter).
 */
export default function ConnexionScreen() {
  const { values, errors, formError, sending, set, run } = useAccountForm();

  const submit = () =>
    run(['email'], async () => {
      if (!values.password) throw new Error('Indiquez votre mot de passe.');
      try {
        await api.signIn(values.email, values.password);
      } catch (e) {
        // Compte créé mais adresse jamais confirmée : on reprend à la saisie du code.
        if (!(e instanceof api.AccountError) || e.code !== 'email_non_confirme') throw e;
        router.push({ pathname: '/inscription', params: { aConfirmer: values.email.trim() } });
      }
    });

  return (
    <AccountScreen
      title={APP_NAME}
      subtitle="Connectez-vous pour retrouver vos biens."
      error={formError}
      actions={
        <>
          <Button label={sending ? 'Connexion…' : 'Se connecter'} onPress={submit} disabled={sending} fullWidth />
          <LinkButton label="Mot de passe oublié ?" onPress={() => router.push('/mot-de-passe-oublie')} disabled={sending} />
          <LinkButton label="Créer un compte" onPress={() => router.push('/inscription')} disabled={sending} />
        </>
      }>
      <FormField
        label="E-mail"
        value={values.email}
        onChangeText={set('email')}
        placeholder="vous@exemple.com"
        keyboardType="email-address"
        autoComplete="email"
        error={errors.email}
      />
      <FormField
        label="Mot de passe"
        value={values.password}
        onChangeText={set('password')}
        placeholder="Votre mot de passe"
        autoComplete="current-password"
        secureTextEntry
      />
    </AccountScreen>
  );
}
