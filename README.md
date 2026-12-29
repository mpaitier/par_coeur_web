# Par cœur (web)

Version web de [Par cœur](https://github.com/mpaitier/par_coeur), l'application Android pour apprendre ses définitions de cours niveau par niveau. Le site utilise le même projet Firebase que l'app : un compte et ses cours sont les mêmes sur le téléphone et sur l'ordinateur.

## Stack

- React 19 et TypeScript 7, construits avec Vite
- Firebase (Authentication, Firestore et Storage pour les images), le même projet que l'app Android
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

`VITE_FIREBASE_STORAGE_BUCKET` (par exemple `par-coeur-83.firebasestorage.app`) sert aux images importées depuis l'appareil. Sans elle, le site marche mais l'envoi des images échoue avec un message.

Ces valeurs ne sont pas des secrets au sens strict (elles finissent dans le JavaScript servi au navigateur) : ce sont les règles Firestore, versionnées dans le dépôt Android, qui protègent les données. Elles restent hors du dépôt par cohérence avec `google-services.json` côté Android.

### Images

Les définitions et les questions des flashcards peuvent avoir jusqu'à 5 images, comme dans l'app : un lien vers une image en ligne, ou un fichier de l'appareil compressé dans le navigateur (JPEG, 1600 px au plus) puis envoyé sur Firebase Storage, dans la limite de 50 par semaine et de 1 000 images stockées par compte, copies de la librairie comprises. La semaine va du lundi au dimanche ; elle est comptée avec les envois de l'app dans `users/{uid}` (`imageWeek`, `imageWeekCount`), et supprimer une image ne rend pas sa place. Au-delà de 1 000 images, copier un élément de la librairie n'est pas bloqué : la copie affiche les images de l'auteur par un lien, au lieu de dupliquer les fichiers. Les fichiers qu'aucun élément n'utilise plus sont effacés une fois par semaine et par navigateur, 30 secondes après l'ouverture du site. Le bouton (i) à côté des images explique comment héberger une image sur Postimages ou ImgBB et coller son lien direct, qui ne compte pas dans la limite. Les règles de Storage (`storage.rules`) sont versionnées dans le dépôt Android, comme celles de Firestore.

Copier depuis la librairie un élément dont l'image a été importée duplique le fichier : le navigateur doit pouvoir le lire, ce que Storage refuse tant que le bucket n'autorise pas les adresses du site (CORS). À faire une fois, avec le fichier `storage-cors.json` du dépôt :

```powershell
gcloud storage buckets update gs://par-coeur-83.firebasestorage.app --cors-file=storage-cors.json
```

Sans ce réglage, la copie garde un lien vers l'image de l'auteur au lieu de la dupliquer, et l'export en ZIP échoue sur les images.

### Conditions d'utilisation et modération

Comme dans l'app, il faut accepter les conditions d'utilisation avant d'utiliser le site : à la création du compte, ou à la première visite pour un compte qui ne les a pas encore acceptées. Seules sorties possibles : accepter ou se déconnecter. La version acceptée est écrite dans le profil (`users/{uid}`, champs `termsVersion` et `termsAcceptedAt`), si bien qu'une acceptation sur le téléphone vaut aussi pour le site, et inversement.

Le texte est une copie de celui de l'app (`app/src/main/res/raw/terms_of_use.md` côté Android, `src/features/moderation/presentation/components/termsOfUse.md` ici), et sa version est `TERMS_VERSION` (`TermsOfUse.VERSION` côté Android). Pour publier un nouveau texte, on change le fichier et la version dans les deux dépôts en même temps : chacun devra l'accepter à nouveau.

Dans la librairie, le menu de chaque résultat permet de signaler le contenu ou son auteur (motif, commentaire de 500 caractères au plus, obligatoire pour « Autre chose ») et de bloquer l'auteur. Les signalements vont dans la collection `reports` et se lisent depuis la console Firebase. Les blocages sont des documents privés de `blocks` : les résultats d'un auteur bloqué sont écartés dans le navigateur. La partie Confidentialité de l'onglet Aide des paramètres liste les auteurs bloqués, permet de les débloquer et ouvre les conditions d'utilisation et la politique de confidentialité. Les règles Firestore de ces deux collections sont dans le dépôt Android.

### Paramètres, retours et sauvegarde

Les paramètres ont trois onglets, comme dans l'app : Préférences (Apparence), Compte (Profil, Sauvegarde, Compte) et Aide (Aide, Confidentialité). Les anciennes adresses (`?tab=profile`, `?tab=privacy`) ouvrent l'onglet qui contient maintenant leur partie.

La partie Aide envoie un bug ou une idée dans la collection `feedback`, avec la version du site (celle de `package.json`) et le navigateur à la place du téléphone. L'adresse du compte n'est jointe que si la case « J'accepte d'être recontacté » est cochée. La Cloud Function `notifyFeedback` du dépôt Android l'envoie ensuite par e-mail.

La partie Sauvegarde exporte le compte en JSON ou en ZIP, au même format que l'app (décrit dans `docs/sauvegarde.md` du dépôt Android) : un fichier exporté par l'app s'importe sur le site, et inversement. Le ZIP est fait dans le navigateur avec [fflate](https://github.com/101arrowz/fflate). L'import ajoute tout à côté de l'existant, avec de nouveaux ids et la progression ; les cours reviennent non publiés, et les images d'un ZIP sont envoyées à nouveau dans les limites de la semaine et du compte.

### Pages utilisateur et abonnements

Le menu d'un résultat de la librairie ouvre la page de son auteur, à l'adresse `/users/<uid>`. Elle est construite à partir de ses fiches `library`, que tout utilisateur connecté peut lire : le nom d'utilisateur, l'école et la promo en viennent, le profil `users` restant privé. La page liste ses cours partagés, puis les chapitres d'un cours (`?course=`), puis les définitions et flashcards d'un chapitre (`&chapter=`), en lecture seule. Chaque élément s'ajoute à ses propres cours, et la flèche retour remonte d'un niveau.

Le filtre « Utilisateurs » de la librairie cherche les noms d'utilisateur avec les mêmes mots-clés que le reste de la recherche. Quelqu'un qui ne partage rien n'a pas de fiche, donc pas de page.

Le bouton « Suivre » de la page crée un document privé dans `follows` : la personne suivie n'en sait rien. Les personnes suivies s'affichent à l'ouverture de la librairie et dans le filtre « Utilisateurs » quand le champ est vide. Bloquer quelqu'un arrête de le suivre.

En ajoutant un élément de la librairie, on peut le renommer (nom du cours, titre du chapitre, terme ou question). Laissé vide, le champ garde le nom d'origine.

### Import et export de listes

Le format est celui de l'app, décrit dans `docs/import-export.md` du dépôt Android, et le code de la feature `transfer` en est un portage avec les mêmes cas de test : une liste exportée par l'app se lit sur le site, et inversement.

Dans un chapitre, le bouton à flèche entrante de la barre du haut ouvre `/chapters/<id>/import` (`?kind=flashcards` depuis l'onglet des flashcards). On colle le texte ou on ouvre un fichier (CSV, texte, export de Quizlet ou d'Anki, 5 Mo au plus, en UTF-8, UTF-16 ou Windows-1252), puis l'aperçu propose le type, le séparateur (trouvé tout seul, choisi, ou personnalisé comme dans l'export de Quizlet), une case par élément, les lignes ignorées et le choix pour les doublons. La flèche retour de l'aperçu revient au texte. Les éléments importés sont ajoutés en une seule écriture, publics et sans progression, comme à la main.

