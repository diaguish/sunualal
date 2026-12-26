/**
 * D'où viennent les données de l'app.
 *
 * - `mock` (par défaut) : données fictives en mémoire (`mock.ts`), rien à configurer.
 * - `supabase` : la base Supabase du projet (`supabase.ts`).
 *
 * Réglé par `EXPO_PUBLIC_DATA_SOURCE` dans `.env.local` (voir `.env.example`).
 * Toute autre valeur, ou rien, donne `mock` : personne n'est bloqué sans compte Supabase.
 */
export type DataSource = 'mock' | 'supabase';

export const DATA_SOURCE: DataSource = process.env.EXPO_PUBLIC_DATA_SOURCE === 'supabase' ? 'supabase' : 'mock';
