Spécifications techniques MVP

1. Conventions globales
   Authentification JWT
   Toutes les routes marquées 🔒 requièrent un token JWT valide.
   Middleware : authMiddleware
   Vérification du header : Authorization: Bearer <token>
   Vérification de la signature JWT
   Vérification de l'expiration du token
   Durée de validité : 7 jours
   401 si token absent ou invalide
   Gestion côté mobile
   Stockage : Secure Storage (iOS Keychain / Android Keystore)
   Suppression automatique à la déconnexion
   Format de réponse API (toutes les routes)
   Succès
   {
   "success": true,
   "data": {}
   }

Erreur
{
"success": false,
"error": {
"code": "ERROR_CODE",
"message": "Human readable message"
}
}

Codes HTTP utilisés
Code
Signification
400
Validation error
401
Unauthorized
404
Not found
500
Server error

Validation des données
Validation systématique des entrées backend. Rejet 400 si non conforme.
Champ
Règle
email
Format email valide
password
Min. 8 caractères
cycle_length
Entre 21 et 40 jours
weight

> 0
> height
> 0

Navigation mobile
Voir UX/UI

Performance et cache
Cache local des données utilisateur (profil)
Refresh des stats après fin de session
Requêtes API minimisées
Modèle de données complet
Table user
Champ
Type
Notes
id
UUID
PK
email
string
Unique
password_hash
string
bcrypt
name
string

birthdate
date

weight
float

> 0
> height
> float
> 0
> level
> string

goal
string

cycle_start_date
date

cycle_length
int
21–40 jours
refresh_token
string
Optionnel
notification_enabled
boolean

created_at
timestamp

Table session
Champ
Type
Notes
id
UUID
PK
user_id
UUID
FK → user
start_time
timestamp

end_time
timestamp

distance
float
en km
duration
int
en secondes
average_pace
float
min/km
status
enum
active / pending / completed

type
string
run / walk, nullable pour les anciennes séances
intensity
string
low / moderate / progressive / high, nullable pour les anciennes séances

Table cycle
Champ
Type
Notes
user_id
UUID
FK → user
cycle_start_date
date

cycle_length
int

last_updated
timestamp

Table notification_settings
Champ
Type
Notes
user_id
UUID
FK → user
workout_notifications
boolean

cycle_notifications
boolean

social_notifications
boolean

preferred_time
int
Heure (0–23), défaut : 18

Table planned_workouts
Champ
Type
Notes
id
UUID
PK
user_id
UUID
FK → user
planned_date
date
Une séance par jour et par utilisatrice
type
string
Douce, progressive ou dynamique
duration
int
En minutes
intensity
string
Adaptée à la phase du cycle
phase
string
Phase calculée au moment de la planification

Planning hebdomadaire
Endpoints : GET /planning?week_start=YYYY-MM-DD, POST /planning, PUT /planning/:id, DELETE /planning/:id 🔒
Le GET retourne du lundi au dimanche les séances enregistrées, avec la phase recalculée pour la date prévue.
Le POST accepte planned_date et type ; le backend calcule durée, intensité et adaptation selon le profil et le cycle.
POST et PUT acceptent également title (1–128 caractères), description (2000 maximum), objectives (1000 maximum), duration (1–600 minutes) et intensity (low/moderate/high), tous facultatifs. Les champs absents conservent leurs valeurs calculées ou enregistrées. Le PUT déplace ou personnalise une séance sur une date à venir. Une seule séance est autorisée par jour.

Règles métier
Une seule session active par utilisateur
Recalcul automatique du cycle après modification de cycle_start_date ou cycle_length
Une recommandation d'entraînement par jour maximum
Historique paginé - 50 dernières sessions par défaut
EPIC 1 - Gestion du profil utilisateur
1.1 Création de compte
Endpoint : POST /auth/register (public)
Payload
{
"email": "",
"password": "",
"name": "",
"birthdate": "",
"weight": null,
"height": null,
"level": "",
"goal": "",
"cycle_start_date": "",
"cycle_length": 28
}

Traitements backend
Validation des champs (voir règles globales)
Vérification unicité email -> 400 si déjà utilisé
Hash du mot de passe (bcrypt)
Création utilisateur en base
Génération token JWT (7 jours)
Réponse succès
{
"success": true,
"data": {
"token": "jwt_token",
"user": { "id": "uuid" }
}
}