Le bouton à flèche sortante exporte le chapitre ou, depuis la liste des chapitres, le cours. Le fichier est téléchargé : un CSV avec des points-virgules (UTF-8 avec BOM pour Excel) ou un texte avec des tabulations pour Quizlet et Anki, et pour un cours un ZIP avec un fichier par chapitre, fait avec fflate. À la place de la feuille de partage d'Android, « Copier le texte » met la liste d'un chapitre dans le presse-papiers. Ni les images ni la progression ne sont exportées : la sauvegarde sert à ça.

### Séries d'exercices

Dans la fenêtre Exercice, chaque onglet propose une définition ou une flashcard au hasard, ou toutes. Pour toutes, on choisit l'ordre : aléatoire, ordre de création (les plus anciennes d'abord) ou ordre alphabétique sur le terme ou la question. Seul le bouton « Lancer », à côté d'« Annuler », démarre la série, comme dans l'app depuis sa version 0.4.0-beta.2.

L'ordre de création des définitions vient du champ `createdAt` (millisecondes), écrit par le site et par l'app depuis cette version. Les définitions plus anciennes valent 0 : elles passent en premier, par ordre alphabétique entre elles. Les définitions ajoutées d'un coup, par l'import d'une sauvegarde, reçoivent des dates qui se suivent dans l'ordre du fichier.

