# Par cœur (web)

Version web de [Par cœur](https://github.com/mpaitier/par_coeur), l'application Android pour apprendre ses définitions de cours niveau par niveau. Le site utilise le même projet Firebase que l'app : un compte et ses cours sont les mêmes sur le téléphone et sur l'ordinateur.

## Stack

- React 19 et TypeScript 7, construits avec Vite
- Firebase (Authentication et Firestore), le même projet que l'app Android
- Tests avec Vitest et Testing Library
- Style avec Prettier, lint avec oxlint

## Architecture

Même organisation que l'app Android : clean architecture et MVVM, découpée par feature.

```
src
├── core/            Firebase, injection de dépendances, thème, utilitaires
├── navigation/      routes et gardes de connexion
├── shared/          composants réutilisés par plusieurs features
└── features/
    └── <feature>/
        ├── data/            datasources, models, mappers, repositories
        ├── domain/          entities, interfaces des repositories, use cases
        └── presentation/    components, screens, viewmodels
```

- Le dossier `domain` n'importe ni React ni Firebase.
- Les viewmodels sont des hooks (`useSignInViewModel`) qui passent par les use cases.
- Les repositories arrivent par un contexte React (`AppContainerContext`) : les tests donnent des faux à la place de Firebase.

## Lancer le projet

Node 22.12 minimum (la CI tourne sur Node 24, version notée dans `.nvmrc`).

```powershell
npm install
npm run dev          # serveur local sur http://localhost:5173
```

## Configuration Firebase

Le site se connecte au projet Firebase `par-coeur-83`, le même que l'app Android. Sa configuration web vient d'un fichier `.env.local` qui n'est pas versionné :

1. Dans la console Firebase, _Paramètres du projet > Vos applications_, ajouter une application Web (une seule fois pour le projet).
2. Copier `.env.example` en `.env.local` et y reporter les valeurs affichées par la console.

```powershell
Copy-Item .env.example .env.local
```

Ces valeurs ne sont pas des secrets au sens strict (elles finissent dans le JavaScript servi au navigateur) : ce sont les règles Firestore, versionnées dans le dépôt Android, qui protègent les données. Elles restent hors du dépôt par cohérence avec `google-services.json` côté Android.

## Déploiement

Le site est hébergé sur Firebase Hosting, dans le même projet, à l'adresse <https://par-coeur-83.web.app>. Ce domaine et `localhost` sont autorisés d'office pour la connexion Google.

Chaque fusion dans `main` met le site en ligne : quand la CI réussit sur `main`, le workflow `Déploiement` (`.github/workflows/deploy.yml`) refait le build du même commit et l'envoie sur Firebase Hosting. Il se lance aussi à la main depuis l'onglet Actions.

Configuration, une seule fois :

1. `npx firebase-tools init hosting:github` depuis le dossier du projet : la commande crée un compte de service et l'enregistre dans le dépôt comme secret `FIREBASE_SERVICE_ACCOUNT_PAR_COEUR_83`. Répondre non aux questions sur les workflows ; si elle écrit quand même des fichiers `firebase-hosting-*.yml` dans `.github/workflows`, les supprimer (ce dépôt a déjà le sien).
2. Dans GitHub, Settings > Secrets and variables > Actions : créer les `VITE_FIREBASE_*` avec les valeurs de `.env.local`, en variables ou en secrets (le workflow lit les deux).

Mise en ligne à la main depuis le poste, au besoin :

```powershell
npm install -g firebase-tools   # une seule fois
firebase login                  # une seule fois
npm run deploy                  # build puis mise en ligne
```

`firebase.json` renvoie toutes les adresses vers `index.html` pour que la navigation côté navigateur marche aussi après un rechargement de page. Les fichiers de `assets/`, dont le nom change à chaque build, sont mis en cache un an ; `index.html` est revérifié à chaque visite.

## Vérifications

```powershell
npm run check        # format, lint, types, tests et build, comme la CI
npm run format       # corriger le format automatiquement
npm run test:watch   # tests relancés à chaque modification
```

Le projet tourne en zéro avertissement : un warning d'oxlint fait échouer `npm run lint`.