Frontend mobile
Écran d'inscription multi-formulaire (AuthStack → Register)
Validation des champs côté client
Blocage soumission si champs obligatoires incomplets
Stockage du token en Secure Storage
Redirection vers MainTabNavigator après création
1.2 Connexion
Endpoint : POST /auth/login (public)
Payload
{
"email": "",
"password": ""
}

Traitements backend
Validation format email et longueur password
Recherche utilisateur par email → 401 si non trouvé
Comparaison hash bcrypt → 401 si incorrect
Génération JWT (7 jours)
Réponse succès
{
"success": true,
"data": {
"token": "jwt_token",
"user": { "id": "uuid" }
}
}

Frontend mobile
Écran de connexion (AuthStack → Login)
Stockage du token en Secure Storage
Gestion des erreurs d'authentification (message utilisateur)
Redirection vers MainTabNavigator après connexion
1.3 Modification du profil
Endpoint : PUT /users/me 🔒
Payload
{
"weight": null,
"height": null,
"level": "",
"goal": "",
"cycle_start_date": "",
"cycle_length": 28
}

Traitements backend
Authentification JWT obligatoire
Validation des champs modifiés
Mise à jour des champs utilisateur
Si cycle_start_date ou cycle_length modifiés → recalcul automatique du cycle
Frontend mobile
Écran profil éditable (MainTabNavigator → Profile)
Pré-remplissage des champs depuis le cache local
Invalidation du cache profil après sauvegarde
1.4 Consultation du profil
Endpoint : GET /users/me 🔒
Réponse : données complètes utilisateur (format standard)
Frontend mobile
Écran profil en lecture seule
Données chargées depuis le cache local (rafraîchissement si nécessaire)
Affichage structuré des données
1.11 Photo de profil
Endpoint : PUT /users/me/photo 🔒
Payload : `{ "photo": "<JPEG encodé en base64>" }` ou `{ "photo": null }` pour retirer la photo.
Le client prépare un aperçu carré et redimensionne l’image à 256 × 256 pixels. L’API valide et réencode le JPEG sans métadonnées, limite le transfert à 350 000 caractères base64 et stocke la miniature dans `users.profile_photo`. Cette colonne nullable est supprimée avec le compte.
La réponse contient `user.profilePhoto` (URI de données JPEG ou null). GET /users/me inclut également cette valeur. Les lectures communautaires renvoient la photo uniquement à la propriétaire, aux membres autorisés par `profile_visibility` (public ou followers), et en l’absence de blocage réciproque. Sans préférences enregistrées, la photo est privée. Les réponses contenant la photo sont marquées `private, no-store`.

EPIC 2 - Gestion du cycle et personnalisation
2.1 Gestion du cycle menstruel
Endpoint : PUT /cycle 🔒
Payload
{
"cycle_start_date": "",
"cycle_length": 28
}

Validation : cycle_length entre 21 et 40 jours
Logique backend
Calcul du jour dans le cycle : (date_actuelle - cycle_start_date) % cycle_length
Détermination de la phase courante
Si table cycle séparée → mise à jour de last_updated
Frontend mobile
Écran cycle (MainTabNavigator → Cycle)
Sélection date début
Modification durée du cycle
Affichage état actuel du cycle
2.2 Recommandation d'entraînement personnalisé
Endpoint : GET /workouts/today 🔒
Entrées (calculées depuis le profil) : level, goal, phase du cycle
Logique métier
Phase
Intensité
Menstruelle
Faible
Folliculaire
Progression
Ovulation
Élevée
Lutéale
Modérée

Règle : une recommandation par jour maximum
Réponse
{
"success": true,
"data": {
"type": "run",
"duration": 30,
"intensity": "low"
}
}

Frontend mobile
Carte principale sur l'écran d'accueil (WorkoutStack → WorkoutToday)
Bouton de lancement de séance
2.3 Visualisation du cycle
Endpoint : GET /cycle/view 🔒
Réponse
{
"success": true,
"data": {
"cycle_start_date": "",
"cycle_length": 28,
"current_phase": "",
"phase_projections": []
}
}

Frontend mobile
Vue calendrier ou timeline (MainTabNavigator → Cycle)
Indication visuelle de la phase actuelle
Code couleur par phase
2.4 Symptômes
Endpoints : GET /symptoms 🔒 · PUT /symptoms/today 🔒
Payload de sauvegarde
{
"symptoms": ["pain", "fatigue", "low_mood"]
}

