# Journal de bord du projet Maïa

Ce document raconte l'évolution du projet dans l'ordre chronologique. J'ai
reconstitué les premières entrées à partir de l'historique Git, des spécifications
fonctionnelles et des spécifications techniques. À partir du 11 septembre 2026,
je l'alimente au fil des changements apportés au dépôt.

## 21 mai 2026 - Initialisation du projet

### Fondation du produit

J'ai initialisé le workspace Maïa et posé les documents qui décrivent la mission,
le MVP, les parcours fonctionnels et les choix techniques. Le dépôt contient dès
le départ une structure commune, les scripts npm et les règles d'exclusion Git.

**Objectif :** disposer d'une base partagée pour construire une application de
running adaptée à la physiologie féminine.

**Commit :** `bd9f83a` (`chore: initialize project workspace`)

### Socle backend et base de données

J'ai créé le backend Fastify, configuré Drizzle et préparé le premier schéma
PostgreSQL. J'ai également ajouté JWT, CORS, le format commun des réponses API et
un environnement Docker local avec PostgreSQL.

**Fonctionnalités concernées :** socle API, authentification JWT, modèle de données
du MVP.

**Commit :** `8b72fcd` (`chore(backend): set up Fastify Drizzle environment`)

### Socle mobile

J'ai initialisé l'application React Native avec Expo, sa configuration et la
gestion de l'URL d'API. Cette première version fournit le point de départ mobile
du produit.

**Fonctionnalité concernée :** application mobile Maïa.

**Commit :** `89af9a5` (`chore(frontend): scaffold Expo mobile environment`)

### Première landing page

J'ai réalisé une première version de la page d'accueil et ajouté l'icône de
l'application. Cette étape a permis de tester rapidement l'identité visuelle et
la présentation du concept.

**Fonctionnalité concernée :** acquisition et découverte de Maïa.

**Commit :** `84636a4` (`feat: landing page test`)

## 11 juin 2026 - Identité visuelle, authentification et qualité

### Charte graphique

J'ai documenté les couleurs, les typographies, les principes visuels et les règles
d'utilisation de la marque Maïa. Cette charte devient la référence pour les écrans
mobiles et les composants partagés.

**Commit :** `3da17ac` (`docs: add Maia brand guidelines`)

### Fondation de l'interface mobile

J'ai restructuré l'interface autour d'un thème partagé, d'espacements cohérents,
de typographies de marque et d'un bouton réutilisable. La landing page a été
extraite dans un écran dédié.

**Fonctionnalités concernées :** design system mobile, landing page.

**Commits :** `d4d09a` (`chore(frontend): add branded UI foundation`) et
`9b1aee1` (`chore(frontend): refresh npm audit lockfile`).

### Premiers parcours d'authentification

J'ai ajouté la navigation d'onboarding, les écrans d'inscription et de connexion,
un layout commun et les champs de formulaire. J'ai ensuite affiné l'écran de
connexion et son alignement avec la maquette Figma.

**Fonctionnalité concernée :** EPIC 1, création de compte et connexion.

**Commits :** `ce7ce8d`, `84dce7c` et `1e9eb4f`.

### Outillage de qualité et preview web

J'ai installé ESLint, Prettier, Husky et une première GitHub Action. J'ai aussi
activé la preview Expo Web pour tester le parcours mobile depuis un navigateur.

**Chantiers concernés :** qualité du code, automatisation et environnement de
développement.

**Commits :** `7d08ca5` et `13122bb`.

## 12 juin 2026 - Exécution locale conteneurisée

### Dockerisation de la preview

J'ai ajouté les Dockerfiles du frontend et du backend ainsi que leur orchestration
dans Docker Compose. J'ai documenté le lancement local et ajouté la construction
des images Docker à la CI.

**Chantier concerné :** infrastructure locale et reproductibilité.

**Commits :** `0c172eb` et `ddc1336`.

### Compatibilité Expo Go

J'ai aligné le projet sur Expo SDK 54 pour garantir son exécution dans Expo Go sur
iOS, puis restauré les visuels d'authentification compatibles avec cette version.

**Fonctionnalité concernée :** expérience mobile et compatibilité iOS.

**Commits :** `ff1f2da` et `1e17900`.

## 10 septembre 2026 - Landing commerciale et authentification complète

### Landing page mobile et animation d'introduction

J'ai transformé l'accueil en landing mobile plus commerciale, plus aérée et plus
visuelle. J'ai ajouté une animation plein écran aux couleurs de Maïa : le logo
pulse au centre avant un fondu vers la landing page. Le CTA accompagne désormais
l'utilisatrice vers l'aventure Maïa.

**Fonctionnalité concernée :** découverte du produit et conversion vers
l'inscription.

**Commits :** `9b95de6` et `ead1c06`.

### Animations d'interface et pipeline initial

J'ai ajouté des retours animés sur les boutons et les transitions de navigation.
J'ai également posé un pipeline CI manuel pour commencer à contrôler le projet.

**Chantiers concernés :** UX mobile et qualité logicielle.

**Commit :** `23a47e8`.

### Authentification MVP de bout en bout

J'ai implémenté les routes backend d'inscription et de connexion, la génération
JWT, le stockage du token côté application et la restauration de session. Les
écrans mobiles appellent maintenant réellement l'API et redirigent vers le premier
écran connecté.

J'ai ensuite corrigé le parcours mobile, les soumissions par le clavier et les
messages d'erreur. J'ai adapté la résolution de l'URL API pour le navigateur et
fait transiter la preview par une gateway Nginx afin de relier correctement le
frontend, le backend et PostgreSQL dans Docker.

**Fonctionnalité concernée :** EPIC 1, inscription, connexion et session
authentifiée.

**Commits :** `1da0f8f`, `5fcdd83`, `3ce1c50` et `8d68b64`.

### Onboarding et profil utilisateur

J'ai enrichi l'inscription, ajouté la configuration du profil et créé les routes
utilisateur nécessaires. Le parcours connecté dispose d'un écran d'accueil et les
informations physiologiques utiles au MVP peuvent être renseignées.

**Fonctionnalité concernée :** EPIC 1, profil, niveau, objectif et données du
cycle.

**Commit :** `6ecb5d8`.

### Consolidation de la CI et de l'environnement

J'ai activé automatiquement les contrôles de qualité, remis en place les hooks et
les configurations de formatage, puis câblé le shell Expo de marque. J'ai mis à
jour les runtimes des conteneurs et fait fonctionner GitHub Actions avec Node 24.
J'ai enfin documenté la preview et ajouté la source de design Maïa.

**Chantiers concernés :** CI, infrastructure, frontend et documentation.

**Commits :** `d914b9c`, `e2dbe5b`, `a0bdf43`, `dafc34c` et `95c0357`.

### Validation et sécurité des formulaires

J'ai renforcé les validations côté backend et frontend : format de l'adresse
e-mail, politique de mot de passe, contraintes du profil et retours d'erreur. J'ai
ajouté une aide visuelle pour les exigences du mot de passe et amélioré le
contraste des interactions.

J'ai aussi restauré les accents et caractères français dans tous les textes de
l'application et dans les réponses de l'API.

**Fonctionnalité concernée :** EPIC 1, sécurité et accessibilité des formulaires.

**Commits :** `d5d9400`, `a9d0d49` et `93c2ec7`.

## 11 septembre 2026 - Backend métier et contrôle qualité

### Fiabilisation de PostgreSQL et de l'authentification

J'ai ajouté une étape de migration avant le démarrage de l'API pour éviter les
erreurs 500 provoquées par une base non initialisée. J'ai créé un test d'intégration
qui vérifie l'inscription contre une vraie instance PostgreSQL dans la CI.

**Fonctionnalité concernée :** EPIC 1, fiabilité de la création de compte.

**Commits :** `74904a6` et `79afdd4`.

### Cycle et recommandation quotidienne

J'ai développé les endpoints et services qui exposent la phase du cycle et la
séance recommandée du jour. J'ai couvert la logique métier avec des tests et ajouté
les routes correspondantes à la gateway Nginx.

