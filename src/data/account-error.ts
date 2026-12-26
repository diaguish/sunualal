export type AccountErrorCode = 'email_non_confirme' | 'autre';

/** Erreur de compte (connexion, inscription, mot de passe) : `message` est en français, prêt à afficher. */
export class AccountError extends Error {
  constructor(
    message: string,
    readonly code: AccountErrorCode = 'autre',
  ) {
    super(message);
  }
}
