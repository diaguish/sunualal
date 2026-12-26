# Base Supabase

Zone commune : toute modification de ce dossier passe par une PR dédiée, relue à deux.

| Fichier | Rôle |
|---|---|
| `migrations/20261222000000_schema_initial.sql` | Les 8 tables (une par type de `src/types/models.ts`), leurs contraintes et la sécurité (RLS). La table `interventions` est gardée, mais l'app ne l'utilise plus. |
| `migrations/20261222000001_index_cles_etrangeres.sql` | Correction : index des clés étrangères dans le bon ordre de colonnes. |
| `seed.sql` | Le jeu de départ : les données fictives de la maquette, généré depuis `src/data/mock.ts`. |

## Installer la base (une seule fois)

1. Tableau de bord Supabase → **SQL Editor** → nouvelle requête → collez `migrations/20261222000000_schema_initial.sql` → **Run**.
   Faites de même avec `migrations/20261222000001_index_cles_etrangeres.sql`.
2. **Authentication → Users → Add user** : créez le compte du propriétaire (e-mail + mot de passe).
3. SQL Editor → collez `seed.sql` (renseignez `v_email` s'il y a plusieurs comptes) → **Run**.
   Le message « Jeu de départ ajouté : … » confirme l'ajout.

## Sécurité

- Chaque ligne a un `owner_id` (le compte du propriétaire). RLS est activé partout :
  un propriétaire connecté ne voit que ses données ; sans connexion, on ne voit rien.
- L'app n'utilise que la clé *publishable*. Le SQL ci-dessus s'exécute dans le tableau de bord,
  jamais depuis l'app : la clé secrète et le mot de passe de la base ne quittent pas Supabase.

## Modifier le schéma

Ne modifiez jamais une migration déjà exécutée : ajoutez un nouveau fichier
`migrations/AAAAMMJJHHMMSS_description.sql` et exécutez-le de la même façon.