**Fonctionnalités concernées :** EPIC 2, suivi du cycle, et EPIC 3,
recommandation d'entraînement quotidienne.

**Commits :** `ea630c7` et `fac36d4`.

### Suivi des séances et statistiques

J'ai fait évoluer le schéma pour garantir une seule séance active par
utilisatrice. J'ai ajouté les routes de démarrage et de fin de séance, les services
de tracking, les statistiques et leurs tests. La gateway expose maintenant ces
nouveaux endpoints.

**Fonctionnalités concernées :** EPIC 4, suivi de séance, et EPIC 5,
statistiques personnelles.

**Commits :** `079f071`, `e58ffae` et `7071d08`.

### Persistance des entraînements et adaptation par feedback

J'ai ajouté les tables nécessaires pour persister les entraînements et les retours
de fin de séance. La recommandation quotidienne peut désormais s'adapter au
feedback enregistré, avec des tests de service et un scénario d'intégration
étendu.

**Fonctionnalités concernées :** EPIC 3, entraînement adaptatif, et EPIC 4,
feedback de séance.

**Commits :** `315c50e` et `22f07bf`.

### Quality Gate SonarCloud

J'ai intégré SonarCloud à GitHub Actions avec la clé du projet de l'organisation
`maia-organization`. Le scanner attend le résultat du Quality Gate et la CI échoue
si Sonar remonte une issue ouverte sur une pull request. L'action tierce est
épinglée sur un SHA immuable.

J'ai limité cette analyse aux pull requests : elles sont contrôlées avant leur
merge, tandis que les pushes sur `develop` ne lancent pas une analyse de branche
secondaire incompatible avec la configuration SonarCloud actuelle.

**Chantier concerné :** sécurité, qualité et CI.

**Commits :** `61ce8ba` et `5b5c13e`.

### Retrait d'une configuration locale sensible

J'ai retiré `opencode.json` du dépôt afin de ne plus versionner une configuration
locale contenant des données sensibles. La suppression a été isolée dans une pull
request et validée par l'ensemble de la CI et par SonarCloud.

**Chantier concerné :** sécurité du dépôt.

**Commit :** `79c2909`.

### Mise en place du présent journal

J'ai créé ce journal rétroactif afin de rendre l'avancement produit et technique
lisible depuis le début du projet. J'ai également ajouté une consigne persistante
dans `AGENTS.md` : chaque future modification de code, d'infrastructure ou de CI
doit compléter ce fichier dans la même pull request.

**Chantier concerné :** documentation et suivi du projet.

### Préparation du backlog automatisé

J'ai défini quatre rôles de travail dans `AGENTS.md` : Product et Backlog,
Frontend Mobile, Backend et Infrastructure. Chaque rôle connaît les documents de
référence qu'il doit lire et les limites de son intervention.

J'ai également analysé les spécifications, le journal et le code existant pour
préparer un dry-run du futur backlog GitHub. La proposition regroupe les doublons,
normalise les identifiants et distingue les fonctionnalités terminées, partielles
et encore au backlog. Aucune Issue et aucun GitHub Project n'ont été créés pendant
cette étape.

**Chantier concerné :** organisation produit et automatisation du backlog.

## 1er octobre 2026 - Pilotage produit dans GitHub

### Automatisation du backlog et du Project

J'ai transformé les spécifications fonctionnelles et le journal historique en un
manifeste versionné comprenant 6 EPIC, 36 User Stories et 7 chantiers techniques.
J'ai créé une synchronisation idempotente qui contrôle les doublons, gère les
labels et alimente le Project GitHub avec les statuts, priorités, estimations,
sprints et dates.

J'ai initialisé le Project `Maïa - Produit` avec ses vues Kanban et Roadmap. Les
48 éléments issus de l'historique sont importés et une Issue technique suit cette
automatisation pendant sa revue. J'ai aussi formalisé dans `AGENTS.md` le cycle à
suivre avant chaque modification : retrouver le ticket, contrôler ses critères,
actualiser son statut et journaliser le travail dans la même pull request.

**Chantier concerné :** `TECH-PRODUCT-001`, organisation produit et suivi du
développement.

**Vérifications :** lint, formatage, dry-run sans doublon, 48 Issues et 48 cartes
GitHub contrôlées avant l'ajout du ticket de cette automatisation. J'ai ensuite
corrigé les deux alertes de sécurité et de performance signalées par SonarCloud
sur le script de synchronisation. Ce script d'orchestration reste analysé par
SonarCloud, mais il est exclu de la mesure de couverture applicative que le projet
ne collecte actuellement que pour le backend.

**Commits :** `d8227d8`, `5048134`, `85d78ec` et `8531088`, fusionnés par la
pull request `#61` (`acff9c9`).

### Finalisation de la modification du profil

J'ai terminé le parcours mobile de modification du profil. Les informations sont
rechargées à chaque ouverture, les changements de champs et d'options effacent
les anciens messages, et la confirmation de sauvegarde reste visible avant le
retour à l'accueil.

Côté API, j'ai regroupé la mise à jour du profil et du cycle dans une transaction
PostgreSQL afin d'éviter un enregistrement partiel. J'ai isolé la validation du
profil et ajouté des tests sur les valeurs autorisées, la protection JWT de la
route et le rejet des données invalides.

**Fonctionnalité concernée :** `US-PROFILE-001`, modification du profil.

**Vérifications :** lint, 30 tests Jest, smoke test avec PostgreSQL, reconstruction
Docker et parcours Playwright sur un viewport mobile de 390 x 844 pixels.

**Commits :** `dc5e41a` et `268b892`.

### Mesure de la couverture backend dans SonarCloud

J'ai complété le job SonarCloud pour qu'il exécute les tests Jest avec couverture
et transmette le rapport `lcov` au scanner. Le frontend reste temporairement hors
de cette mesure tant que le projet ne dispose pas d'un runner de tests React
Native ; il continue néanmoins d'être analysé par les autres règles Sonar.

**Chantier concerné :** qualité CI nécessaire à la revue de `US-PROFILE-001`.

## 1er octobre 2026 - Consultation du profil

### Écran profil en lecture seule

J'ai ajouté l'écran de consultation du profil. Il recharge les données de
l'utilisatrice à chaque ouverture via `GET /users/me` et les présente de façon
structurée : informations personnelles, profil sportif et cycle. Un état de
chargement, un message d'erreur et un accès à la modification du profil sont
prévus pour assurer un parcours lisible sur mobile.

**Fonctionnalité concernée :** `US-PROFILE-002`, consultation du profil.

**Vérifications :** lint et contrôle du statut `In Progress` de l'Issue #22 dans
le Project GitHub.

## 2 octobre 2026 - Préférences de notifications

### Gestion des rappels depuis le profil

J'ai ajouté les préférences de notifications dans le profil : l'utilisatrice peut
activer ou désactiver les rappels, puis choisir ceux liés aux entraînements, aux
conseils de cycle et à la communauté. Les choix sont enregistrés explicitement et
un retour de succès ou d'erreur est affiché dans l'écran.

Côté API, j'ai ajouté les routes JWT de lecture et de mise à jour des préférences.
La mise à jour du réglage global et des catégories est transactionnelle ; le schéma
`notification_settings` existant a été réutilisé, sans migration.

**Fonctionnalité concernée :** `US-PREFERENCES-001`, préférences de notifications.

**Vérifications :** lint, formatage et 38 tests Jest backend, dont les scénarios
JWT, validation, lecture et sauvegarde atomique des préférences.

## 2 octobre 2026 - Onboarding

### Découverte de Maïa à la première ouverture

J'ai ajouté un parcours d'onboarding mobile en quatre étapes pour présenter le
profil, les entraînements, le cycle et la communauté. Chaque étape peut être
passée et la fin du parcours est conservée localement afin qu'il ne soit plus
affiché lors des ouvertures suivantes.

**Fonctionnalité concernée :** `US-ONBOARDING-001`, première découverte de
Maïa.

**Vérifications :** lint, formatage et export Expo Web.

## 2 octobre 2026 - Gestion du cycle

### Consultation et mise à jour du cycle

