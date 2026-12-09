# Par cœur (web)

Version web de [Par cœur](https://github.com/mpaitier/par_coeur), l'application Android pour apprendre ses définitions de cours niveau par niveau. Le site utilise le même projet Firebase que l'app : un compte et ses cours sont les mêmes sur le téléphone et sur l'ordinateur.

## Stack

- React 19 et TypeScript 7, construits avec Vite
- Tests avec Vitest et Testing Library
- Style avec Prettier, lint avec oxlint

## Lancer le projet

Node 22.12 minimum (la CI tourne sur Node 24, version notée dans `.nvmrc`).

```powershell
npm install
npm run dev          # serveur local sur http://localhost:5173
```

## Vérifications

```powershell
npm run check        # format, lint, types, tests et build, comme la CI
npm run format       # corriger le format automatiquement
npm run test:watch   # tests relancés à chaque modification
```

Le projet tourne en zéro avertissement : un warning d'oxlint fait échouer `npm run lint`.
