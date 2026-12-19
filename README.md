# Maia

Personalized training app based on menstrual cycle.

## Project Structure

This project consists of two main parts:

1. **Frontend**: React Native mobile app with Expo
2. **Backend**: Node.js API with Fastify

## Technologies

- **Frontend**: React Native with Expo
- **Backend**: Node.js with Fastify
- **Database**: PostgreSQL with Drizzle ORM
- **Authentication**: JWT and bcrypt
- **Notifications**: Firebase Cloud Messaging
- **Deployment**: Railway

## Setup

Use Node.js 24, as in CI and Docker. If you use nvm, run `nvm install`
and `nvm use` from the repository root.

1. Install dependencies:

   ```bash
   npm run setup
   ```

2. Copy environment files:

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Start PostgreSQL locally:

   ```bash
   npm run db:up
   ```

4. Generate and apply database migrations:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

5. Start development servers:
   ```bash
   npm run dev
   ```

## Run with Docker

Start PostgreSQL, the Fastify API, and the Expo Web app:

```bash
docker compose up --build
```

Open the mobile layout in a browser at `http://localhost:8082`. The API health endpoint is
available through the preview gateway at `http://localhost:8082/health`, and PostgreSQL is exposed
on port `5432`. Compose applies the versioned Drizzle migrations before starting the API. The
one-shot `migrate` service showing `Exit 0` after startup is expected. The API and Expo
development containers run as the image’s `node` user (UID 1000). On Linux, ensure the
bind-mounted project directories are writable by that user.

Useful Docker commands:

```bash
docker compose ps
docker compose logs -f frontend backend
docker compose down
```

### Expo Go on a physical iPhone

Use Expo Go for SDK 58 and connect the iPhone and the computer to the same
Wi-Fi network. Start PostgreSQL in Docker Compose v2 and use the isolated test
database from the host:

```bash
nvm use
docker compose up -d --wait postgres
# Create the test database once.
docker compose exec -T postgres createdb -U maia maia_e2e
export DATABASE_URL=postgresql://maia:maia@localhost:5432/maia_e2e
npm --prefix backend run db:migrate
npm --prefix backend run start
```

Find the computer's Wi-Fi IPv4 address with `ip -br -4 addr`. Before starting
Metro, set `EXPO_PUBLIC_API_URL` directly in the local `frontend/.env` file.
Use the computer's current address in place of the example below. Update this
line whenever the Wi-Fi address changes, then restart Metro so Expo Go receives
the updated bundle.

```dotenv
EXPO_PUBLIC_API_URL=http://172.20.10.6:3000
```

In a second terminal, sign in to the Expo CLI if needed and start Expo from
the repository root. Use the same Expo account in the Expo Go profile on the
iPhone.

```bash
nvm use
npm --prefix frontend exec -- expo whoami
# Run if whoami reports Not logged in.
npm --prefix frontend exec -- expo login
npm --prefix frontend run start -- --go --lan
```

Scan the QR code printed by Metro with the iPhone camera. If Maïa reports
that it cannot reach the API, open `http://<computer-lan-ip>:3000/health` in
Safari on the iPhone. The expected response contains `"status":"ok"`. If
Safari shows that response, check the address in `frontend/.env`, restart
Metro, and open the project again with its current QR code.

For emulators, press `a` for Android or `i` for the iOS Simulator (macOS only).
If the Android emulator cannot reach the host API, restart Expo with
`EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`.

## Folder Structure

- `/frontend` - React Native mobile application
- `/backend` - Node.js API server
- `/docs` - Project documentation

## Useful Checks

```bash
npm --prefix frontend exec expo-doctor
npm --prefix backend run db:generate
npm --prefix backend audit --omit=dev
npm --prefix frontend audit --omit=dev
```

## Tests frontend

Les tests frontend couvrent la logique unitaire et les interactions UI critiques (boutons,
navigation et retours d'erreur de l'API). Toute fonctionnalité modifiée doit adapter les deux
niveaux de tests concernés.

```bash
npm --prefix frontend test
npm --prefix frontend run test:ui
```

### Carte des courses

La carte native utilise `react-native-maps` (Apple Maps sur iOS, Google Maps sur Android). Expo Go permet de la tester directement. Pour un binaire Android, fournir `GOOGLE_MAPS_ANDROID_API_KEY` à la construction ; `frontend/app.config.js` la transmet au plugin natif. Restreindre la clé au package/signature de l’application et activer Maps SDK for Android dans le projet Google Cloud. Aucun secret n’est versionné. La preview web fournit une alternative textuelle et un lien cartographique ; le tracé complet est affiché sur mobile natif.

### Rappels d’entraînement et conseils de cycle

Appliquer la migration `0022_push_devices` sur la base de déploiement avec les autres migrations Drizzle. Le serveur vérifie les rappels chaque minute si un transport est activé. Garder au moins une instance de l’API en service. Les builds natifs utilisent le package `com.maia.app`. Les envois réels nécessitent un téléphone avec un build natif configuré. Expo Go et la preview web ne suffisent pas.

- **Android** — Activer FCM et définir `GOOGLE_SERVICES_JSON` au moment de la construction Expo. La variable pointe vers le fichier client `google-services.json`. Côté API, définir `FIREBASE_SERVICE_ACCOUNT_PATH` avec le chemin du fichier du compte de service Firebase du même projet, lisible par le processus Node. Garder ce fichier hors du dépôt et du build mobile.
- **iOS** — Définir `EAS_PROJECT_ID` à la construction et configurer les identifiants APNs du projet dans EAS. L’application obtient un jeton Expo Push à partir du jeton APNs. Côté API, activer `EXPO_PUSH_ENABLED=true` et définir `EXPO_ACCESS_TOKEN` si la sécurité des envois Expo est activée.
- **Docker Compose** — Pour monter le compte de service en lecture seule, définir `FIREBASE_SERVICE_ACCOUNT_PATH` sur l’hôte et ajouter `-f compose.reminders.yml` après `-f compose.preprod.yml` ou `-f docker-compose.yml`. Cette surcharge transmet aussi les deux variables serveur Expo. Les fichiers de base restent utilisables sans identifiants push.

Dans le profil, choisir les catégories et l’heure locale entière (18 h par défaut). Le serveur privilégie la séance planifiée, puis la recommandation personnalisée, puis un message de motivation. Les conseils sont limités au premier jour estimé de chaque phase. Les deux contenus sont regroupés en un seul rappel. Un appui ouvre en priorité les conseils de la phase courante, sinon le planning ou l’accueil. Le rappel hebdomadaire reste local et indépendant.

L’appareil est synchronisé à la connexion, au retour au premier plan et après modification des préférences. Les rappels cessent à l’expiration du JWT (7 jours) et reprennent après reconnexion avec les autorisations requises. Une déconnexion hors ligne tente de révoquer le jeton natif et avertit si des rappels peuvent subsister jusqu’à expiration. L’acceptation d’un envoi par FCM ou Expo ne garantit pas sa livraison.

Les notifications sociales utilisent les mêmes transports après une mention « J’aime » ou un commentaire, selon le réglage Communauté. Appliquer aussi la migration `0023_social_notifications`. Le centre de notifications accessible depuis Communauté fonctionne sur web et mobile, même si les transports push ne sont pas configurés. La messagerie instantanée utilise le serveur API unique actuel pour réveiller les requêtes des participantes.