J'ai ajouté l'écran Cycle, accessible depuis l'accueil et le profil. Il affiche le
jour et la phase actuelle, permet de corriger la date de début des dernières
règles et la durée moyenne du cycle, puis confirme la prise en compte de ces
informations par les prochaines recommandations.

J'ai réutilisé les routes protégées existantes afin de conserver la mise à jour
atomique des données de cycle et du profil. J'ai complété les tests API sur la
consultation, la validation et la sauvegarde du cycle.

**Fonctionnalité concernée :** `US-CYCLE-001`, gestion du cycle menstruel.

**Vérifications :** tests Jest backend, lint, formatage et export Expo Web.

**Commits :** `5698f9a`, `129653a`, `b0b2f73`, `8be2a68`, fusionnés dans
`develop` par la pull request `#68` (`80db991`).

## 2 octobre 2026 - Recommandation personnalisée

### Séance quotidienne adaptée

J'ai relié l'accueil à la recommandation quotidienne afin d'afficher une séance
de course personnalisée avec son titre, sa durée, son intensité et la phase de
cycle prise en compte. L'écran prévoit aussi les états de chargement et d'erreur
pour que la recommandation reste compréhensible lorsque l'API est indisponible.

J'ai ajouté les tests de la route protégée de recommandation pour vérifier le
retour de la séance sauvegardée et l'unicité de la création quotidienne.

**Fonctionnalité concernée :** `US-CYCLE-002`, recommandation d'entraînement
personnalisée.

**Vérifications :** tests Jest backend, lint et formatage.

## 2 octobre 2026 - Ressenti après une séance

### Saisie facultative du ressenti

J'ai relié le lancement d'une séance au parcours de fin de séance, puis ajouté un
écran de ressenti rapide. L'utilisatrice peut noter son énergie, sa fatigue, sa
douleur et sa motivation sur une échelle de 1 à 5, ou passer cette étape sans
culpabilisation. Les données sont envoyées aux routes protégées existantes et
servent déjà à alléger la recommandation suivante lorsque le dernier ressenti
indique un besoin de récupération.

**Fonctionnalité concernée :** `US-FEEDBACK-001`, ressenti post-séance.

**Vérifications :** tests Jest backend, lint et formatage.

## 2 octobre 2026 - Visualisation des phases du cycle

### Frise prévisionnelle du cycle

J'ai enrichi l'écran Cycle avec une frise proportionnelle des phases, la mise en
avant de la phase actuelle et les dates prévisionnelles associées. Les repères
des règles et de l'ovulation sont désormais lisibles immédiatement, afin d'aider
l'utilisatrice à anticiper son cycle sans modifier le contrat API existant.

J'ai également renforcé le test de la vue de cycle pour vérifier la présence des
projections menstruelle et ovulatoire utilisées par l'interface.

**Fonctionnalité concernée :** `US-CYCLE-003`, visualisation des phases du cycle.

**Vérifications :** tests Jest ciblés des services et routes Cycle, lint et
formatage.

**Commits :** `465c84b`, `c95e76a`, fusionnés dans `develop` par la pull request
`#71` (`935eb26`).

## 2 octobre 2026 - Entraînement du jour

### Consolidation de l'US-WORKOUT-001

J'ai validé que la séance quotidienne est déjà disponible depuis le tableau de
bord : elle affiche le type, la durée et l'intensité, et s'adapte à la phase du
cycle. Cette couverture a été livrée avec `US-CYCLE-002`; je l'ai rattachée à
`US-WORKOUT-001` pour conserver un suivi backlog fidèle sans dupliquer le code.

**Vérifications :** 44 tests Jest backend, lint et formatage.

**Commits :** `b181a16`, `7c316a7`, fusionnés dans `develop` par la pull request
`#72` (`6feb5b0`).

## 2 octobre 2026 - Suivi d'une séance de running

### Chrono, GPS et pause

J'ai transformé l'écran de séance en suivi de course : le chrono et la distance
s'affichent en direct, le GPS est relevé toutes les quelques secondes et la
séance peut être mise en pause puis reprise. À l'arrêt, les coordonnées sont
envoyées à l'API pour enregistrer la durée, la distance et l'allure finale. Les
segments parcourus pendant une pause ne sont pas comptabilisés.

**Fonctionnalité concernée :** `US-SESSION-001`, séance de running.

**Vérifications :** tests Jest ciblés du calcul des métriques, lint et
formatage.

**Commits :** `c8a91ee`, fusionné dans `develop` par la pull request `#73`
(`f794db7`).

## 2 octobre 2026 - Validation d'une séance terminée

### Récapitulatif, validation et plan du jour

J'ai ajouté un écran récapitulatif après l'arrêt d'une séance : il affiche la
durée, la distance et l'allure moyenne calculées par l'API, puis permet de valider
la séance via `PUT /sessions/{id}/complete` avant le ressenti facultatif. La carte
de l'entraînement du jour signale désormais une séance terminée par un badge et
une confirmation, tout en laissant la possibilité de relancer une nouvelle séance.

Côté API, `GET /workouts/today` expose un champ additif `completed`, calculé à
partir des séances terminées démarrées le jour UTC de la recommandation. La
validation reste idempotente et renvoie désormais les statistiques enregistrées
lorsqu'une requête concurrente a déjà terminé la séance.

En testant le parcours dans la preview web, j'ai corrigé deux anomalies qui
bloquaient les séances : le client déclarait un corps JSON sur des requêtes sans
corps, que Fastify rejetait en erreur 400 au démarrage comme à la validation, et
l'arrêt du suivi GPS échouait sur le web car expo-location 19 ne sait pas y retirer
ses écouteurs.

**Fonctionnalité concernée :** `US-SESSION-002`, marquer un entraînement comme
terminé.

**Vérifications :** 53 tests Jest backend, smoke test PostgreSQL enrichi (jour de
la séance, idempotence, séance active terminée, historique et statistiques), lint,
formatage, expo-doctor, export Expo Web et parcours Playwright sur un viewport
mobile de 390 x 844 pixels.

## 2 octobre 2026 - Fiabilisation des parcours web de séance

### API configurée et actions protégées

J'ai corrigé le client web afin qu'il conserve l'URL configurée de l'API au lieu
d'envoyer les actions de séance au serveur de preview Expo. Les réponses non JSON
sont maintenant traduites en message compréhensible, sans exposer l'erreur de
parsing technique. Le bouton de lancement indique aussi son état de démarrage et
ignore les appuis concurrents, pour empêcher la création involontaire de plusieurs
séances.

**Chantier concerné :** `TECH-BUGFIX-001`, fiabilisation des parcours web de
séance.

**Vérifications :** tests Jest ciblés des sessions et recommandations, lint,
formatage et export Expo Web.

## 22 octobre 2026 - Statistiques de running

### Tableau de bord des progrès

J'ai ajouté l'écran des statistiques, accessible depuis le tableau de bord. Il
présente sous forme de cartes le nombre de séances terminées, la distance totale
et la distance moyenne par séance. L'écran recharge les données à chaque mise au
point afin d'afficher les résultats actualisés après une séance validée, avec des
états de chargement et d'erreur accessibles.

J'ai couvert l'endpoint authentifié `GET /stats/me` pour vérifier la protection
JWT et le format des agrégats retournés pour les seules séances terminées.

**Fonctionnalité concernée :** `US-STATS-001`, consultation des statistiques.

**Vérifications :** 55 tests Jest backend, lint et formatage.

## 22 octobre 2026 - Historique des entraînements

### Séances passées et tri par date

J'ai complété l'écran Statistiques avec l'historique des séances de course. Il
affiche la date, le type, la durée et l'état de chaque séance, identifie
clairement les séances terminées et permet de les trier de la plus récente à la
plus ancienne, ou inversement. L'écran recharge simultanément les statistiques
et l'historique, avec les mêmes états de chargement et d'erreur.

J'ai également couvert l'endpoint authentifié `GET /sessions` pour la
pagination et le format de l'historique retourné.

**Fonctionnalité concernée :** `US-HISTORY-001`, consultation de l'historique
des entraînements.