### Chapitres et cours appris

La carte d'un chapitre ou d'un cours a une barre de couleur : vert pour ce qui est appris, bleu pour une flashcard trouvée avec l'indice, orange pour « presque » et pour une définition en cours de niveau, rouge pour faux, gris pour ce qui n'a jamais été fait. Une définition est apprise au niveau 4, une flashcard quand son dernier résultat est « Vrai ». Quand tout est appris, « Appris » s'affiche à côté du titre ; une flashcard ratée ensuite le retire. Un cours compte aussi ses chapitres appris, sans les chapitres vides.

### Profs des chapitres

Ces deux fonctions n'existent que sur le site pour l'instant. Quand un cours a des profs, la fenêtre « Nouveau chapitre » les propose sous le titre, à cocher. Les profs choisis sont enregistrés dans `teacherIds`, comme avec « Profs du chapitre » sur un chapitre existant, donc l'app les affiche aussi.

Dans un cours dont au moins un chapitre a un prof, les chapitres sont regroupés en accordéons : un groupe par prof dans l'ordre des profs du cours, puis « Sans prof ». Un chapitre qui a deux profs apparaît dans les deux groupes. Les groupes sont ouverts au départ, et ceux qu'on replie restent repliés dans ce navigateur (localStorage `folded_teacher_groups`, par cours).

### Flashcards : indice, modèle de réponse et fiche

Repris de l'app Android (décembre 2026). La question d'une flashcard est en Markdown, comme la réponse ; les tris et la librairie l'utilisent sans ses symboles.

Les fenêtres de création et de modification ont deux modes. « Simple » n'a que la question et la réponse, sans barre Markdown. « Avancé » ajoute la barre Markdown et deux champs facultatifs, enregistrés dans `hint` et `answerTemplate` : l'indice, et le modèle de réponse (les intitulés à ne pas réécrire). La fenêtre de création s'ouvre en Simple et garde le mode choisi pour les flashcards suivantes jusqu'à sa fermeture. Celle de modification s'ouvre en Avancé quand la flashcard a un indice, un modèle ou du Markdown. Les champs sont sur deux colonnes, la question et la réponse en haut, l'indice et le modèle en dessous, et passent sur une seule colonne quand la fenêtre est étroite. Chaque champ a une hauteur minimale et grandit avec le texte, en gardant toujours deux lignes vides sous la dernière. Les deux fenêtres s'ouvrent à 1040 px de large (celle de création d'une définition à 860 px), dans la limite de l'écran, et se redimensionnent en largeur et en hauteur par leur coin bas droit. En création, mode Avancé, un interrupteur « Garder ce modèle pour la flashcard suivante » remet le même modèle de réponse dans la flashcard suivante.

Pendant l'entraînement, le bouton (i) affiche l'indice. Une bonne réponse trouvée après l'avoir ouvert est enregistrée à part, `HINT`, en bleu (« Vrai avec l'indice ») : historique, tri par dernier résultat, filtre de la fenêtre Exercice et récapitulatif. L'interrupteur « Ajouter le modèle de réponse » ajoute le modèle à la fin de la réponse, sans effacer ce qui est écrit, et ne se désactive plus pour la carte.

La zone de réponse de l'entraînement montre six lignes au départ et grandit avec le texte, sans barre de défilement. À la correction, un clic sur la carte ou sur son bouton en haut à droite remet la question, puis la réponse. On juge la carte avec les boutons, en la glissant, ou avec les flèches du clavier : gauche pour non, bas pour un peu, droite pour oui. Une flèche qui ne correspond à aucun bouton affiché ne juge rien et garde son rôle de défilement. Les flèches du clavier n'existent que sur le site.

La barre d'espace retourne aussi la carte, à l'entraînement comme sur la fiche d'une flashcard, sauf dans un champ de texte (elle y écrit une espace) et sur un bouton (elle appuie dessus).

Au-dessus de la carte, une barre montre l'avancement de la série : un segment par carte, de la couleur du verdict, et le nombre de cartes qui restent. Une carte à faire garde en teinte claire la couleur de son dernier résultat, repris aussi autour de la carte et dans « La dernière fois : … ». Deux flèches rouvrent les cartes déjà jugées, avec la réponse écrite. Y donner un autre verdict corrige la dernière révision dans l'historique, sans en ajouter une. Le récapitulatif permet de revenir à la dernière carte. Les réponses écrites restent en mémoire dans la page : un rechargement les efface, la barre garde les couleurs.

