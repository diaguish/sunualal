import { useSyncExternalStore } from 'react';

import { useReloadOnFocus } from '@/features/patrimoine/use-reload-on-focus';

import { loadNotifications } from './notifications';

// Un seul compteur, partagé par les en-têtes de tous les onglets.
let count = 0;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** Recalcule la pastille de la cloche ; à appeler après une action qui règle quelque chose sans changer d'écran. */
export async function refreshNotificationCount(): Promise<void> {
  try {
    count = (await loadNotifications()).length;
  } catch {
    return; // Pas de réseau : on garde le dernier nombre connu.
  }
  listeners.forEach((listener) => listener());
}

/** Nombre de lignes de l'écran Notifications, mis à jour à chaque retour sur l'écran. */
export function useNotificationCount(): number {
  // Entre accolades : l'effet ne doit pas renvoyer la promesse.
  useReloadOnFocus(() => {
    refreshNotificationCount();
  });
  return useSyncExternalStore(subscribe, () => count, () => count);
}
