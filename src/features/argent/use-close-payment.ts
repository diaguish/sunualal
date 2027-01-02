import { router, useNavigation } from 'expo-router';

/**
 * Ferme toute la fenêtre « paiement » d'un coup et revient à l'écran d'où elle a été ouverte,
 * même après une annulation suivie d'une nouvelle saisie (`dismissAll` s'arrêterait au premier écran de la fenêtre).
 */
export function useClosePayment() {
  // Navigation racine : c'est elle qui a ouvert la fenêtre.
  const root = useNavigation('/');
  // Ouverte par un lien direct, il n'y a rien dessous : on revient à l'Accueil.
  return () => (root.canGoBack() && (root.getState()?.index ?? 0) > 0 ? root.goBack() : router.replace('/'));
}
