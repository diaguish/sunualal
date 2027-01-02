# Base Supabase

Zone commune : toute modification de ce dossier passe par une PR dédiée, relue à deux.

| Fichier | Rôle |
|---|---|
| `migrations/20261222000000_schema_initial.sql` | Les 8 tables (une par type de `src/types/models.ts`), leurs contraintes et la sécurité (RLS). La table `interventions` est gardée, mais l'app ne l'utilise plus. |
| `migrations/20261222000001_index_cles_etrangeres.sql` | Correction : index des clés étrangères dans le bon ordre de colonnes. |
| `migrations/20261226000000_encaissements.sql` | Deux fonctions : `record_lease_payment` et `confirm_payment`. Elles règlent les mois les plus anciens d'abord et créent les quittances, tout ou rien. |
| `migrations/20261226000001_paiement_sans_doublon.sql` | Remplace `record_lease_payment` : un même paiement envoyé deux fois (réseau coupé) n'est compté qu'une fois. |
| `migrations/20261226000002_profil_proprietaire.sql` | Table `profiles` (nom, numéros Wave et Orange Money, logo, signature) et espace d'images privé `profils`, avec leur sécurité (RLS). |
| `migrations/20261228000000_effacement.sql` | Fonction `erase_my_data` (Paramètres) : efface toutes les données du compte connecté, sauf son profil. |
| `migrations/20261228000001_annulation_paiement.sql` | Fonction `cancel_payments` : annule un paiement saisi par erreur (statut `annule`), sans le supprimer. |
| `migrations/20261229000000_modele_quittance.sql` | Quittances personnalisées : modèle, couleur, adresse et téléphone, quatre colonnes dans `profiles`. |
| `seed.sql` | Le jeu de départ : les données fictives de la maquette, généré depuis `src/data/mock.ts`. |

## Installer la base (une seule fois)

1. Tableau de bord Supabase → **SQL Editor** → nouvelle requête → collez `migrations/20261222000000_schema_initial.sql` → **Run**.
   Faites de même avec les autres fichiers de `migrations/`, dans l'ordre de leur nom.
2. **Authentication → Users → Add user** : créez le compte du propriétaire (e-mail + mot de passe).
3. SQL Editor → collez `seed.sql` (renseignez `v_email` s'il y a plusieurs comptes) → **Run**.
   Le message « Jeu de départ ajouté : … » confirme l'ajout.

## Sécurité

- Chaque ligne a un `owner_id` (le compte du propriétaire). RLS est activé partout :
  un propriétaire connecté ne voit que ses données ; sans connexion, on ne voit rien.
- L'app n'utilise que la clé *publishable*. Le SQL ci-dessus s'exécute dans le tableau de bord,
  jamais depuis l'app : la clé secrète et le mot de passe de la base ne quittent pas Supabase.

## Comptes

L'inscription et « Mot de passe oublié » envoient un **code** à saisir dans l'app (pas de lien à ouvrir).
Réglages à faire dans le tableau de bord, **Authentication** :

1. **Un service d'envoi d'e-mails (SMTP)**. Celui de Supabase n'écrit qu'aux membres du projet, 2 e-mails par heure,
   et ses modèles ne sont pas modifiables sur un projet gratuit créé depuis juin 2026.
2. **Email Templates → Confirm signup** et **Reset password** : afficher le code avec `{{ .Token }}`.
3. **Mot de passe** : 8 caractères au minimum, comme dans l'app.

## Modifier le schéma

Ne modifiez jamais une migration déjà exécutée : ajoutez un nouveau fichier
`migrations/AAAAMMJJHHMMSS_description.sql` et exécutez-le de la même façon.
