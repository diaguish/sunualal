import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui';
import * as api from '@/data/api';
import { AccountScreen } from '@/features/comptes/AccountScreen';
import { LinkButton } from '@/features/comptes/LinkButton';
import { useAccountForm } from '@/features/comptes/use-account-form';
import { setWelcomePending } from '@/features/comptes/welcome';
import { FormField } from '@/features/patrimoine/FormField';

/**
 * Création d'un compte : e-mail et mot de passe, puis code reçu par e-mail.
 * `aConfirmer` : adresse d'un compte déjà créé, dont il ne reste qu'à saisir le code.
 */
export default function InscriptionScreen() {
  const { aConfirmer } = useLocalSearchParams<{ aConfirmer?: string }>();
  const { values, errors, formError, notice, setNotice, sending, set, run } = useAccountForm(aConfirmer);
  const [step, setStep] = useState<'compte' | 'code'>(aConfirmer ? 'code' : 'compte');

  /** La connexion ouvre aussitôt l'Accueil : on lui annonce avant qu'il s'agit d'un nouveau compte. */
  const asNewAccount = async <T,>(action: () => Promise<T>): Promise<T> => {
    setWelcomePending(true);
    try {
      return await action();
    } catch (e) {
      setWelcomePending(false);
      throw e;
    }
  };

  const create = () =>
    run(['email', 'password', 'confirmation'], async () => {
      const { needsCode } = await asNewAccount(() => api.signUp(values.email, values.password));
      if (needsCode) {
        setWelcomePending(false);
        setStep('code');
      }
    });

  const confirm = () => run(['code'], () => asNewAccount(() => api.confirmSignUp(values.email, values.code)));

  const resend = () =>
    run([], async () => {
      await api.resendSignUpCode(values.email);
      setNotice('Nouveau code envoyé.');
    });

  if (step === 'code') {
    return (
      <AccountScreen
        title="Confirmez votre adresse"
        subtitle={`Saisissez le code envoyé à ${values.email.trim()}. Rien reçu ? Regardez dans les indésirables. Si vous aviez déjà un compte, aucun code n’est envoyé : connectez-vous.`}
        error={formError}
        notice={notice}
        actions={
          <>
            <Button label={sending ? 'Un instant…' : 'Confirmer'} onPress={confirm} disabled={sending} fullWidth />
            <LinkButton label="Renvoyer le code" onPress={resend} disabled={sending} />
            <LinkButton label="Se connecter" onPress={() => router.dismissTo('/connexion')} disabled={sending} />
          </>
        }>
        <FormField
          key="code"
          label="Code"
          value={values.code}
          onChangeText={set('code')}
          placeholder="123456"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          error={errors.code}
        />
      </AccountScreen>
    );
  }

  return (
    <AccountScreen
      title="Créer un compte"
      subtitle="Vos biens et vos locataires ne seront visibles que par vous."
      error={formError}
      actions={
        <>
          <Button label={sending ? 'Création…' : 'Créer mon compte'} onPress={create} disabled={sending} fullWidth />
          <LinkButton label="J’ai déjà un compte" onPress={() => router.dismissTo('/connexion')} disabled={sending} />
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
        placeholder="8 caractères au minimum"
        autoComplete="new-password"
        secureTextEntry
        error={errors.password}
      />
      <FormField
        label="Confirmez le mot de passe"
        value={values.confirmation}
        onChangeText={set('confirmation')}
        placeholder="Le même mot de passe"
        autoComplete="new-password"
        secureTextEntry
        error={errors.confirmation}
      />
    </AccountScreen>
  );
}