**Vérifications :** tests Jest ciblés de la route sessions, lint et formatage.

## 22 octobre 2026 - Planning hebdomadaire des séances

### Organiser les séances selon le cycle

J'ai ajouté un planning hebdomadaire qui permet de choisir une séance douce,
progressive ou dynamique, de la placer sur un jour, puis de la déplacer ou de
la retirer. Les séances enregistrées restent personnelles à chaque utilisatrice
et leur phase est recalculée à partir du cycle pour la date planifiée.

**Fonctionnalité concernée :** `US-PLANNING-001`, planifier ses séances.

**Vérifications :** tests Jest backend, lint et génération de migration Drizzle.

## 22 octobre 2026 - Correction de la création de compte

### Actions d'inscription et accès API local

J'ai rendu les actions de l'inscription plus hiérarchisées : à partir de l'étape
profil, le retour est une action secondaire compacte, placée à côté de l'action
principale Continuer ou Créer le compte. J'ai aussi configuré le CORS pour
autoriser explicitement les previews locales durant le développement, tout en
exigeant une origine publique précise en production.

**Chantier concerné :** `TECH-BUGFIX-002`, correction du parcours de création de
compte.

**Vérifications :** test Jest ciblé du prévol CORS local, lint et formatage.

## 23 octobre 2026 - Prévol CORS des actions API locales

J'ai complété les méthodes autorisées par le prévol CORS local pour couvrir les
actions `PUT` et `DELETE` déjà exposées par l'API. Les origines restent limitées
aux previews locales en développement et à l'origine configurée en production.

**Chantier concerné :** `TECH-BUGFIX-002`, correction du parcours de création de
compte.

**Vérifications :** tests Jest ciblés du plugin CORS, prévol HTTP à travers
Nginx et lint.

## 22 octobre 2026 - Navigation mobile principale

### Barre basse, gestes et transitions adaptées

J'ai ajouté une barre de navigation fixe pour les espaces Accueil, Cycle,
Statistiques et Profil. La destination active est accessible par bouton ou
balayage horizontal ; les animations respectent la préférence de réduction des
animations et les libellés restent accessibles au lecteur d'écran.

**Fonctionnalité concernée :** `US-NAVIGATION-001`, navigation principale mobile.

**Vérifications :** lint, export Expo Web et parcours mobile.

## 22 octobre 2026 - Export Web de la navigation

J'ai rétabli l'écran Statistiques et son chargement API, déjà référencés par la
barre de navigation. L'export Expo Web n'était pas bloqué par Metro : il
échouait parce que cet import n'était pas présent dans la branche de navigation.

**Fonctionnalités concernées :** `US-NAVIGATION-001` et `US-STATS-001`.

**Vérifications :** tests UI de l'écran Statistiques et export Expo Web.

## 23 octobre 2026 - Socle de tests frontend et UI

J'ai mis en place Jest et React Native Testing Library pour couvrir les boutons,
la navigation et les erreurs réseau ou serveur de la connexion. Ces tests sont
exécutés dans la CI, et chaque fonctionnalité modifiée doit désormais adapter ses
tests unitaires et UI associés.

**Chantier concerné :** `TECH-QUALITY-003`, tests UI et erreurs applicatives.

**Vérifications :** tests frontend Jest, lint et formatage.

## 23 octobre 2026 - Réinitialisation du mot de passe

J'ai ajouté le parcours complet de récupération de compte : le lien « mot de
passe oublié » depuis la connexion, l'envoi d'un e-mail via Resend, l'ouverture
du deep link Maïa et la définition d'un nouveau mot de passe. Les liens sont
valables une heure et deviennent invalides dès que le mot de passe est modifié.
J'ai également évité d'exposer l'existence d'un compte lors de la demande.

**Fonctionnalité concernée :** `US-AUTH-004`, réinitialisation du mot de passe.

**Vérifications :** tests Jest backend et UI mobile ciblés, lint et formatage.

## 23 octobre 2026 - Suppression du compte et des données

J'ai ajouté depuis le profil une action de suppression irréversible, protégée par
une confirmation explicite. L'API authentifiée supprime le compte : les données
personnelles associées sont effacées par les relations PostgreSQL en cascade,
puis l'utilisatrice est déconnectée après le message de confirmation.

**Fonctionnalité concernée :** `US-ACCOUNT-001`, suppression du compte et des
données personnelles.

**Vérifications :** tests Jest ciblés de la route utilisateur et de l'écran
Profil, lint et formatage.

## 23 octobre 2026 - Confidentialité des données

J'ai ajouté les préférences de confidentialité du profil, des statistiques et du cycle, sauvegardées immédiatement via l'API. La visibilité par défaut des courses est également persistée pour les futures publications.

**Fonctionnalité concernée :** `US-PRIVACY-001`.

**Vérifications :** migration Drizzle générée, tests Jest ciblés backend et UI frontend.

## 23 octobre 2026 - Encouragements personnalisés autour des séances

J'ai ajouté un message avant la séance, adapté à la phase du cycle et au dernier
ressenti, ainsi qu'un encouragement après la séance qui valorise la distance ou
la régularité réalisée. Ces messages restent intégrés aux écrans de séance, sans
notification intrusive.

**Fonctionnalité concernée :** `US-MOTIVATION-001`, encouragements personnalisés.

**Vérifications :** tests Jest ciblés des règles métier, de la route API et des
écrans mobile, y compris les erreurs réseau et serveur.

## 23 octobre 2026 - Adaptation manuelle de la séance recommandée

J'ai permis d'alléger ou d'augmenter l'intensité d'une séance du jour, ou de la
remplacer par une marche. Le choix est enregistré immédiatement et les
recommandations suivantes l'utilisent pour rester adaptées au rythme choisi.

**Fonctionnalité concernée :** `US-WORKOUT-ADAPT-001`.

**Vérifications :** migration Drizzle générée, tests Jest ciblés backend et UI
frontend, lint.

## 23 octobre 2026 - Résumé de séance

J'ai rendu le récapitulatif de fin de séance disponible avec la durée, la distance,
l'allure moyenne et un message encourageant. Après validation, l'utilisatrice arrive
directement sur le ressenti facultatif afin d'ajuster les recommandations futures.

**Fonctionnalité concernée :** `US-SUMMARY-001`, résumé après une séance.

**Vérifications :** dry-run de synchronisation du backlog et test UI ciblé du
parcours de validation vers le ressenti.

## 13 novembre 2026 - Publication d'une course

J'ai permis de partager une séance terminée dans la communauté, avec ses
performances, un ressenti facultatif et une visibilité publique ou privée. Le
fil affiche les interactions et permet d'aimer ou commenter une publication.

**Fonctionnalité concernée :** `US-COMMUNITY-002`.

**Vérifications :** migration Drizzle générée, tests Jest backend et UI mobile,
lint global.

## 13 novembre 2026 - Fil d'actualité Communauté

J'ai finalisé le fil d'actualité avec les publications triées par ordre
chronologique, leurs performances, messages et interactions. Le défilement,
l'actualisation automatique ainsi que les états de chargement et d'erreur restent
disponibles pour une consultation fluide.

**Fonctionnalité concernée :** `US-COMMUNITY-003`.

**Vérifications :** tests UI du fil et lint global.

## 13 novembre 2026 - Espace Communauté

J'ai ajouté l'onglet Communauté à la navigation principale, avec un fil
d'actualité authentifié et actualisé automatiquement. Le fil prévoit les états
de chargement, d'erreur et d'absence d'activité en attendant les publications
partagées qui seront ajoutées au chantier suivant.

**Fonctionnalité concernée :** `US-COMMUNITY-001`.

**Vérifications :** synchronisation du backlog vers `In Progress`, tests Jest
backend et UI mobile du fil, lint global.

## 13 novembre 2026 - Messagerie entre runneuses

J'ai ajouté une messagerie authentifiée : sélection d'une runneuse, création et
consultation des conversations, envoi et conservation des messages. Chaque
message crée également une notification interne pour ses destinataires ; la
conversation ouverte s'actualise toutes les huit secondes afin de rendre les
nouveaux échanges visibles rapidement.