Les symptômes disponibles sont `pain`, `fatigue` et `low_mood`. Une saisie est
facultative et, lorsqu'elle existe pour le jour courant, allège la recommandation
d'entraînement. L'historique retourne les 30 dernières saisies.

Frontend mobile
Écran symptômes accessible depuis l'accueil, avec sélection rapide et historique.
### Caractéristiques du cycle et journal d’humeur (US-CYCLE-004, US-CYCLE-005)

- `GET /cycle/context` 🔒 retourne `consent`, `period_length` (1 à 10 jours ou null), `regularity` (`regular`, `irregular`, `unsure` ou null), et `entries` (objets `{ date: "AAAA-MM-JJ", mood: 1..5 }` triés par date décroissante).
- `PUT /cycle/context` 🔒 accepte `period_length` et `regularity` facultatifs. `consent: true` active explicitement le suivi avec une date et une version du texte d’accord en base. Les modifications suivantes omettent `consent` et nécessitent un accord actif. `consent: false` retire l’accord et efface les caractéristiques et le journal dans la même transaction.
- `PUT /cycle/moods/:date` 🔒 avec `{ mood: 1..5 }` crée ou remplace l’humeur de la date, sans date future. Un accord actif est requis (403 sinon). `DELETE /cycle/moods/:date` 🔒 retire l’entrée de cette date, de façon idempotente. Une seule entrée existe par utilisatrice et date.
- Les caractéristiques et humeurs restent privées. Les nouveaux endpoints sont authentifiés, les accès sont filtrés sur l’identifiant du JWT, les données sont supprimées en cascade à la suppression du compte. Les symptômes conservent leur parcours existant. Ce consentement concerne les nouvelles données facultatives du suivi et le consentement global reste suivi dans #146.
- `GET /cycle/view` 🔒 retourne également `projection_uncertainty` (`higher` pour un cycle déclaré irrégulier, sinon `estimated`). La durée habituelle des règles ajuste les plages estimées et la personnalisation des recommandations et du planning. En l’absence de durée, les projections existantes utilisent cinq jours. Une recommandation automatique du jour non terminée est actualisée si la phase change ; les choix manuels et les séances terminées sont conservés.

EPIC 3 - Communauté et modération

3.2 Messagerie instantanée (US-MESSAGING-001)

- `GET /messages/conversations` et `GET /messages/conversations/:id/messages` 🔒 fournissent un `cursor` opaque propre au compte, relevé avant la lecture. Chaque message indique si sa notification est encore non lue (`unread`).
- `GET /messages/changes?cursor=…` 🔒 renvoie le curseur courant immédiatement s’il a changé, sinon après 25 secondes au maximum. Après validation de la transaction de création de conversation ou d’envoi de message, seules les requêtes des participantes sont réveillées. La réponse ne contient ni texte ni identifiant de conversation. Limite de huit attentes simultanées par compte (429).
- La messagerie au premier plan recharge la vue courante à la réception, au retour dans l’application et à chaque expiration. En cas d’échec, elle réessaie après huit secondes. Les curseurs sont locaux à l’instance API unique du déploiement actuel. Un redémarrage ou une minute d’inactivité invalide le curseur et force la relecture. Plusieurs instances nécessiteraient de partager les événements et les curseurs.
- `PUT /messages/conversations/:id/notifications/read` 🔒 accepte `{ message_ids: [...] }` (500 UUID maximum) afin de marquer uniquement les notifications des messages chargés dans cette conversation pour le compte connecté. Sans corps, la route conserve le marquage de toute la conversation.

3.7 Publication et échanges (US-COMMUNITY-004)

- `POST /community/posts` 🔒 accepte `message` (500 caractères au maximum), `visibility` (`public` ou `private`) et `session_id` facultatif ou nul. Le message est obligatoire sans séance. Une séance associée appartient à l'utilisatrice, est terminée et reste unique par publication (409 si déjà publiée).
- `GET /community/feed` 🔒 retourne les publications publiques et les publications privées de l'utilisatrice, en priorité celles des abonnements. `session_id` et les métriques sont nuls pour un message seul. `liked_by_me` indique si l'utilisatrice a aimé le post.
- `GET /community/posts/:id/comments` 🔒 retourne les commentaires accessibles dans l'ordre chronologique avec leur auteur, date et message.
- `POST` et `DELETE /community/posts/:id/likes` 🔒 ajoutent ou retirent de façon idempotente le like de l'utilisatrice. La réponse contient `liked`.
- Les lectures, likes, commentaires et signalements vérifient la visibilité et les blocages dans les deux sens. Une publication inaccessible renvoie 404.
- PostgreSQL : `community_posts.session_id` devient nullable. La clé étrangère et la contrainte d'unicité sur les séances associées sont conservées.

