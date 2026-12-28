/**
 * Retient qu'un compte vient d'être créé, pour proposer une seule fois l'écran de bienvenue.
 * En mémoire seulement : si l'app est fermée entre-temps, tout reste modifiable dans Paramètres.
 */
let pending = false;

export function setWelcomePending(value: boolean) {
  pending = value;
}

/** Vrai une seule fois après une inscription. */
export function takeWelcome(): boolean {
  const wasPending = pending;
  pending = false;
  return wasPending;
}
