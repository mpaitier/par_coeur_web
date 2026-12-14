# Politique de confidentialité

Dernière mise à jour : 14 décembre 2026

Par cœur est une application Android pour apprendre ses définitions de cours, développée par Mathias Paitier, avec une version web qui utilise le même compte et les mêmes données. Cette page explique quelles données l'app enregistre, où elles vont, qui peut les voir et comment les supprimer.

## Données enregistrées

**Compte.** La connexion passe par Firebase Authentication, un service de Google. L'app y enregistre l'adresse e-mail et, pour une connexion par e-mail, le mot de passe sous une forme chiffrée que personne ne peut relire. Pour une connexion avec Google, Firebase Authentication reçoit aussi les informations de base du compte Google (nom et photo de profil) ; l'app ne les utilise pas.

**Contenu.** Les années d'étude, cours, chapitres, définitions, flashcards, profs, échéances et la progression d'apprentissage (niveau de chaque définition, résultats des flashcards et dates des exercices) sont enregistrés dans Cloud Firestore, une base de données de Google, et rattachés au compte.

**Images.** Une image ajoutée depuis la galerie du téléphone est compressée puis enregistrée dans Firebase Storage, un service de stockage de Google, et rattachée au compte. Une image ajoutée par un lien n'est pas copiée : l'app garde seulement le lien.

**Profil.** Le nom d'utilisateur, obligatoire, ainsi que l'école et la promo, facultatives. Le nom de l'école est aussi ajouté à une liste commune d'écoles, proposée aux autres utilisateurs quand ils remplissent leur profil. Cette liste contient seulement des noms d'écoles, sans lien avec un compte.

**Conditions d'utilisation.** La version des conditions d'utilisation acceptée et la date de cette acceptation.

**Signalements et blocages.** Quand un utilisateur signale un contenu ou un auteur de la librairie, le signalement est enregistré avec son motif, son commentaire éventuel, le titre de l'élément et le nom d'utilisateur de son auteur. La liste des auteurs bloqués est aussi enregistrée, pour les masquer de la librairie, ainsi que la liste des utilisateurs suivis, pour retrouver leur page.

**Retours sur l'app.** Un bug signalé ou une idée envoyée depuis les paramètres est enregistré avec son objet, son message, la version de l'app, celle d'Android et le modèle du téléphone. L'adresse e-mail du compte n'y est ajoutée que si l'utilisateur accepte d'être recontacté. Ces retours ne sont lus que par le développeur de l'app.

**Sur le téléphone uniquement.** Le thème choisi, l'activation des rappels et des vibrations, l'ordre de tri des flashcards, les couleurs récemment utilisées et la place des boutons flottants restent dans le téléphone et ne sont envoyés nulle part. Les rappels d'échéances sont programmés par le téléphone lui-même : aucun serveur n'envoie de notification.

L'app ne contient ni publicité, ni outil de mesure d'audience, ni outil de suivi. Elle ne collecte pas la position, les contacts ni les fichiers du téléphone.

## Qui peut voir quoi

Par défaut, tout ce qui est créé dans l'app est privé : seul le titulaire du compte peut le lire.

Un cours rendu public, avec ceux de ses chapitres, définitions et flashcards qui ne sont pas marqués privés, devient visible dans la librairie par tous les utilisateurs connectés de l'app. Ils voient alors le contenu partagé et ses images, les noms de profs indiqués, ainsi que le nom d'utilisateur, l'école et la promo du profil, et l'année d'étude où le cours est rangé. Ils ne voient jamais l'adresse e-mail, la progression ni les échéances.

Les signalements ne sont lisibles que par leur auteur et par le développeur de l'app, qui les examine pour retirer les contenus contraires aux conditions d'utilisation. La personne signalée n'est pas prévenue de qui l'a signalée. Les listes des auteurs bloqués et des utilisateurs suivis ne sont visibles que par leur titulaire : personne n'est prévenu d'être suivi ou bloqué.

Ce qu'une personne partage est aussi regroupé sur sa page, que les autres utilisateurs ouvrent depuis la librairie ou en cherchant son nom d'utilisateur. Cette page ne montre rien de plus que la librairie.

Un autre utilisateur peut copier un élément partagé dans ses propres cours. Cette copie lui appartient et ne dépend plus de l'original : rendre le cours privé ou le supprimer ensuite ne retire pas les copies déjà faites.

Les données ne sont ni vendues, ni louées, ni transmises à des tiers, en dehors de Google qui les héberge pour le compte de l'app (Firebase).

## Durée de conservation

Les données sont gardées tant que le compte existe. Se déconnecter ne les efface pas : elles reviennent à la connexion suivante, sur ce téléphone ou un autre.

## Récupérer ses données

Dans **Paramètres > Compte > Sauvegarde**, l'app prépare sur le téléphone une copie de tout ce qui a été créé : années, cours, chapitres, définitions, flashcards, échéances, progression, profil et, dans le ZIP, les images envoyées. Le fichier n'est envoyé nulle part par l'app : c'est l'utilisateur qui choisit où le partager. Une sauvegarde peut ensuite être réimportée, sur ce compte ou un autre.

## Supprimer ses données

Chaque élément peut être supprimé depuis l'app à tout moment. Pour tout supprimer d'un coup, aller dans **Paramètres > Compte > Supprimer mon compte**, dans l'app ou sur le site. Après confirmation du mot de passe (ou une nouvelle connexion avec Google), l'app efface les images envoyées, les années, cours, chapitres, définitions, flashcards, échéances, la progression, les fiches de la librairie, les signalements envoyés, les auteurs bloqués, les utilisateurs suivis, les retours envoyés, le nom d'utilisateur et le profil, puis le compte lui-même. Cette suppression est définitive.

Seuls restent le nom d'école ajouté à la liste commune, qui n'est rattaché à aucun compte, et les copies que d'autres utilisateurs ont faites d'éléments partagés.

## Droits

Conformément au RGPD, chacun peut accéder à ses données, les corriger ou les supprimer. L'accès, la correction, la suppression et la récupération des données (sauvegarde) se font directement dans l'app. Pour toute autre demande, ou une question sur cette politique, écrire à [mpaitier.apps@gmail.com](mailto:mpaitier.apps@gmail.com).

## Modifications

Cette page peut évoluer avec l'app. La date en haut indique la dernière mise à jour, et l'historique des modifications est visible dans le dépôt.
