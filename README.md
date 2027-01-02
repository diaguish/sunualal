# Keur Clair — gestion locative

> **« Keur Clair » est un nom provisoire**, le nom définitif n'est pas encore choisi.
> Pour renommer : changer `expo.name` dans `app.json` (c'est ce qui s'affiche dans l'app et sous l'icône).
> Les identifiants techniques (`slug`, `scheme`, `bundleIdentifier`, `package`) se changent aussi dans `app.json`,
> au plus tard avant la première publication sur les stores.

Application mobile (iPhone + Android) de gestion locative pensée pour le Sénégal :
loyers en FCFA, Wave / Orange Money, immeubles, maisons en chambres, relances et quittances.

- **Maquette** : [Figma — Keur Clair, maquette mobile](https://www.figma.com/design/Sabc3X4Tyoo6HS6p7Fu8gV/Keur-Clair-%E2%80%93-Maquette-mobile)
- **Stack** : [Expo](https://docs.expo.dev) SDK 58 · React Native · TypeScript · Expo Router

---

## 1. Démarrer

Prérequis : Node.js 20+ et l'app **Expo Go** sur votre téléphone (App Store / Play Store).

```bash
git clone https://github.com/diaguish/sunualal.git
cd sunualal
npm install
npm start
```

Scannez le QR code affiché :
- **iPhone** : avec l'appareil photo ;
- **Android** : depuis l'app Expo Go.

L'app se recharge à chaque sauvegarde. Autres options : `npm run web` (navigateur), `npm run ios` (simulateur, Mac uniquement), `npm run android` (émulateur).

### Avant chaque commit

```bash
npm run typecheck   # erreurs TypeScript
npm run lint        # règles de code
```

Les deux doivent passer sans erreur.

---

## 2. Organisation du code

```
src/
├── app/                  ← ÉCRANS (chaque fichier = une route Expo Router)
│   ├── _layout.tsx         navigation racine (onglets + modales)
│   ├── (tabs)/             les 4 onglets du bas
│   │   ├── index.tsx         Accueil
│   │   ├── immeubles.tsx     Immeubles
│   │   ├── locataires.tsx    Locataires
│   │   ├── argent/           Argent + sous-onglets (paiements, reliquats, quittances, mobile-money)
│   │   └── espace/           Mon espace (relances, dépenses, documents, paramètres)
│   ├── ajouter-bien/       modale « Ajouter un bien » (type → formulaire)
│   ├── paiement/           modale « Encaisser » (saisie → paiement enregistré)
│   └── notifications.tsx   modale Notifications
│
├── features/             ← composants propres à une partie de l'app
│   ├── patrimoine/         (Personne A)
│   └── argent/             (Personne B)
│
├── components/ui/        ← composants partagés : Card, Button, StatusBadge, StatCard, AppHeader…
├── theme/                ← couleurs, espacements, typographie (relevés sur la maquette)
├── types/models.ts       ← modèle de données : Property, Unit, Tenant, Lease, Payment…
├── domain/rent.ts        ← règles métier : statut d'un loyer, reliquat, jours de retard
├── data/
│   ├── api.ts              SEUL point d'accès aux données pour les écrans
│   └── mock.ts             données fictives tirées de la maquette
├── hooks/use-data.ts     ← charger une donnée de l'API dans un écran
└── utils/format.ts       ← formatFCFA, formatDate, initials…
```

### Les règles qui gardent la base stable

1. **Les écrans ne lisent jamais `mock.ts` directement** : toujours `import * as api from '@/data/api'`.
   Le jour où on branche un vrai serveur, seul `api.ts` change.
2. **Pas de couleur ni de taille en dur** : utiliser `colors`, `spacing`, `radius`, `typography` de `@/theme`.
3. **Montants = entiers en FCFA**, affichés avec `formatAmount` / `formatFCFA` (`3 290 000 FCFA`).
4. **Dates = chaînes ISO** `"2026-10-14"`, périodes de loyer = `"2026-10"`.
5. **Imports avec l'alias `@/`** (`@/components/ui`, `@/theme`), jamais de `../../..`.
6. **La logique métier va dans `src/domain/`**, pas dans les écrans (ex. « ce loyer est-il en retard ? »).

L'écran **Accueil** (`src/app/(tabs)/index.tsx`) sert d'exemple : il combine API, règles métier et composants partagés.
Les autres écrans affichent pour l'instant une carte « À implémenter » avec le nom du cadre Figma correspondant.

---

## 3. Répartition du travail

| | **Personne A — Patrimoine** | **Personne B — Argent** |
|---|---|---|
| Écrans | Accueil · Immeubles · Locataires · Ajouter un bien · Dépenses · Documents | Argent (Paiements, Reliquats, Quittances, Mobile Money) · Saisir un paiement · Paiement enregistré · Relances · Notifications |
| Dossiers | `src/app/(tabs)/index.tsx`, `immeubles.tsx`, `locataires.tsx`, `src/app/ajouter-bien/`, `espace/depenses.tsx`, `espace/documents.tsx`, `src/features/patrimoine/` | `src/app/(tabs)/argent/`, `src/app/paiement/`, `espace/relances.tsx`, `notifications.tsx`, `src/features/argent/` |

**Zone commune** (à modifier seulement après en avoir parlé à deux, dans une PR dédiée) :
`src/theme/`, `src/components/ui/`, `src/types/`, `src/domain/`, `src/data/`, les fichiers `_layout.tsx`, `package.json`, `app.json`.

> Besoin d'un nouveau composant partagé ou d'un champ dans un type ? Ouvrez une petite PR rien que pour ça,
> faites-la relire, fusionnez-la, puis continuez votre écran. Ça évite les conflits.

`espace/parametres.tsx` est à prendre par la première personne disponible.

---

## 4. Travailler avec Git

- `main` doit **toujours** démarrer sans erreur. On ne pousse jamais directement dessus.
- Une branche par tâche : `feat/immeubles-grille-lots`, `feat/argent-reliquats`, `fix/format-montant`.
- Petites Pull Requests, relues par l'autre personne avant fusion.
- Avant de commencer la journée : `git checkout main && git pull`, puis `git checkout -b feat/...`.
- Ajouter une librairie : **`npx expo install <paquet>`** (pas `npm install`), pour avoir une version compatible avec Expo.

---

## 5. Publier sur l'App Store et le Play Store

Les builds se font dans le cloud avec **EAS** (pas besoin de Mac, mais le Mac reste utile pour le simulateur iPhone) :

```bash
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform all
```

Il faudra un compte **Apple Developer** (99 $/an) et un compte **Google Play Console** (25 $, une fois).
Les identifiants provisoires sont `sn.keurclair.app` (iOS et Android, dans `app.json`) — à remplacer selon le nom définitif avant la première publication, ils ne pourront plus changer ensuite.

---

## 6. Données : fictives ou Supabase

Par défaut, l'app tourne sur des **données fictives en mémoire** (`src/data/mock.ts`) : rien à configurer,
mais tout est perdu au rechargement.

Le backend retenu est **Supabase** (base Postgres). Il se branche uniquement dans `src/data/` :

- `src/data/source.ts` — l'interrupteur `DATA_SOURCE` (`mock` ou `supabase`) ;
- `src/data/api.ts` — ce que les écrans importent ; il prend les fonctions de l'un des deux fichiers suivants,
  qui ont exactement les mêmes (le typecheck le vérifie) :
  - `src/data/mock-api.ts` — les données fictives ;
  - `src/data/supabase-api.ts` — la base Supabase ;
- `src/data/supabase.ts` — le client Supabase (guide : https://docs.expo.dev/guides/using-supabase/) ;
- `supabase/` — le schéma de la base et le jeu de départ (mode d'emploi dans `supabase/README.md`).

Pour l'activer : copiez `.env.example` en `.env.local`, mettez `EXPO_PUBLIC_DATA_SOURCE=supabase` et
l'URL + la clé *publishable* du projet, puis relancez `npx expo start --clear` (les variables sont figées
dans le bundle : sans `--clear`, l'ancienne valeur peut rester). Ces deux valeurs sont publiques ;
ce sont les règles RLS de chaque table qui protègent les données. Jamais de mot de passe ni de clé secrète dans l'app.

En mode Supabase :

- l'app s'ouvre sur l'écran **Connexion** (e-mail + mot de passe) ; l'inscription et le mot de passe oublié
  envoient un code par e-mail, à régler dans Supabase (voir « Comptes » dans `supabase/README.md`) ;
- la date du jour est la vraie date du téléphone (et non octobre 2026 comme dans les données fictives) ;
- **l'encaissement** (Saisir un paiement, Confirmer un paiement mobile money) passe par deux fonctions de la base :
  il faut avoir exécuté `supabase/migrations/20261226000000_encaissements.sql` ;
- **annuler un paiement** (depuis sa quittance) : il faut avoir exécuté `supabase/migrations/20261228000001_annulation_paiement.sql`.
  Le paiement passe à `annule` : il reste visible, mais seul `confirme` compte dans les montants.

## 7. Ce qui reste à décider ensemble

- **Envoi des relances** : WhatsApp, SMS ?
- **Paiements Wave / Orange Money** : saisie manuelle d'abord, intégration des API ensuite ?