**Fonctionnalité concernée :** `US-MESSAGING-001`.

**Vérifications :** migration Drizzle générée, suites Jest backend et frontend
complètes, lint global et synchronisation du backlog vers `In Progress`.

## 13 novembre 2026 - Groupes de runneuses

J'ai ajouté la création, la découverte et l'adhésion aux groupes de runneuses.
Chaque groupe conserve ses membres et son fil dédié afin de faciliter les
échanges autour d'objectifs communs.

**Fonctionnalité concernée :** `US-GROUP-001`.

**Vérifications :** migration Drizzle, tests backend et UI mobile ciblés, lint.

## 13 novembre 2026 - Suivi de runneuses

J'ai ajouté les abonnements entre runneuses et la priorité de leurs publications dans le fil Communauté.

**Fonctionnalité concernée :** `US-FOLLOW-001`.

## 13 novembre 2026 - Audit de cohérence Community et parcours locaux

J'ai vérifié l'alignement entre les branches Community, les PR distantes, le
manifeste et le Project GitHub, puis exécuté les suites backend et frontend.
Le démarrage local complet reste bloqué avant les migrations par le client
`docker-compose` installé (`ContainerConfig`), ce qui empêche pour l'instant
une validation e2e dans le navigateur.

**Vérifications :** fetch distant, audit des PR et du Project, lint, 105 tests
backend et 36 tests frontend.

## 13 novembre 2026 - Lancement Compose v2 et environnement e2e isolé

J'ai installé le plugin Docker Compose v2 local et validé le démarrage de
l'API, des migrations et d'Expo sur une base `maia_e2e` isolée. Cela préserve
le volume PostgreSQL de développement historique.

**Fonctionnalité concernée :** `TECH-BUGFIX-004`.

**Vérifications :** `docker compose version`, migrations Drizzle, healthcheck,
inscription avec JWT et preview Expo web.

## 13 novembre 2026 - Espace dédié des groupes de runneuses

J'ai finalisé le parcours d'un groupe : après sa création ou son adhésion,
l'utilisatrice ouvre son espace, consulte les membres et le fil, publie un
message et peut quitter le groupe. J'ai aussi rendu le choix public/privé
accessible sur mobile et empêché la découverte ou l'adhésion directe aux
groupes privés sans invitation.

**Fonctionnalité concernée :** `US-GROUP-001`.

**Vérifications :** tests Jest backend et UI mobile, lint, formatage des
fichiers versionnés et scénario e2e sur PostgreSQL isolée (création,
confidentialité, adhésion, membres, publication et départ).

## 13 novembre 2026 - Modération des publications Communauté

J'ai finalisé le parcours de modération des publications : l'utilisatrice
choisit le motif de son signalement, reçoit une confirmation après l'envoi et
voit immédiatement disparaître les contenus des personnes bloquées. L'API
contrôle maintenant l'existence des publications et utilisatrices ciblées pour
renvoyer une erreur 404 explicite au lieu de laisser remonter une erreur de
persistance.

**Fonctionnalité concernée :** `US-MODERATION-001`.

**Vérifications :** tests Jest backend et UI mobile, lint, formatage des
fichiers versionnés et scénario e2e sur PostgreSQL isolée (signalement,
blocage et masquage du fil).

## 13 novembre 2026 - Notifications de messagerie visibles

J'ai rendu visibles les notifications internes de messagerie : chaque
conversation affiche son nombre de nouveaux messages et leur ouverture les
marque comme lus. Les messages reçus restent ainsi signalés sans alourdir le
parcours, tout en conservant l'historique de la conversation.

**Fonctionnalité concernée :** `US-MESSAGING-001`.

**Vérifications :** tests Jest backend et UI mobile, lint, formatage des
fichiers versionnés et scénario e2e sur PostgreSQL isolée (création de la
notification, compteur, lecture et historique).

## 30 novembre 2026 - Fiabilisation des notifications de messagerie

J'ai fait attendre le chargement des messages avant de marquer les
notifications comme lues. Si la lecture échoue, la notification reste
disponible pour la prochaine tentative.

**Fonctionnalité concernée :** `US-MESSAGING-001`.

**Vérifications :** j'ai couvert les réponses API pour une conversation
invalide ou inaccessible, ainsi que le maintien des notifications non lues
après une erreur de chargement dans le test UI. J'ai vérifié sur PostgreSQL
isolé l'envoi, le compteur des non-lus, le refus d'accès hors de la conversation,
le marquage répété comme lu et la conservation de l'historique.

## 13 novembre 2026 - Saisie des symptômes

J'ai ajouté une saisie facultative de douleurs, fatigue ou humeur basse depuis
l'accueil, avec un historique des 30 dernières saisies. Les symptômes du jour
allègent la recommandation proposée afin de mieux respecter le ressenti du moment.

**Fonctionnalité concernée :** `US-SYMPTOMS-001`.

**Vérifications :** migration Drizzle générée, tests Jest ciblés backend et UI
mobile, lint et formatage.

## 30 novembre 2026 - Intégration du suivi des symptômes

J'ai replacé la migration des symptômes après les migrations de la communauté.
J'ai complété les tests de validation de la saisie et de lecture de l'historique.

**Fonctionnalité concernée :** `US-SYMPTOMS-001`.

**Vérifications :** migration depuis le schéma de `develop` sur PostgreSQL
isolé, historique et recalcul de la séance du jour, 124 tests backend et
49 tests frontend.

## 13 novembre 2026 - Objectif hebdomadaire

J'ai ajouté la définition d'un objectif hebdomadaire en nombre de séances ou en
distance, son ajustement depuis les statistiques et l'affichage de la progression
de la semaine. L'utilisatrice peut aussi activer un rappel pour cet objectif,
dans le respect de ses préférences.

**Fonctionnalité concernée :** `US-GOAL-001`.

**Vérifications :** migration Drizzle générée et tests Jest ciblés de l'API et
de l'écran mobile, y compris l'enregistrement du rappel.

## 30 novembre 2026 - Intégration de l'objectif hebdomadaire

J'ai replacé la migration de l'objectif après celle des symptômes et borné la
progression aux séances terminées de la semaine UTC. J'ai relié l'option au
rappel local du vendredi à 18 h, selon les préférences et les permissions
de l'appareil.

**Fonctionnalité concernée :** `US-GOAL-001`.

**Vérifications :** j'ai appliqué la migration sur PostgreSQL isolé et vérifié
la création, l'ajustement et le calcul de progression avec des séances hors
semaine. J'ai contrôlé la suppression en cascade de l'objectif et des
symptômes et testé la programmation du rappel avec l'API Expo simulée.

## 30 novembre 2026 - Préparation de la migration Expo

J'ai installé Node 24 avec nvm et ajouté la version locale au dépôt. J'ai
préparé le ticket `TECH-EXPO-001` pour migrer vers Expo SDK 58 et corrigé la
pagination du backlog pour que les prochaines synchronisations retrouvent
ce ticket.

**Vérifications :** côté local, 131 tests backend et 54 tests frontend ont
passé sous Node 24. Le dry-run du backlog retrouve les 57 identifiants.

## 4 décembre 2026 - Migration vers Expo SDK 58

J'ai repris `TECH-EXPO-001` après les paliers SDK 55 (`609161e`), SDK 56
(`1890be3`) et SDK 57 (`99af9ab`). J'ai aligné les modules Expo sur le SDK 58,
conservé React Navigation 7 et finalisé le passage à React Native 0.88,
React 19.3 et React Native Testing Library 14. J'ai documenté le lancement
d'Expo Go sur le Wi-Fi et l'utilisation de la base de test `maia_e2e`.

**Vérifications :** sous Node 24, Expo Doctor passe ses 20 contrôles, les
54 tests frontend passent et les bundles web, Android et iOS s'exportent.
J'ai vérifié les réponses de Metro et de l'API sur le réseau local et exécuté
le test d'intégration de l'API sur `maia_e2e`. La validation des parcours sur
un iPhone physique reste à faire.

## 4 décembre 2026 - Dépendance directe de Fastify