À la correction, « Modifier » change les textes de la flashcard et les images de sa question.

Sur la fiche d'une flashcard, on la retourne aussi en la glissant sur le côté. Après 12 secondes sans clic ni touche côté question, « Glisser la carte pour la retourner » s'affiche au-dessus et la carte esquisse le geste, toutes les 4,5 secondes. Deux flèches ouvrent la flashcard précédente ou suivante du chapitre, dans l'ordre du tri choisi. Les vignettes des images montrent l'image entière. Sur un écran de 1100 px ou plus, les images de la flashcard s'affichent en grand à droite de la carte, sur la fiche comme pendant l'entraînement. La visionneuse s'ouvre sur la page floutée ; son cadre se redimensionne par son coin, les boutons, la molette ou deux doigts zooment, et un clic à côté de l'image la ferme.

### Publication sur le Play Store

La page <https://par-coeur-83.web.app/confidentialite> affiche la politique de confidentialité sans compte. Son texte, `src/features/moderation/presentation/components/privacyPolicy.md`, est une copie de `docs/confidentialite.md` du dépôt Android : à recopier à chaque modification, comme les conditions d'utilisation.

La page <https://par-coeur-83.web.app/suppression-compte> se lit sans compte : c'est l'adresse à donner dans le formulaire Sécurité des données de la Play Console. Elle explique où supprimer son compte dans l'app et sur le site, ce qui est effacé et à qui écrire sans accès au compte. La suppression efface les mêmes collections que l'app (`OWNED_COLLECTIONS` dans `src/core/firebase/collections.ts`), y compris `feedback` que seule l'app écrit pour l'instant.

En bas du menu ☰, « Télécharger pour Android » mène à la dernière version publiée sur GitHub, préversions comprises, demandée à l'API GitHub à l'ouverture du menu. Une fois l'app sur le Play Store, renseigner `PLAY_STORE_URL` dans `src/features/download/data/repositories/GitHubAndroidAppRepository.ts` : le lien mènera au store.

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

`firebase.json` renvoie toutes les adresses de l'app vers `app.html` pour que la navigation côté navigateur marche aussi après un rechargement de page. Les fichiers de `assets/`, dont le nom change à chaque build, sont mis en cache un an ; la présentation et l'accueil sont revérifiés à chaque visite.

### Page de présentation et référencement

À l'adresse <https://par-coeur-83.web.app/>, un visiteur et Google trouvent une page statique qui présente le site : `landing/index.html`, sans React, avec sa police, ses captures et l'image de partage dans `public/presentation/`. L'accueil de l'app est à `/accueil`.

Quand quelqu'un est connecté, l'app garde une marque `signed_in` dans le localStorage (`src/core/utils/signedInMark.ts`). La page la lit et remplace « Se connecter » et « Créer un compte gratuit » par « Ouvrir mes cours », sans jamais rediriger. L'écran de connexion mène à la page de présentation.

Au build, le plugin `landingPage` de `vite.config.ts` nomme la page de l'app `app.html` et met la présentation dans `index.html`. `npm run dev` et `npm run preview` suivent les mêmes adresses.

`public/robots.txt` autorise les moteurs de recherche et leur donne `public/sitemap.xml`. Les pages de l'app sont en `noindex` : seule la présentation doit sortir dans les résultats.

Pour la Google Search Console, ajouter une propriété « Préfixe de l'URL » avec `https://par-coeur-83.web.app/`, choisir la validation par fichier HTML et mettre le fichier `google….html` téléchargé dans `public/`. Il doit y rester. Une fois le site en ligne, envoyer `sitemap.xml` dans Sitemaps, puis demander l'indexation de la page dans Inspection de l'URL.

Avec un autre nom de domaine, changer l'adresse dans la page (canonical, `og:url`, `og:image`, données structurées), `robots.txt`, `sitemap.xml` et `landingPage.test.ts`.

## Vérifications

```powershell
npm run check        # format, lint, types, tests et build, comme la CI
npm run format       # corriger le format automatiquement
npm run test:watch   # tests relancés à chaque modification
```

Le projet tourne en zéro avertissement : un warning d'oxlint fait échouer `npm run lint`.
