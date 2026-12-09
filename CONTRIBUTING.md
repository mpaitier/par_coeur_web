# Contribuer

Mêmes conventions que le [dépôt Android](https://github.com/mpaitier/par_coeur/blob/main/CONTRIBUTING.md), adaptées au web.

## Branches

`main` reste toujours dans un état qui compile et passe la CI. Tout changement passe par une branche et une pull request.

La branche porte le type du changement en préfixe, suivi d'une description courte en kebab-case :

```
feat/auth
feat/course-list
fix/chapter-order
```

## Commits et pull requests

Les messages de commit et les titres de PR suivent [Conventional Commits](https://www.conventionalcommits.org/fr/) :

```
<type>: <description à l'impératif, en minuscules>
```

| Type       | Usage                                          |
| ---------- | ---------------------------------------------- |
| `feat`     | nouvelle fonctionnalité                        |
| `fix`      | correction de bug                              |
| `docs`     | documentation uniquement                       |
| `refactor` | réorganisation sans changement de comportement |
| `test`     | ajout ou correction de tests                   |
| `build`    | dépendances, configuration Vite ou TypeScript  |
| `ci`       | workflows GitHub Actions                       |
| `chore`    | le reste (fichiers de config, nettoyage)       |

Le code et ses commentaires sont en anglais, les textes affichés en français.

## Avant de pousser

```powershell
npm run check
```

Ce sont les vérifications de la CI : format, lint, types, tests et build. Le projet tourne en zéro avertissement, un warning d'oxlint fait échouer le lint. Pour corriger le format automatiquement :

```powershell
npm run format
```

## Ce qui ne va jamais dans le dépôt

- `.env.local` et tout autre fichier `.env.*` sauf `.env.example`
- les clés de compte de service Firebase (`*.json` téléchargés depuis la console Google Cloud)

Ils sont déjà dans le `.gitignore`.

## CI

Le workflow `ci.yml` tourne à chaque pull request vers `main` et à chaque push sur `main` : format, lint, types, tests, puis build.

Dependabot ouvre chaque semaine des PR de mise à jour pour les dépendances npm et les actions GitHub.
