// Fournit `localStorage` (adossé à SQLite) pour garder la session de connexion sur l'appareil.
import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

/**
 * Client Supabase, d'après le guide Expo : https://docs.expo.dev/guides/using-supabase/
 *
 * Seul `src/data/` l'importe : les écrans passent toujours par `@/data/api`.
 * N'est chargé que si `DATA_SOURCE` vaut `supabase` (voir `source.ts`).
 *
 * L'URL et la clé « publishable » sont publiques par nature : elles partent dans l'app.
 * Ce qui protège les données, ce sont les règles RLS de chaque table, jamais la clé.
 * Ne jamais mettre ici le mot de passe de la base ni une clé secrète (« secret » / « service_role »).
 */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!url || !publishableKey) {
  throw new Error(
    'Supabase non configuré : renseignez EXPO_PUBLIC_SUPABASE_URL et EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ' +
      'dans .env.local (voir .env.example), ou repassez EXPO_PUBLIC_DATA_SOURCE à « mock ».',
  );
}

export const supabase = createClient(url, publishableKey, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    // Pas d'URL de connexion à lire sur iPhone et Android.
    detectSessionInUrl: false,
  },
});

// Ne rafraîchit la session que quand l'app est au premier plan (recommandation Expo).
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