J'ai déclaré `fastify-plugin` dans les dépendances du backend, car les
plugins CORS et JWT de Maïa l'importent directement. La mise à jour des deux
paquets Fastify ensemble rendait cette dépendance transitive indisponible
au démarrage.

**Vérifications :** installation propre sous Node 24, 131 tests backend
réussis et audit npm des dépendances de production du backend.

## 4 décembre 2026 - Comprendre son cycle

J'ai repris l'écran pédagogique du cycle et remplacé les textes provisoires
par des repères sourcés sur les phases et l'effort. J'ai ajouté la phase
estimée de l'utilisatrice et conservé les favoris sur l'appareil, par compte.

**Fonctionnalité concernée :** `US-CONTENT-001`.

**Vérifications :** tests UI du parcours, de la persistance des favoris et
de l'affichage en cas d'erreur réseau.

## 4 décembre 2026 - Préparation de la migration de l’interface Figma

J’ai isolé la préparation sur une branche locale et constitué une référence de l’interface Expo avant la refonte. J’ai configuré le MCP Figma distant, installé les skills et préparé un outillage Android avec Agent Device, Maestro, une base PostgreSQL de test et un script de comparaison visuelle. J’ai regroupé les procédures et les contrats à préserver dans `docs/ui-migration/`.

J’ai vérifié le lint, l’export Expo Android, les suites Jest et le scénario PostgreSQL sur la base isolée. Le suivi des vérifications sur appareil et de l’accès Figma se trouve dans `docs/ui-migration/progress.md`.

## 2026-12-04 — Réinitialisation du mot de passe

J’ai corrigé l’affichage du message lorsqu’un lien de réinitialisation ne contient pas de jeton : l’utilisatrice voit désormais que le lien est invalide. J’ai ajouté un test UI ciblé et vérifié le circuit API sur une base de test isolée, avec interception locale de l’envoi e-mail. L’ouverture du lien dans un build natif et la livraison e-mail restent à vérifier.

## 18 décembre 2026 - Migration de l'interface Figma vers Expo

J'ai repris la migration `TECH-DESIGN-002` et appliqué les composants, la typographie et les couleurs du design system Maïa aux parcours de compte, d'accueil, de cycle, de séance, de publication, de ressenti et aux écrans secondaires. J'ai ajouté un anneau et un calendrier de cycle à partir des données réelles de l'API et conservé les six onglets, selon les décisions validées par l'utilisateur. J'ai également reçu confirmation des droits de diffusion des photos des maquettes.

**Vérifications :** le lint, les 75 tests frontend et l'export Android passent. Sur Pixel 7 et la base isolée `maia_e2e`, j'ai rejoué l'inscription réelle, la connexion, la récupération du compte, la navigation, la modification du cycle, les symptômes, le démarrage et l'arrêt de séance, la sauvegarde du ressenti et la publication privée. Les captures et les points restant à valider sur iOS et pour le lien natif sont recensés dans `docs/ui-migration/progress.md`.

J'ai versionné la migration (`a2dc0e7`), créé le ticket #143 et ouvert la PR #144 en brouillon après intégration des dernières modifications de `develop`.

La première CI de la PR a détecté neuf versions hors de la matrice compatible SDK 58. J'ai aligné Expo sur 58.1.4, React Native sur 0.88.2 et les modules concernés sur les versions attendues par Expo. Expo Doctor repasse ses 20 contrôles et les 75 tests frontend réussissent après cette mise à jour.

J'ai vérifié les écrans secondaires sur le nouvel Expo Go 58.0.7 et harmonisé le champ d'objectif des statistiques. SonarCloud comptait les lignes du script de préparation de compte Maestro dans la couverture backend. J'ai exclu ce seul script de la mesure de couverture, puisqu'il est exercé par les validations Android, tout en conservant son analyse statique.

### 18 décembre 2026 — Deuxième passe UI, socle et compte (`TECH-DESIGN-002`)

J'ai lancé la deuxième passe sur la branche de migration et synchronisé le Project avec l'Issue #143 en cours. J'ai corrigé les états actifs de la navigation, repris les teintes roses du design system, aligné les champs et ajouté des transitions et des retours contextuels. J'ai simplifié le profil en suivant la composition de la maquette et regroupé les paramètres dans un écran dédié. Les préférences initiales de confidentialité sont proposées avec des choix privés explicites, et chaque groupe de réglages peut être chargé et réessayé indépendamment. Les sauvegardes du profil reviennent à l'accueil depuis la configuration et au profil depuis l'édition.

J'ai validé les parcours sur l'émulateur Android Pixel 7 avec l'API et la base isolées. J'ai utilisé un second Metro sur le port 8082 pour éviter de remplacer la configuration LAN du téléphone. J'ai vérifié la sélection des six onglets, le geste latéral, l'accès au profil d'un compte neuf, l'enregistrement de sa confidentialité, la persistance des informations personnelles et les retours après sauvegarde. Les vérifications unitaires et UI, le lint et l'export Android ont également réussi. Les prochaines adaptations sont suivies dans `docs/ui-migration/progress.md`.

J’ai également corrigé le traitement du HTTP 204 lors de la suppression d’une séance planifiée et vérifié la persistance sur l’API de test ainsi que les erreurs 400/404. L’inscription complète a réussi sur Android avec les transitions et champs revus.

### 18 décembre 2026 — Deuxième passe UI, lots 3 à 8 (`TECH-DESIGN-002`, `US-COMMUNITY-004`)

J'ai recentré l'accueil sur la séance du jour, repris les écrans de course, pause, récapitulatif, partage et ressenti, et conservé les actions de suivi GPS. J'ai refait l'anneau du cycle avec les phases réelles, mutualisé le calendrier avec le planning mois/semaine/jour et mis l'objectif hebdomadaire au premier plan des progrès. L'utilisateur a confirmé que les séances planifiées restent générées selon le type.

J'ai simplifié le fil de la communauté et créé l'Issue #147 pour permettre les messages avec séance facultative, les commentaires lisibles et le retrait des likes. J'ai fait évoluer le contrat API et la base avec la migration `0013_community_text_posts`, conservé l'unicité des séances associées et contrôlé la visibilité et les blocages.

J'ai rejoué sur Android avec `maia_e2e` le parcours de séance, la création, le déplacement et la suppression d'une séance du planning, ainsi que la publication privée, le détail, le commentaire et les likes. Les 99 tests frontend, les 150 tests backend, le scénario PostgreSQL, le lint, le format et l'export Android ont réussi. L'iOS et le lien de réinitialisation dans un build natif restent à valider.

## 18 décembre 2026 — Intégration de la migration et revue des PR

J’ai fusionné les PR #139 (action SonarQube épinglée) et #113 (contenus pédagogiques du cycle). J’ai intégré l’accès à ces contenus dans le nouveau parcours Cycle et adapté les tests au bouton animé de la migration. J’ai remplacé les mots de passe fixes du scénario PostgreSQL par des valeurs générées pour corriger l’alerte Sonar. J’ai également repris dans le dépôt le backlog des quinze nouvelles US et le mode de travail allégé pour les US à venir.

J’ai fermé la PR #114 devenue incompatible avec le schéma et le nouveau profil, en conservant l’US #51 au backlog. Les tests UI ciblés de Cycle et des contenus pédagogiques passent (8 tests).

J’ai fusionné la PR #144 sur `develop` (`74a02fe`) après réussite de la CI complète et du quality gate Sonar. Les six retours de test sur téléphone, le lien natif et la validation iOS restent documentés dans le plan de suivi. La prochaine US prioritaire est `US-SESSION-003` (#155).

J’ai relancé les contrôles des PR Renovate sur la base de la migration, puis fusionné #133 (Testing Library 14.1.1), #136 (Nginx 1.31.11), #138 (PostgreSQL 18.7), #163 (Babel 7.29.21) et #164 (Fastify 5.12.10) après réussite de leurs CI. J’ai fermé #142, déjà intégrée par l’alignement Expo, et #134, #135, #140 et #141, incompatibles avec les versions retenues pour Expo SDK 58. La PR #137 reste ouverte car Sonar signale l’exécution en root des images Docker de développement.

