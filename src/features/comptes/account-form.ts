/** Ce que l'utilisateur saisit dans les écrans de compte, tel quel. */
export interface AccountFormValues {
  email: string;
  password: string;
  confirmation: string;
  code: string;
}

export type AccountFormErrors = Partial<Record<keyof AccountFormValues, string>>;

export const EMPTY_ACCOUNT_FORM: AccountFormValues = { email: '', password: '', confirmation: '', code: '' };

const MIN_PASSWORD = 8;

const CHECKS: Record<keyof AccountFormValues, (values: AccountFormValues) => string | undefined> = {
  email: ({ email }) => (/^\S+@\S+\.\S+$/.test(email.trim()) ? undefined : 'Indiquez une adresse e-mail valable.'),
  password: ({ password }) => (password.length >= MIN_PASSWORD ? undefined : `Au moins ${MIN_PASSWORD} caractères.`),
  confirmation: ({ password, confirmation }) =>
    confirmation === password ? undefined : 'Les deux mots de passe sont différents.',
  // La longueur du code se règle dans Supabase (6 chiffres par défaut).
  code: ({ code }) => (/^\d{6,10}$/.test(code.trim()) ? undefined : 'Saisissez le code reçu par e-mail.'),
};

/** Vérifie les champs de l'étape en cours ; `undefined` si tout est bon. */
export function checkAccountForm(
  values: AccountFormValues,
  fields: (keyof AccountFormValues)[],
): AccountFormErrors | undefined {
  const errors: AccountFormErrors = {};
  fields.forEach((field) => {
    const error = CHECKS[field](values);
    if (error) errors[field] = error;
  });
  return Object.keys(errors).length > 0 ? errors : undefined;
}
