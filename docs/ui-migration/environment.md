# Environnement de référence

Kali Linux x86_64 avec KVM accessible et Java 21. Codex CLI 0.174.0 est fourni par le daemon local sous `~/.codex/packages/app-server-daemon/releases/`. La session dispose du système de fichiers, du terminal et du réseau. Aucun serveur MCP standalone n’était configuré initialement dans le CLI. La session possède d’autres connecteurs gérés via les plugins Codex. Le MCP Figma distant est configuré sous le nom `figma`. Utiliser le binaire du daemon pour `mcp list` et, si le compte doit changer, relancer son OAuth officiel. Après autorisation, rouvrir cette conversation depuis l’historique si les outils Figma n’apparaissent pas. En CLI, relancer Codex dans ce dossier puis choisir la session avec `codex resume`. Conserver `progress.md` comme point de reprise.

Le protocole de l’App Server a confirmé 56 outils Figma après OAuth, dont `get_metadata`, `get_screenshot`, `get_design_context`, `get_variable_defs` et `download_assets`. `whoami` a répondu. L’inventaire d’outils ne présume pas des droits sur un fichier ni de l’éligibilité des outils d’écriture.

Le dépôt utilise npm, ses trois fichiers de verrouillage et Node 24 (`.nvmrc`). L’hôte démarre avec Node 20 sur le PATH et j’ai utilisé Node 24.22.3/npm 11.19.1. Expo 58.1.1, React Native 0.88.1, React 19.3, React Navigation 7, Fastify 5.12.7, Drizzle 0.45.2 et PostgreSQL 18. Le code est en JavaScript et aucun script de typage TypeScript n’est déclaré. Le lint vérifie la syntaxe et les règles, et l’export Metro vérifie le bundle Android.

Le 18 décembre, la branche a intégré `develop` et les versions recommandées par Expo Doctor pour le SDK 58, dont Expo 58.1.4, React Native 0.88.2 et `react-native-screens` 4.31.0. Expo Go 58.0.7 a été installé sur l'émulateur et Expo Doctor passe 20/20 vérifications.

Skills globales installées pour Codex : `figma-implement-design` (catalogue OpenAI), `figma-design-to-code` (Figma) et `expo-native-ui` (Expo). La skill Maïa est versionnée sous `.agents/skills/`. Les skills globales peuvent être découvertes à la prochaine session. React Navigation reste le routeur du projet.

## Base et API isolées

Utiliser le plugin `docker compose` (version 5.7.1 sur cet hôte) avec le projet local dédié à cette validation. Les données de cette stack et de `maia_e2e` sont réservées aux tests. Créer la base uniquement au premier démarrage du volume, puis appliquer les migrations dessus.

```bash
export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$PATH"
docker compose -p maia-ui-prep up -d --wait postgres
docker compose -p maia-ui-prep exec -T postgres createdb -U maia maia_e2e
export DATABASE_URL=postgresql://maia:maia@localhost:5432/maia_e2e
npm --prefix backend run db:migrate
HOST=127.0.0.1 PORT=3000 NODE_ENV=test JWT_SECRET="$(openssl rand -hex 32)" \
  RESEND_API_KEY='' RESET_EMAIL_FROM='' npm --prefix backend run start
```

Utiliser le bundle de test avec Expo Go 58 et l’émulateur local. Sur Linux, iOS requiert un Mac ou un iPhone compatible pour la validation native.

```bash
export PATH="$HOME/.nvm/versions/node/v24.22.3/bin:$HOME/.maestro/bin:$HOME/Android/Sdk/platform-tools:$PATH"
export ANDROID_HOME="$HOME/Android/Sdk"
adb reverse tcp:8081 tcp:8081
EXPO_PUBLIC_API_URL=http://10.0.2.2:3000 EXPO_NO_TELEMETRY=1 \
  npm --prefix frontend run start -- --localhost
```

SDK Android dans `~/Android/Sdk`, Agent Device 0.21.46 dans l’environnement Node 24 et Maestro 2.13.0 dans `~/.maestro/bin`. Pour inspecter le projet ouvert, utiliser `agent-device open host.exp.exponent --platform android`, `agent-device snapshot -i`, `agent-device press <ref>` et `agent-device screenshot <fichier>`. Les références interactives proviennent du dernier snapshot. ADB sert aux fonctions de l’émulateur et à la capture de secours.

L’AVD local `Maia_API34` utilise le profil Pixel 7 et l’image `system-images;android-34;google_apis;x86_64`. Son disque de travail a été placé dans `/dev/shm/maia-ui-avd-soulata` faute d’espace libre sur le SSD. Après redémarrage de l’hôte, recréer cette copie temporaire ou utiliser l’AVD sous `~/.android/avd` si le disque dispose de plus de 8 Go libres. Lancer l’émulateur sans fenêtre ni snapshot avec `emulator -avd Maia_API34 -no-window -no-audio -no-snapshot -gpu swiftshader -accel on`, en pointant `ANDROID_AVD_HOME` vers la copie temporaire si nécessaire. Installer Expo Go avec l’APK SDK 58 obtenu par `npx expo-go download android 58`, puis ouvrir `exp://127.0.0.1:8081`.

Conserver l'émulateur, Metro, l'API et le compte de test actifs pendant les itérations. Le mode développement permet le rafraîchissement rapide. Pour Maestro en fin de parcours, relancer Metro avec `--no-dev` si LogBox intercepte les appuis et vérifier que le bundle est à jour. Expo Go permet la vérification de navigation Android ; le push distant et les liens `maia://` nécessitent un build natif. Fermer la session Agent Device avant Maestro pour libérer l’instrumentation Android. Sur cet hôte, `MAESTRO_DRIVER_STARTUP_TIMEOUT=90000` laisse au pilote le temps de démarrer. [Variables Maestro](https://docs.maestro.dev/maestro-cli/environment-variables)

## Contrôles de référence

- `npm run lint`
- `npm --prefix frontend test -- --runInBand` et `npm --prefix frontend run test:ui -- --runInBand`
- `npm --prefix backend test -- --runInBand` et `npm --prefix backend run test:integration` avec `DATABASE_URL` vers la base isolée
- `(cd frontend && npx expo export --platform android --output-dir /tmp/maia-ui-baseline/android-export)`
- `maestro test .maestro/auth-entry-and-recovery.yaml`, `maestro test .maestro/auth-invalid-credentials.yaml` et `maestro test -e MAIA_E2E_EMAIL="$MAIA_E2E_EMAIL" -e MAIA_E2E_PASSWORD="$MAIA_E2E_PASSWORD" .maestro/authenticated-tabs.yaml`. Utiliser uniquement un émulateur dédié : le sous-flow réinitialise Expo Go entre scénarios.

Définir dans l’environnement de test `MAIA_E2E_EMAIL` avec le domaine `example.invalid` et `MAIA_E2E_PASSWORD` avec un mot de passe éphémère conforme aux validations d’inscription. Sur l’API locale isolée, `node scripts/ui-migration/prepare-maestro-account.mjs` crée ou réutilise le compte et initialise des préférences privées via les endpoints réels. Les journaux du diagnostic ont été placés dans `/tmp/maia-ui-baseline/`.

Sources des outils. [Figma MCP distant](https://developers.figma.com/docs/figma-mcp-server/remote-server-installation/) · [Expo Skills](https://docs.expo.dev/skills/) · [Agent Device](https://docs.expo.dev/agents/agent-device/) · [Maestro CLI](https://docs.maestro.dev/maestro-cli/how-to-install-maestro-cli) · [Android et Expo](https://docs.expo.dev/workflow/android-studio-emulator/).
