import { router } from 'expo-router';
import { useState } from 'react';

import { Button } from '@/components/ui';
import * as api from '@/data/api';
import { AccountScreen } from '@/features/comptes/AccountScreen';
import { LinkButton } from '@/features/comptes/LinkButton';
import { useAccountForm } from '@/features/comptes/use-account-form';
import { FormField } from '@/features/patrimoine/FormField';

/** Mot de passe oublié : e-mail, puis code reçu et nouveau mot de passe. L'app s'ouvre ensuite toute seule. */
export default function MotDePasseOublieScreen() {
  const { values, errors, formError, notice, setNotice, sending, set, run } = useAccountForm();
  const [step, setStep] = useState<'email' | 'code'>('email');

  const request = () =>
    run(['email'], async () => {
      await api.requestPasswordReset(values.email);
      setStep('code');
    });

  const resend = () =>
    run([], async () => {
      await api.requestPasswordReset(values.email);
      setNotice('Nouveau code envoyé.');
    });

  const save = () =>
    run(['code', 'password', 'confirmation'], () => api.resetPassword(values.email, values.code, values.password));

  if (step === 'code') {
    return (
      <AccountScreen
        title="Nouveau mot de passe"
        subtitle={`Si un compte existe pour ${values.email.trim()}, un code vient d’y être envoyé. Pensez à regarder dans les indésirables.`}
        error={formError}
        notice={notice}
        actions={
          <>
            <Button label={sending ? 'Enregistrement…' : 'Changer le mot de passe'} onPress={save} disabled={sending} fullWidth />
            <LinkButton label="Renvoyer le code" onPress={resend} disabled={sending} />
            <LinkButton label="Annuler" onPress={() => router.dismissTo('/connexion')} disabled={sending} />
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
        <FormField
          label="Nouveau mot de passe"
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

  return (
    <AccountScreen
      title="Mot de passe oublié"
      subtitle="Indiquez votre e-mail : vous recevrez un code pour en choisir un nouveau."
      error={formError}
      actions={
        <>
          <Button label={sending ? 'Envoi…' : 'Recevoir le code'} onPress={request} disabled={sending} fullWidth />
          <LinkButton label="Retour à la connexion" onPress={() => router.dismissTo('/connexion')} disabled={sending} />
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
    </AccountScreen>
  );
}