3.8 Photos des publications (US-COMMUNITY-005)

- `POST /community/posts` accepte le champ facultatif `photos`, un tableau de zéro à trois JPEG encodés en base64, limité à 300 000 caractères par image. Le client redimensionne et compresse les images avant transfert. L'API vérifie leur format et leur taille, les réencode sans métadonnées et limite leur plus grand côté à 720 pixels. La publication et ses photos sont enregistrées ensemble après validation de toutes les images.
- `GET /community/feed` inclut `photos` (tableau d'objets `{ id, uri }`, URI de données JPEG) et `is_owner`. Les photos suivent les mêmes règles de visibilité et de blocage que le post. Le fil et la création utilisent `Cache-Control: private, no-store`.
- `DELETE /community/posts/:id/photos/:photoId` 🔒 retire une photo de manière idempotente et est réservé à l'autrice du post. Les signalements existants portent sur la publication et ses médias. Les médias sont supprimés avec la publication, la séance liée ou le compte.
- PostgreSQL : `community_posts.photos` est un tableau JSONB non nul, vide par défaut pour les publications existantes.

EPIC 4 - Entraînement et suivi des performances
4.1 Voir l'entraînement du jour
Voir section 2.2 — même endpoint GET /workouts/today
Frontend mobile
Carte principale sur l'écran d'accueil
Bouton démarrer séance → navigation vers WorkoutStack → RunningSession
4.2 Lancer une séance de running
Endpoints : POST /sessions/start 🔒 · POST /sessions/stop 🔒
Démarrage — POST /sessions/start
Le client mobile transmet `type` (`run` ou `walk`) et `intensity` (`low`, `moderate`, `progressive` ou `high`). Les deux champs sont validés ensemble et enregistrés sur la séance à sa création. Un appel historique sans corps reste accepté, avec deux champs nuls.

Réponse de démarrage
{
"success": true,
"data": { "session_id": "uuid" }
}

Vérification préalable : aucune session avec status = active pour cet utilisateur → 400 si déjà active.
Arrêt — POST /sessions/stop
Payload : liste de coordonnées GPS collectées côté mobile
{
"session_id": "uuid",
"coordinates": [
{ "lat": 48.1, "lng": -1.7, "timestamp": "..." },
...
]
}

Traitements backend
Calcul distance via formule Haversine (ou service externe)
Calcul durée et allure moyenne
Mise à jour status → pending, avec les métriques calculées
Un nouvel appel d'arrêt renvoie les métriques déjà enregistrées si la séance est en attente.
Tracking GPS mobile
Update de position toutes les 2 à 5 secondes (expo-location / Core Location)
Perte GPS → pause du tracking distance, reprise automatique
Timer local en temps réel (durée affichée sans appel API)
Distance mise à jour en live côté mobile
Frontend mobile (WorkoutStack → RunningSession)
Affichage durée et distance en temps réel
Boutons pause et stop
Navigation vers SessionSummary à la fin
4.3 Marquer un entraînement comme terminé
Endpoint : PUT /sessions/{id}/complete 🔒
Traitements
Mise à jour status → completed
Conservation des statistiques calculées à l'arrêt. Un appel répété renvoie la séance déjà enregistrée.
Frontend mobile
Écran SessionSummary avec récapitulatif
Bouton d'enregistrement de la séance
Refresh des stats après validation (invalidation du cache stats)
4.4 Consultation des statistiques
Endpoint : GET /stats/me 🔒
Réponse
{
"success": true,
"data": {
"total_sessions": 0,
"total_distance": 0,
"average_distance": 0
}
}

Frontend mobile (MainTabNavigator → Stats)
Dashboard avec KPI sous forme de cartes
Rafraîchissement après chaque session terminée
Progrès détaillés — `GET /stats/progress?period=week|month|year` 🔒
- Périodes calendaires UTC (semaine du lundi au dimanche), `week` par défaut, 400 si invalide.
- Calcul sur toutes les séances terminées de l’utilisatrice dont le début n’est pas futur, indépendamment de la pagination de l’historique.
- `current` et `previous` : `total_sessions`, `total_distance` (km), `total_duration` (secondes). La comparaison porte sur la période calendaire précédente complète ; la période courante peut être incomplète.
- `distance_change` : différence en km, nulle si une des deux périodes est sans séance.
- `buckets` : totaux par jour en semaine/mois, par mois sur l’année, y compris les intervalles vides ; `start` est une date ISO UTC.
- `regularity` : huit semaines avec leurs totaux, semaine courante incluse.
- `records` : `longest_distance`, `longest_duration`, `fastest_average_pace` sur l’historique complet. Chaque record contient `session_id`, `date`, `value` (km, secondes, minutes/km), ou `null` sans mesure positive disponible. L’allure moyenne compare des sorties de distances différentes et ne constitue pas un record sur une distance normalisée.

4.5 Historique des entraînements
Endpoint : GET /sessions?user_id=me&limit=50&offset=0 🔒
Pagination : 50 sessions par page (défaut)
Réponse : liste des sessions avec date, durée, distance, statut, type et intensité. Les séances en attente de décision sont exclues. Les champs `type` et `intensity` sont également retournés à l’arrêt et à la validation.
Frontend mobile (MainTabNavigator → Stats)
Liste scrollable
Détail par session au tap
Détail — `GET /sessions/:id` 🔒
Retourne `session` avec les métriques existantes, dates et `feedback` (`energy`, `fatigue`, `motivation`, `pain`, notes 1–5 ou null), ou `feedback: null`. 400 pour UUID invalide, 404 si séance absente ou appartenant à une autre utilisatrice. Le cycle historique et les allures par kilomètre ne sont pas stockés et ne sont pas reconstitués. Le trajet GPS, lorsqu’il existe, est accessible via le point d’accès privé dédié. Les étapes et résultats sont présents pour les nouvelles séances structurées ; les anciennes séances conservent des tableaux vides.

Suppression — `DELETE /sessions/:id` 🔒
Réservée aux séances terminées de l’utilisatrice authentifiée. 400 pour UUID invalide ; 404 pour séance absente, active ou appartenant à autrui. Succès 200 : `{ success: true, data: { deleted_session_id } }`.
La suppression atomique utilise les cascades PostgreSQL existantes : ressenti et publication liée (photos, commentaires, mentions J’aime et signalements liés). Statistiques, records et progression hebdomadaire sont recalculés à la lecture. La définition de l’objectif, les symptômes quotidiens, le cycle et le planning sont conservés. Le frontend confirme ces conséquences, conserve la séance en cas d’erreur et recharge historique, totaux, objectif et progrès après succès. L’historique permet de charger les pages suivantes de 50 séances.

4.10 Choisir l’intensité de chaque nouvelle séance

Avant la première séance, l’adaptation manuelle via `PUT /workouts/today` reste prise en compte dans les recommandations futures. Après une séance terminée, les choix de la prochaine séance sont transmis directement à `POST /sessions/start`. La recommandation du jour conserve son statut `completed` et ses valeurs. La contrainte PostgreSQL d’unicité des séances actives protège les démarrages simultanés.

4.11 Choisir de conserver ou d’abandonner une séance

Le récapitulatif propose l’enregistrement via `PUT /sessions/{id}/complete` et l’abandon avec confirmation via `DELETE /sessions/{id}/discard` 🔒. La suppression est limitée aux séances en attente appartenant à l’utilisatrice. Un nouvel appel de suppression renvoie un succès si la séance a déjà disparu, et une séance conservée renvoie une erreur 409. Seules les séances au statut `completed` contribuent aux statistiques, aux objectifs et aux publications. Le partage et le ressenti restent facultatifs.

EPIC 5 - Notifications
5.1 Notifications d'entraînement
Service : Firebase Cloud Messaging (FCM)
Cron job
Fréquence : 1 fois par jour
Heure configurable (défaut : 18h, via notification_settings.preferred_time)
Logique backend
Récupérer les utilisateurs actifs avec notification_enabled = true
Récupérer la séance du jour (GET /workouts/today)
Envoyer la notification push
Si aucune séance disponible → notification générique motivationnelle
Payload notification
{
"title": "Entraînement du jour",
"body": "30 minutes de footing aujourd'hui",
"screen": "WorkoutToday"
}

Deep linking (navigation depuis notification)
WorkoutToday → WorkoutStack → WorkoutToday
SessionDetail → WorkoutStack → SessionSummary
Gestion des préférences (table notification_settings)
Endpoint : PUT /notifications/settings 🔒
{
"workout_notifications": true,
"cycle_notifications": false,
"social_notifications": false,
"preferred_time": 18
}

Frontend mobile
Gestion des permissions notifications au premier lancement
Activation/désactivation dans les paramètres du profil
Redirection vers l'écran concerné au tap sur la notification


### Séances structurées — US-WORKOUT-002 (#158)

La migration `0017_broken_lockjaw` ajoute `sessions.steps` et `sessions.step_results`, tableaux JSONB vides par défaut pour les anciennes séances. Les GET/PUT `/workouts/today` exposent les étapes calculées sur la durée recommandée : échauffement et récupération de 20 % chacun (cinq minutes maximum), le reste en effort. Les durées cibles sont en secondes et les distances cibles éventuelles en kilomètres.

`POST /sessions/start` conserve une copie des étapes de la recommandation du jour, ou un format de trente minutes si aucune recommandation n’existe, et renvoie `{ session_id, steps }`. Le frontend affiche les cibles avant le départ puis l’étape en cours avec le temps ou la distance restante. Les transitions sont automatiques à la cible ou manuelles ; la pause bloque durée et progression. La dernière étape reste visible jusqu’à l’arrêt.

`POST /sessions/stop` accepte le champ facultatif `step_results`, préfixe ordonné des étapes, avec `{ duration, distance, completed }` par étape. Seule la dernière peut être interrompue ; les étapes non commencées n’ont aucun résultat. Les valeurs sont finies, positives ou nulles, les durées entières ; les totaux ne dépassent pas la durée réelle et la distance GPS (tolérances de trois secondes et 50 mètres). Une soumission invalide renvoie 400. La durée totale et l’allure utilisent alors le temps actif déclaré, pauses exclues. Les clients sans résultats gardent le calcul existant. Résultats et étapes sont stockés atomiquement avec la fin de séance et retournés dans le récapitulatif, le détail et l’historique ; les droits existants et la suppression en cascade s’appliquent.

### Objectif de course — US-GOAL-002 (#160)

`GET /goals/race`, `PUT /goals/race` et `DELETE /goals/race` sont authentifiés et limités au compte courant. Un seul objectif de course par compte, indépendant de `weekly_goals`. La suppression est idempotente. Les réponses enveloppées habituelles contiennent `{ goal }`, nul si absent. La table `race_goals` référence le compte avec suppression en cascade.

Le PUT accepte `name` (1–128 caractères après trim), `distance` (1–100 km), `race_date` (date UTC valide aujourd’hui ou ultérieure, horizon de deux ans), `target_time` (secondes entières positives, 24 heures maximum, facultatif ou nul) et `available_days` (liste non vide sans doublons de jours ISO 1=lundi à 7=dimanche). Une modification conserve la date de création du plan. Validation invalide : 400.

Le GET/PUT retourne la course et son `plan` : sorties datées uniquement sur les disponibilités avant la course, étapes Fondations/Progression/Allègement, nombre de créneaux, séances réellement terminées depuis la création et pourcentage de calendrier écoulé. La distance indicative part de la plus longue sortie des 42 derniers jours (ou d’une base prudente sans données), augmente de 5 % par semaine jusqu’à la distance cible et diminue de 40 % sur la dernière semaine. Ce plan indicatif est affiché séparément du planning personnalisé et ne crée ni ne remplace ses séances. Il précise qu’une préparation courte peut ne pas suffire.

`estimate_seconds` reste nul sans trois sorties récentes comparables (42 jours, au moins 80 % de la distance cible, durée et distance positives, aucune date future). Sinon le temps estimé repose sur l’allure moyenne pondérée de ces sorties. `estimate_explanation` explique les données manquantes ou les limites de l’estimation. Le temps souhaité n’est jamais utilisé comme performance observée.

### Préférences de course, ressenti avant course et GPS

- `GET/PUT /users/me/running-preferences` : jours UTC (dimanche = 0), fréquence de 1 au nombre de jours disponibles, durée de 10 à 180 minutes, chronos facultatifs `five_k`/`ten_k` en secondes (300–18000). La réponse contient les préférences et les dates du programme des sept prochains jours. La fréquence et les jours alimentent `suggested_dates` du planning ; la durée influence les recommandations, les chronos fournissent une allure de référence personnelle.
- `POST /sessions/start` accepte facultativement `pre_feedback` (notes énergie/fatigue/douleur/motivation de 1 à 5) et `accept_adaptation` (booléen). Le ressenti et le choix d’allègement sont enregistrés sur la séance, séparément de `session_feedback` après course. L’interface propose dix minutes de moins (minimum dix), en intensité douce, si énergie ≤ 2, fatigue ≥ 4 ou douleur ≥ 4. Le choix reste explicite. L’allègement accepté adapte les cibles des étapes et enregistre l’intensité douce sur la séance.
- Les coordonnées validées de fin de course sont conservées dans `sessions.route` avec les marqueurs de pause. `GET /sessions/:id/route` et `DELETE /sessions/:id/route` sont réservés à la propriétaire. Aucun trajet n’est inclus dans la liste des séances. Le détail est privé et non mis en cache.
- Une publication accepte `include_route`, faux par défaut. Le feed retourne le trajet uniquement si ce choix est actif, selon les mêmes contrôles de visibilité et de blocage que la publication. Le trajet reste lié à la séance ; supprimer le trajet le retire immédiatement des publications. Conservation jusqu’à suppression manuelle ou suppression du compte (cascade), sans copie communautaire.

### Complément 5.1 — rappels mobiles et conseils du cycle

- `PUT /notifications/settings` authentifié conserve les quatre booléens existants (`enabled` et les trois catégories). Le champ facultatif `preferred_time` accepte un entier de 0 à 23. Son omission conserve l’heure existante.
- `PUT /notifications/device` authentifié associe à la session un `token` unique, une `platform` (`android` pour FCM ou `ios` pour Expo Push) et un `time_zone` IANA. Lors d’une rotation, `previous_token` permet de transférer la date du dernier envoi. `DELETE /notifications/device` reçoit le `token` et retire uniquement l’association du compte courant. Les deux routes renvoient 204 en cas de succès.
- La migration 0022 lie chaque jeton au compte avec suppression en cascade. L’API vérifie les préférences et la validité de la session pendant le créneau local. Une réservation atomique par jeton et date locale empêche deux instances de traiter le même rappel. Les erreurs d’envoi libèrent la réservation pour le prochain passage pendant le créneau. Les jetons explicitement refusés comme invalides sont retirés.
- Les rappels utilisent la date civile du téléphone, la durée de cycle et la durée des règles enregistrées. Les écrans conservent leurs calculs historiques en UTC. Les conseils restent discrets sur l’écran verrouillé. Les destinations autorisées sont `WorkoutToday` (accueil), `Planning` et `CycleEducation` (recommandation actuelle en premier).

### Complément 5.1 — notifications sociales

- La migration 0023 rattache chaque notification à une publication et à l’autrice de l’interaction. Un commentaire est référencé par son identifiant, une mention « J’aime » par l’absence de commentaire. Le retrait du « J’aime », la suppression de la publication, du commentaire ou du compte associé retire la notification.
- La création est transactionnelle et exige l’activation globale et celle de la catégorie Communauté. Les interactions sur ses propres publications et les mentions « J’aime » déjà existantes ne déclenchent rien. La désactivation conserve l’historique.
- `GET /notifications/social` 🔒 retourne les `notifications` de la propriétaire des publications par ordre décroissant de date (`id`, `actor_name`, `kind` égal à `like` ou `comment`, `created_at`, `unread`). `PUT /notifications/social/:id/read` 🔒 marque la notification comme lue et renvoie la publication `post` au format du fil. Les deux routes appliquent les blocages dans les deux sens et la visibilité de la publication. Une notification inaccessible ou supprimée donne une erreur 404 à l’ouverture.
- Après validation de la transaction, l’API revérifie les préférences et la session des appareils avant un envoi FCM ou Expo sans nom ni contenu de publication. Les données de navigation se limitent à `screen: CommunityPost` et à `notificationId`. Un échec du transport laisse la notification consultable dans Communauté, sur mobile comme sur le web.
