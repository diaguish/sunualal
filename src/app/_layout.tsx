import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import * as api from '@/data/api';
import { colors } from '@/theme';

/**
 * Navigation racine.
 * - (tabs) : les 4 onglets + Mon espace
 * - lot : modifier un lot
 * - ajouter-bien, paiement, notifications : écrans qui s'ouvrent par-dessus (modales)
 * - bienvenue : nom et logo, proposés une fois après l'inscription
 * - connexion, inscription, mot-de-passe-oublie : seuls écrans accessibles sans être connecté
 *   (avec les données fictives, on est connecté au démarrage : ils apparaissent après une déconnexion)
 * - locataire, bien : modifier, supprimer, terminer un bail
 */
export default function RootLayout() {
  const signedIn = useSignedIn();
  // Le temps de lire la session enregistrée sur l'appareil : rien à afficher.
  if (signedIn === undefined) return null;

  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="bienvenue" />
          <Stack.Screen name="ajouter-bien" options={{ presentation: 'modal' }} />
          <Stack.Screen name="paiement" options={{ presentation: 'modal' }} />
          <Stack.Screen name="lot/[id]" />
          <Stack.Screen
            name="notifications"
            options={{
              presentation: 'modal',
              headerShown: true,
              title: 'Notifications',
              headerStyle: { backgroundColor: colors.background },
              headerTintColor: colors.primary,
            }}
          />
          <Stack.Screen name="locataire/[id]" />
          <Stack.Screen name="bien/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="connexion" />
          <Stack.Screen name="inscription" />
          <Stack.Screen name="mot-de-passe-oublie" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

/** `undefined` pendant la lecture de la session, puis suit chaque connexion et déconnexion. */
function useSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean>();
  useEffect(() => {
    api.isSignedIn().then(setSignedIn);
    return api.onSignInChange(setSignedIn);
  }, []);
  return signedIn;
}