J’ai synchronisé les 74 tickets du Project après un dry-run sans nouvel identifiant à créer, puis vérifié les statuts Done de #50, #143 et #147 et Backlog de #51 et #155.

## 19 décembre 2026 — Photo de profil (`US-PROFILE-003`, #148)

J’ai ajouté la sélection, la prévisualisation, le remplacement et le retrait d’une photo dans le profil. Le client prépare un JPEG carré et l’API le réencode en miniature de 256 × 256 pixels sans métadonnées. J’ai ajouté la migration `0014_profile_photo` pour conserver la photo dans le compte et la supprimer lors de la suppression du compte. Les avatars du fil, des commentaires, des groupes, des abonnements et de la messagerie respectent la visibilité du profil et les blocages, avec les initiales en secours.

J’ai vérifié le parcours de sélection, de prévisualisation, d’enregistrement, de rechargement et de suppression dans Chromium aux dimensions mobiles 390 × 844. Le scénario PostgreSQL sur `maia_e2e` vérifie également le remplacement, la reconnexion, les trois visibilités, les blocages et la suppression du compte. Les 108 tests frontend et 155 tests backend passent, ainsi que l’export Android, Expo Doctor et les scénarios d’intégration PostgreSQL. Les sélecteurs natifs iOS et Android restent à vérifier sur appareil.

## 19 décembre 2026 — Photos des publications (`US-COMMUNITY-005`, #154)

J’ai ajouté la sélection de trois photos au maximum dans le composeur communautaire et le partage d’une course, avec prise de photo native, aperçu, retrait et conservation du brouillon en cas d’erreur. Les JPEG sont redimensionnés puis validés et réencodés sans métadonnées par l’API avant l’enregistrement atomique de la publication. La migration `0015_community_post_photos` conserve les médias avec leur post. Les images du fil et du détail respectent la visibilité et les blocages, peuvent être signalées avec leur publication et sont retirables individuellement par l’autrice.

J’ai vérifié la sélection multiple, le retrait avant publication, le post privé, l’affichage dans le fil et le retrait après publication avec Chromium à 390 × 844. Les 112 tests frontend et 162 tests backend passent, ainsi que les trois scénarios d’intégration PostgreSQL sur `maia_e2e` et l’export Android. La prise de photo est couverte par les tests UI avec simulation de permission, y compris le refus. Il reste à vérifier les sélecteurs et l’appareil photo sur un appareil Android et iOS. La branche réutilise les dépendances de la PR #167, encore en revue.


### 2026-12-19 — US-PLANNING-002 (#157)

J’ai ajouté la personnalisation du titre, de la description, des objectifs, de la durée et de l’intensité dans le planning. Je conserve les contrôles de date et l’adaptation au cycle. Une migration ajoute les deux champs textuels manquants. Je vérifie les routes planning et le formulaire avec les tests ciblés ; la migration et la revue mobile restent à valider sur une base isolée.

## 19 décembre 2026 — US-HISTORY-002 et US-STATS-002 : historique et progrès

J’ai ajouté la suppression d’une séance terminée depuis son détail, avec une confirmation qui explique la suppression du ressenti et de la publication associée, y compris ses photos et interactions. Je conserve l’objectif et le planning ; je recharge les statistiques et la progression hebdomadaire après succès. La suppression SQL est limitée à la propriétaire et aux séances terminées, et utilise les cascades existantes sans changer le schéma. L’historique permet désormais de charger les pages suivantes pour accéder aux anciennes séances.

J’ai enrichi les progrès avec des graphiques par semaine, mois et année, une comparaison des distances avec la période calendaire précédente, la régularité des huit dernières semaines et les records de distance, durée et allure moyenne. Je calcule ces indicateurs sur tout l’historique terminé, indépendamment de la pagination. Les périodes utilisent le calendrier UTC, explicitement indiqué. J’affiche les dates et le ressenti réellement enregistrés dans le détail ; je précise l’absence de tracé, d’étapes et de contexte historique du cycle plutôt que de les reconstituer.

J’ai validé les suites frontend et backend, les tests ciblés de confirmation, d’annulation, de pagination et d’erreurs, ainsi que les quatre scénarios PostgreSQL sur `maia_e2e`. Le nouveau scénario vérifie les droits, la suppression en cascade, les records au-delà de cinquante séances et leur recalcul après suppression, avec les statistiques et l’objectif hebdomadaire. J’ai également vérifié le parcours à 390 × 844 avec Chromium, y compris une erreur de suppression simulée, corrigé la largeur des graphiques sur mobile et réussi l’export Android, le lint et le contrôle de formatage. Une validation sur appareil Android/iOS reste à effectuer.

## 19 décembre 2026 — Séances par étapes et course cible (US-WORKOUT-002 #158, US-GOAL-002 #160)

J’ai ajouté les étapes d’échauffement, d’effort et de récupération aux recommandations, puis conservé leur copie au démarrage de la séance. J’affiche les cibles et l’étape en cours avec transition automatique ou manuelle, en respectant les pauses. L’arrêt conserve les résultats des étapes réalisées et identifie l’étape interrompue ; je les retrouve dans le récapitulatif et l’historique. La migration `0017_broken_lockjaw` conserve des tableaux vides pour les anciennes séances. Les résultats structurés utilisent le temps actif, pauses exclues, pour la durée et l’allure.

J’ai ajouté un objectif de course indépendant de l’objectif hebdomadaire : nom, distance, date, temps souhaité facultatif et jours disponibles. Son plan indicatif affiche les phases de préparation, les prochaines sorties et les séances réalisées ; il reste séparé des séances personnalisées du planning. Je limite l’estimation de temps aux historiques comportant trois sorties récentes comparables et j’en explique les limites. Le retrait de la course conserve l’objectif hebdomadaire et l’historique.

J’ai validé les suites backend et frontend, les cinq scénarios PostgreSQL sur `maia_e2e`, la cohérence du schéma Drizzle et l’export Android. J’ai vérifié dans Chromium à 390 × 844 la création, la modification, le retrait et la persistance de la course après rechargement, puis le guidage des étapes, la pause/reprise et le récapitulatif d’un arrêt anticipé. Les tests UI couvrent aussi les erreurs de lecture, d’enregistrement et de retrait. La branche s’appuie sur la PR #181 pour l’historique enrichi. La vérification native sur appareil Android/iOS reste à effectuer.

## 19 décembre 2026 — Intégration sur develop et mises à jour CI

J’ai fusionné les PR #181 (`6771456`) et #182 (`aabe8a4`) dans leur ordre de dépendance, après contrôle des critères des quatre US, des fichiers modifiés et des résultats de CI et Sonar. J’ai synchronisé le Project et confirmé les quatre Issues #158, #160, #161 et #162 à Done et fermées.

