import { useState } from 'react';

import { AccountFormErrors, AccountFormValues, checkAccountForm, EMPTY_ACCOUNT_FORM } from './account-form';

/** Saisie, erreurs et envoi, communs à la connexion, à l'inscription et au mot de passe oublié. */
export function useAccountForm(initialEmail = '') {
  const [values, setValues] = useState<AccountFormValues>({ ...EMPTY_ACCOUNT_FORM, email: initialEmail });
  const [errors, setErrors] = useState<AccountFormErrors>({});
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [sending, setSending] = useState(false);

  const set = (field: keyof AccountFormValues) => (text: string) => {
    setValues((v) => ({ ...v, [field]: text }));
    setErrors((e) => ({ ...e, [field]: undefined }));
  };

  /** Vérifie `fields`, puis lance `action`. Une erreur s'affiche au-dessus du bouton. */
  const run = async (fields: (keyof AccountFormValues)[], action: () => Promise<void>) => {
    const found = checkAccountForm(values, fields);
    setErrors(found ?? {});
    setFormError(undefined);
    setNotice(undefined);
    if (found) return;
    setSending(true);
    try {
      await action();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "L'opération n'a pas abouti. Réessayez.");
    } finally {
      setSending(false);
    }
  };

  return { values, errors, formError, notice, setNotice, sending, set, run };
}