J’ai également intégré concurrently 10 (#180, `458b9cc`), actions/checkout et actions/setup-node v7 (#177, `51eb05b`, et #178, `abae064`), puis Jest 30 pour le backend (#183, `02f45a1`). J’ai épinglé les deux actions v7 à leurs SHA de release et attendu une nouvelle CI complète avec quality gate Sonar avant fusion. Les autres PR restent ouvertes avec leurs échecs de CI ou leurs conflits de migration et de parcours de séance.

## 18 décembre 2026 — Choix de chaque séance (`US-SESSION-003`, #155)

J’ai ajouté le choix indépendant du type et de l’intensité sur l’accueil avant chaque départ. Après une première sortie, je conserve la recommandation du jour terminée et j’enregistre les choix de la prochaine sortie directement sur sa séance via la migration `0018_cute_star_brand`. Les anciennes séances gardent leurs données, et l’historique affiche les nouveaux choix. J’ai conservé la protection PostgreSQL des séances actives et ajouté un verrou de démarrage à l’écran avec un message d’erreur permettant de réessayer.

**Vérifications** — 106 tests frontend, 158 tests backend, lint, format et scénario PostgreSQL sur `maia_e2e`, y compris deux démarrages concurrents. J’ai effectué deux sorties successives depuis la preview web sur un viewport 390 × 844 et vérifié la persistance des choix dans l’historique. L’émulateur Android n’a pas démarré par manque d’espace disque.

## 18 décembre 2026 — Conservation ou abandon d’une séance (`US-SESSION-004`, #156)

J’ai introduit le statut `pending` via la migration `0019_slim_warlock`. L’arrêt conserve les métriques en attente d’une décision. Le récapitulatif permet d’enregistrer la séance ou de confirmer sa suppression. Les séances en attente sont exclues de l’historique, des objectifs et du partage. Les appels répétés d’arrêt, de validation et d’abandon permettent de réessayer après une erreur. J’ai également rendu le ressenti accessible après une publication.

J’ai limité les contrôles locaux aux tests ciblés des routes de séance et des écrans d’arrêt, de récapitulatif, de publication et de ressenti, ainsi qu’au lint des fichiers modifiés. Le scénario PostgreSQL est adapté et reste à exécuter avec la validation globale du prochain lot de version.


### 2026-12-19 — US-ONBOARDING-002, US-FEEDBACK-002, US-SESSION-005 (#150, #153, #159)

J’ai ajouté les préférences de course modifiables depuis les réglages, avec préparation et confirmation du programme avant l’accès aux séances. Les disponibilités et la fréquence alimentent les jours conseillés du planning, la durée ajuste les recommandations et les chronos donnent un repère d’allure personnel.

J’ai placé une saisie facultative avant le démarrage. Je propose explicitement un allègement selon le ressenti et conserve séparément la réponse avant course et celle après course.

J’ai conservé le trajet GPS sur la séance et ajouté une carte native pendant la course, au récapitulatif, dans l’historique et dans les publications qui choisissent de le partager. Les pauses coupent les segments. Je protège le trajet par la propriété de la séance et la visibilité de la publication ; sa suppression retire aussi les lectures communautaires. Je documente la conservation jusqu’à suppression et la configuration Google Maps du binaire Android. La migration `0020_nosy_azazel` versionne ces ajouts.

J’ai vérifié les parcours et les erreurs par tests UI, la séparation des ressentis, la persistance du programme, les pauses GPS, les accès et la suppression avec un scénario PostgreSQL sur `maia_e2e`. Les suites globales passent (170 tests backend, 123 frontend), ainsi que l’export Android. J’ai également joué le parcours sur une fenêtre mobile 390 × 844 avec captures : préparation du programme, allègement accepté, suivi GPS, pause/reprise et récapitulatif. Aucune migration n’a été appliquée sur la base personnelle. La carte native reste à confirmer sur appareil, aucun émulateur n’étant actif.

J’ai intégré ces parcours aux choix par séance, aux étapes guidées et à la validation ou l’abandon du récapitulatif. J’ai ajouté des tests backend pour les préférences, l’allègement et les accès au GPS. La migration et les six scénarios PostgreSQL s’exécutent sur une base de test isolée, ainsi que les 236 tests backend et 141 tests frontend.

## 19 décembre 2026 — Node.js et conteneurs de développement (#137)

J’ai mis à jour les images Node vers 24.24.0 et fait exécuter les conteneurs de développement API et Expo par l’utilisateur non privilégié `node`. Les dépendances et le répertoire de travail appartiennent à cet utilisateur. Je limite les copies Docker aux sources, configurations et assets nécessaires. J’ai documenté les permissions requises pour les bind mounts Linux et les commandes Docker Compose v2.

J’ai construit localement les deux images de développement, vérifié l’utilisation d’UID 1000 et les permissions des volumes, exécuté les migrations sur la base de test isolée et exporté Expo Web depuis le conteneur.

## 19 décembre 2026 — Caractéristiques du cycle et journal d’humeur (US-CYCLE-004, US-CYCLE-005)

J’ai ajouté un suivi personnel facultatif depuis l’écran Cycle. Je retiens la durée habituelle des règles et la régularité déclarée pour affiner les projections existantes et signaler leurs incertitudes. Les recommandations automatiques et le planning utilisent la durée renseignée. Je réutilise la saisie des symptômes existante. Les situations particulières et la contraception nécessitent des règles produit validées avant d’être collectées.

J’ai ajouté cinq humeurs, une saisie datée, la modification et le retrait des entrées ainsi qu’un historique privé. L’accord explicite pour les nouvelles données est versionné et horodaté. Son retrait efface ces caractéristiques et le journal dans une transaction. La migration `0021_curved_makkari` ajoute les champs facultatifs et les entrées d’humeur. Le chantier transversal RGPD reste suivi dans #146.

J’ai vérifié les parcours et les erreurs par tests API et UI, les projections sur les longueurs de cycles prises en charge, les accès privés et les cascades par sept scénarios PostgreSQL. La base `maia_e2e` contenait des migrations divergentes issues d’une précédente passe, j’ai donc migré une base de test neuve `maia_e2e_cycle` et préservé les données locales. L’export web et la validation mobile 390 × 844 passent. Le rendu sur appareil natif reste à confirmer.

## 19 décembre 2026 — Rappels d’entraînement et conseils de cycle (US-NOTIFICATION-001, US-NOTIFICATION-003)

J’ai repris les US #51 et #53 sur le schéma actuel avec la migration `0022_push_devices`. J’ai ajouté l’heure commune aux réglages de rappels (18 h par défaut), la permission native, l’enregistrement des appareils et leur retrait à la déconnexion. Je calcule la notification à partir de la séance planifiée ou de la recommandation du jour, et je propose un conseil aux débuts des phases estimées selon les données du cycle. Je regroupe les contenus au même créneau local et je réserve chaque envoi par date et appareil pour limiter les doublons. Un appui ouvre le planning, l’accueil ou les conseils de la phase courante.

J’ai configuré les transports FCM sur Android et Expo Push sur iOS, avec une surcharge Compose pour le secret serveur. Je conserve l’expiration de la session (7 jours) comme limite des envois et j’informe de la révocation native tentée en cas de déconnexion hors ligne. Les configurations natives Firebase et EAS restent nécessaires pour valider la livraison sur téléphone.

J’ai validé les suites de tests backend et frontend, les huit scénarios PostgreSQL sur `maia_e2e_notifications`, les exports web et Android et les réglages sur une fenêtre mobile 390 × 844. Le scénario de rappels utilise le vrai worker et PostgreSQL avec un transport simulé, y compris les traitements concurrents, la rotation de jeton, la désactivation et la suppression du compte. Aucun volume de données personnel n’a été migré.

J’ai fusionné la PR #190 sur `develop` (`9c4361e`) après validation des contrôles GitHub, dont SonarQube avec 96,7 % de couverture du nouveau code, aucune nouvelle anomalie et aucune duplication.

## 19 décembre 2026 — Messagerie instantanée et notifications sociales (US-MESSAGING-001, US-NOTIFICATION-002)

J’ai remplacé l’attente de huit secondes dans la messagerie par une requête qui se débloque après validation de la transaction d’envoi. Je recharge l’historique à la réception, au retour au premier plan et après reconnexion. Je marque uniquement les messages chargés comme lus et je garde le champ de saisie visible dans les conversations longues. L’instance API actuelle conserve les curseurs en mémoire.

J’ai ajouté une boîte de notifications sociales depuis Communauté avec compteur de non-lues et ouverture de la publication. La migration `0023_social_notifications` lie chaque notification à la publication et à l’interaction. Je respecte les réglages globaux et sociaux, les blocages et les suppressions, et j’utilise les transports push existants pour prévenir les appareils inscrits après validation de la transaction. L’échec éventuel du push laisse la notification accessible dans l’application.

J’ai vérifié les 288 tests backend et les 170 tests frontend, les dix scénarios PostgreSQL sur `maia_e2e_social`, les exports Expo web et Android et les parcours de notifications et de messagerie dans Chromium à 390 × 844. La réception du signal derrière Nginx a pris 28 ms lors du scénario local. La livraison FCM et Expo est couverte avec des transports simulés, et reste à confirmer sur téléphone configuré. Les données locales existantes ont été préservées.
