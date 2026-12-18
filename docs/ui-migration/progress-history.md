# Historique de la migration (4 décembre 2026)

Archive de la préparation et des premières itérations. Pour le suivi actuel et les règles de reprise, voir [progress.md](progress.md).

# Avancement · préparation Figma → Expo

Reprendre par [l’environnement](environment.md), puis l’[inventaire des écrans](screen-mapping.md). L’interface de référence est sur la branche locale `chore/ui-migration-figma-preparation`, créée depuis `7c1fb9b`. La préparation attend sa validation avant le pilote.

| Élément                                 | État vérifié                                                                                                                                                                                                                                                                              |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Environnement analysé                   | Fait. Linux x86_64, Node 24, Codex CLI 0.174.0 et SDK Android.                                                                                                                                                                                                                            |
| État Git vérifié                        | Fait. `README.md` modifié et `secrets/` non suivi existaient avant la préparation.                                                                                                                                                                                                        |
| Branche de migration créée              | Fait, localement.                                                                                                                                                                                                                                                                         |
| Vérifications initiales effectuées      | Lint, cohérence des dépendances Expo et export Android réussis. 54 tests frontend sur 54 à la relance sous Node 24, après un délai dépassé dans MessagingScreen. 131 tests backend et smoke PostgreSQL réussis sur la base isolée. Contrôle TypeScript non applicable au code JavaScript. |
| Figma MCP installé                      | Configuré et listé côté Codex CLI.                                                                                                                                                                                                                                                        |
| Authentification Figma réussie          | OAuth confirmé. `whoami` a répondu et 56 outils sont listés par l’App Server.                                                                                                                                                                                                             |
| Lecture réelle Figma réussie            | Fait et testé. MCP lit le fichier/page et 19 sections UI ; 71 frames ont été inventoriées, découpées et capturées. Frame Cycle complète exportée en 402 × 2358.                                                                                                                           |
| Skills Figma configurées                | Fait. Les skills Figma design-to-code sont installées ; les références ont été lues via les outils Figma disponibles.                                                                                                                                                                     |
| Skills Expo configurées                 | `expo-native-ui` installée et consultée pour le choix Expo Go.                                                                                                                                                                                                                            |
| Agent Device ou alternative configuré   | Agent Device 0.21.46 et ADB vérifiés sur l’émulateur.                                                                                                                                                                                                                                     |
| Émulateur ou simulateur opérationnel    | Pixel 7, Android API 34, 1080 × 2400 pixels, densité 420 dpi et ADB opérationnels. iOS non applicable sur cet hôte Linux.                                                                                                                                                                 |
| Application démarrée                    | API et Metro démarrés. Navigation introduction → accueil public → connexion vérifiée dans Expo Go 58.0.6.                                                                                                                                                                                 |
| Capture réelle de l’application réussie | Réussie avec Agent Device. `onboarding-clean.png` et `login-clean.png` dans `/tmp/maia-ui-baseline/`.                                                                                                                                                                                     |
| Maestro configuré                       | CLI 2.13.0 testé sur Android. Le pilote démarre avant les flows après fermeture de la session Agent Device et avec un délai de 90 s.                                                                                                                                                      |
| Tests de référence préparés             | Trois flows réussis sur l’API isolée. Entrée et récupération, connexion refusée par le serveur, et navigation authentifiée vers Cycle, Planning, Profil, Stats, Communauté, Messages et Groupes. Le 404 préexistant du Profil neuf est documenté dans `functional-contracts.md`.          |
| Comparaison visuelle préparée           | Fait et testé. 10 paires app/Figma mesurées (9 écrans et barre de navigation), captures Android supplémentaires des routes sans frame dédiée ; superpositions et cartes de différence conservées localement. Cycle : 97,95 % de pixels différents sur le viewport commun 402 × 874.       |
| AGENTS.md configuré                     | Règles ajoutées. Skill Maïa validée par le validateur officiel.                                                                                                                                                                                                                           |
| Documentation locale créée              | Fait.                                                                                                                                                                                                                                                                                     |
| Correspondance Figma / écrans établie   | Fait pour les frames et routes identifiables : onboarding/compte, cycle, séance, publication, ressenti et navigation. Routes actuelles sans maquette dédiée listées et capturées. Les frames d’inspiration/anciennes restent séparées.                                                    |
| Design system identifié                 | Thème existant identifié. Frames, structures et assets visibles en contexte récupérés. Extraction des tokens mutualisés prévue avant le pilote Cycle.                                                                                                                                     |
| Plan de migration établi                | [Plan](migration-plan.md). Pilote de connexion proposé sous réserve de la maquette.                                                                                                                                                                                                       |

## État de la comparaison complète

- L’interface de production n’a pas été modifiée. Les dix comparaisons chiffrées et leur méthode sont dans [visual-report.md](visual-report.md).
- Les captures réelles de tous les principaux onglets et des routes communautaires parcourues sont conservées sous `references/visual-audit/app-captures/`. Les états de frames Figma et variantes sont archivés dans le même dossier ; ces références privées restent ignorées par Git.
- Le formulaire de nouveau mot de passe n’a pas été ouvert : il requiert un lien contenant un token e-mail, indisponible dans l’environnement E2E.
- Comparaison native iOS non réalisée : l’hôte est Linux et n’a ni Xcode ni simulateur iOS. Les règles et composants restent à valider sur iOS lors de l’accès à un appareil/simulateur.
- Aucun parcours produit dédié n’a été identifié dans Figma pour Planning, Stats, Communauté, Messages, Groupes, Abonnements et Symptômes. Ces fonctions doivent être préservées ; leur habillage devra s’appuyer sur les tokens et composants confirmés, sans inventer d’états métier.

## Prochaine étape

La comparaison et le plan de couverture sont prêts. La refonte n’a pas commencé. Après validation, commencer par l’écran pilote retenu dans [migration-plan.md](migration-plan.md), avec comparaison section par section et vérification des interactions existantes.

## Lancement de migration

Préparation validée par l’utilisateur. Le contexte MCP détaillé de Cycle `2413:7556` et de Connexion `447:7679` a été obtenu ; premières valeurs consignées dans `design-system.md` et divergences fonctionnelles de Cycle dans sa fiche. Aucun écran n’a encore été migré ou validé. Le pilote Cycle demande la traduction des sections réellement fonctionnelles et une décision de traitement pour les éléments de wireframe sans comportement existant ; vérifier ensuite le rendu et les parcours Android, puis iOS sur un hôte compatible.

## Correction du périmètre Figma

L’utilisateur a précisé que les références de migration sont exclusivement `UI` (`30:6397`) et `Guide Line` (`30:6398`). La page Guide Line a été découverte et inventoriée ; les autres pages du fichier, notamment `Wireframe` et `Utilisateurs`, ne servent pas de référence. Le composant bouton principal `597:7565` a été lu en détail. Les évaluations précédentes basées sur d’autres pages doivent être revues dans ce périmètre. La frame Cycle `2413:7556` se trouve bien sur UI ; son aspect filaire ne justifie pas d’utiliser la page Wireframe.

## Début d’implémentation

Branche locale `feat/tech-design-002-migration-ui`. La variante `figmaPrimary` de `BrandButton` reprend le bouton primaire Guide Line `597:7565` et est utilisée pour la connexion. Le comportement d’authentification est conservé ; les cinq tests ciblés de `LoginScreen.ui.test.js` réussissent. Ce seul changement ne termine ni la connexion ni le pilote Cycle ; les captures après modification, la comparaison et les parcours restent à effectuer avant toute validation et PR.

## Connexion : implémentation en cours

Sur `feat/tech-design-002-migration-ui`, la présentation de connexion a été adaptée à la frame UI `447:7679`, avec une variante de champ et le bouton Guide Line. Sept tests ciblés passent et le lint ciblé passe. Le flow Maestro a tourné sur un ancien bundle Expo ; aucune capture de la nouvelle UI n’est encore validée. La comparaison réelle après rechargement, les autres écrans et la vérification iOS restent à faire. Aucune PR ouverte.

## Validation après actualisation

Metro a été relancé avec cache vidé. Capture Android du nouveau Login comparée à Figma : 40,16 % de pixels différents contre 52,51 % auparavant (tolérance couleur 4 %, 402 × 874). Le parcours direct récupération/erreur de validation/retour a réussi sur ce bundle. Le flow complet échoue avant Login sur le défilement de l’accueil : à corriger puis rejouer. La récupération a ensuite reçu une première présentation de la frame `456:7861` ; sept tests UI ciblés passent et le lint ciblé passe, sa comparaison visuelle reste à faire. La migration globale reste en cours.

## Parcours compte : reprise

Le flow Maestro complet `auth-entry-and-recovery.yaml` réussit sur Android et le bundle actualisé après ajout d’un geste de défilement explicite sur l’accueil. Le bouton de connexion expose `login-submit` pour les tests. La récupération a été capturée et comparée à sa frame `456:7861` : 54,54 % de pixels différents contre 56,25 % auparavant, en 402 × 874 avec tolérance de 4 %. Le résultat est une aide au repérage, pas une validation finale ; la composition et les icônes restent à ajuster. Une tentative de capture via Maestro avec chemin absolu a échoué à cause des restrictions de chemin de l’outil ; une capture ADB a ensuite réussi. Superposition dans `references/visual-audit/comparisons/password-reset-after/`.

L’inscription a commencé à utiliser le fond Figma et les variantes partagées de champ et de bouton, sans modifier ses trois étapes, validations ou appels. Deux tests UI ont été ajoutés pour la validation du compte et le retour vers connexion : neuf tests ciblés compte passent, ainsi que le lint ciblé. L’inscription doit encore être capturée et comparée, et ses étapes suivantes vérifiées sur appareil. Les photos Figma nécessitent une vérification de licence avant diffusion. Aucun écran n’est déclaré terminé et la migration globale continue.

## Inscription : capture Android

La première étape de l’inscription a été capturée sur l’émulateur et comparée à la frame UI `447:7472` avec le même cadrage que la référence initiale : 28,78 % de pixels différents contre 43,97 % avant migration. Le chiffre aide à localiser les différences, sans certifier la conformité. L’app conserve ses champs de confirmation et les règles de mot de passe supplémentaires. Captures et superposition dans `references/visual-audit/comparisons/register-after/`. Trois tests ciblés d’inscription passent : validation initiale, retour vers connexion et passage par les étapes avec erreur serveur simulée. La vérification visuelle et fonctionnelle sur appareil des étapes suivantes reste à finaliser ; les visuels restent soumis à vérification de licence avant diffusion.

Le passage réel des étapes inscription compte → profil → cycle a ensuite réussi sur Android avec des données de test, sans soumettre de création de compte. Capture de l’étape cycle conservée dans `references/visual-audit/app-captures/register-cycle-after.png`. La vérification de création effective, des différentes tailles d’écran et de la conformité visuelle de chaque étape reste à effectuer.

## Nouveau mot de passe

La route existante `PasswordResetScreen` utilise désormais la présentation de compte et les variantes de champs et de bouton de Guide Line, en conservant le token, les règles de mot de passe et l’appel existant. Ce traitement visuel est déduit des écrans de compte UI : aucune frame spécifique correspondant au lien avec token n’a été identifiée. Les quatre suites UI du parcours de compte passent (12 tests), ainsi que le lint ciblé. Le rendu sur appareil et le parcours avec lien e-mail de test restent à vérifier ; aucun lien de test valable n’est disponible dans l’environnement actuel.

## Reprise des composants partagés

Les couleurs de Guide Line déjà relevées ont été centralisées dans le thème et les composants de compte les réutilisent. Le bouton de démarrage réel dans `HomeScreen` utilise la variante principale Guide Line ; ses appels et états de chargement sont inchangés. Les cinq suites UI ciblées Home et compte passent (16 tests), ainsi que le lint ciblé. Lecture MCP de la barre `2169:6551` : cinq destinations Figma contre six existantes ; conserver les six jusqu’à adaptation complète, sans suppression. Ni Home ni la navigation ne sont encore migrés intégralement ou comparés après ces changements. Vérification finale sur Expo par l’utilisateur prévue ; validation iOS native et licence des photos toujours à confirmer.

## Accueil — adaptation partielle

Lecture du contexte Figma `2325:6396` et adaptation de la carte de séance réelle : fond sombre, bordure, texte clair, accent jaune et titre Space Grotesk. Les actions d’adaptation et de démarrage, les données et les états d’erreur sont conservés. Lint ciblé et 4 tests UI Home réussis. Une capture authentifiée après changement et la comparaison avec Figma restent à faire ; la frame décrit un écran de préparation de séance et la composition Home existante comporte davantage d’actions. Ne pas déclarer l’accueil terminé.

## Réinitialisation avec lien réel côté API

Sur `maia_e2e`, inscription d’un compte de test, demande de réinitialisation, génération et lecture du véritable lien `maia://reset-password`, confirmation, échec de l’ancien mot de passe, succès du nouveau et refus de réutiliser le lien : tous vérifiés avec Fastify et PostgreSQL réels. L’envoi Resend a été intercepté localement : aucun e-mail n’a été envoyé et aucun secret n’a été affiché. Ce test ne vérifie ni la livraison e-mail ni l’ouverture du lien sur appareil. Android indique qu’aucune activité installée ne prend en charge `maia://` : Expo Go ne fournit pas le schéma personnalisé de l’application. Un build de développement ou une application native installée est nécessaire pour valider l’ouverture de bout en bout. L’affichage de l’erreur d’un lien sans jeton a été corrigé ; 13 tests ciblés compte et le lint passent.

La finalisation visuelle du compte reste incomplète : icônes de champs, différences de composition, comparaison de tous les états et vérification de licence des photos restent à traiter. Ne pas considérer les écrans terminés.

## Compte — icônes de champs

Les icônes e-mail `456:7813`, cadenas `456:7823` et mot de passe masqué `456:7828` ont été exportées en PNG depuis Figma et intégrées aux variantes de champs du compte. Capture Android connexion après modification et superposition dans `references/visual-audit/comparisons/login-icons/` : 40,21 % de pixels différents sur 402 × 874 ; score indicatif, contenu et états fonctionnels non identiques. La commande accessible d’affichage/masquage fonctionne dans le nouveau test UI ; 14 tests ciblés compte et lint ciblé réussis. Les états Figma sociaux, CGU et certaines étapes de questionnaire ne sont pas ajoutés sans comportement existant. Les écrans du compte ne sont pas encore validés comme pixel-perfect ; une comparaison des états restants, une validation native du lien et la vérification des licences restent nécessaires.

## Accueil et navigation — reprise Android

La barre a été adaptée à six destinations réelles avec forme et couleurs inspirées de `Guide Line` `2169:6551`, sans changer les routes ni les gestes ; libellés accessibles et sélection couverts par un test. Les exports PNG des icônes Figma reçus avec fond opaque devenaient des carrés sous Android ; ils ont été retirés. Les icônes restent à intégrer avec une méthode native appropriée avant validation visuelle finale. Capture avec barre sans icônes et avant correction de safe area : `references/visual-audit/app-captures/home-nav-before-safe-area.png`.

Sur l’émulateur, connexion à un compte de test de `maia_e2e` réussie : accès Cycle et Planning via Maestro, puis Accueil, Stats et Communauté via Agent Device. L’accès à Profil fonctionne mais le profil neuf affiche l’erreur préexistante `Préférences de confidentialité introuvables` ; le flow Maestro complet s’y arrête. L’en-tête Home recouvrait la barre système dans la capture et utilise désormais `react-native-safe-area-context` ; nouvelle capture à vérifier. Les tests UI ciblés navigation/Home passent (5 tests), lint ciblé et `git diff --check` réussis. L’adresse de l’API dans `frontend/.env` ne correspondait pas à l’émulateur ; une surcharge `.env.local` temporaire et un tunnel ADB ont servi aux tests, et la surcharge a été retirée. Les données réelles de production n’ont pas été utilisées.

Accueil et navigation ne sont pas finalisés : intégrer les icônes sans fond, vérifier la capture après correction de la zone sûre et comparer à la référence, résoudre ou contourner avec des données de test valides le 404 Profil, rejouer les parcours complets et vérifier iOS. La maquette Figma de séance n’est pas une correspondance complète de l’accueil actuel ; conserver ses actions supplémentaires.

La capture Android après correction confirme que l’en-tête ne recouvre plus la barre système : `references/visual-audit/app-captures/home-nav-after-safe-area.png`. Elle montre aussi une requête de rafraîchissement encore en attente après retrait de la surcharge locale ; ne pas utiliser cet état comme preuve de rendu final ni de données chargées.

## Navigation — SVG natifs

`expo-image` a été installé avec `expo install` (version choisie pour SDK 58) pour afficher les assets SVG d’origine au lieu des PNG exportés avec fonds opaques. Les onglets Accueil, Cycle, Communauté et Profil utilisent les SVG Figma selon leur état ; Planning utilise l’icône calendrier Guide Line et Stats reprend les trois barres construites dans le contexte Figma. Capture Android `references/visual-audit/app-captures/nav-svg-all.png` : les six icônes sont visibles sans carrés. L’image montre une erreur de connexion à l’API après retrait de la configuration temporaire : elle valide le rendu des icônes, pas le chargement de l’accueil. Les tests UI ciblés navigation/Home passent (5 tests) et lint ciblé passe. La composition et les différents états restent à comparer, et le rendu SVG iOS reste non vérifié. L’installation npm a signalé 20 vulnérabilités modérées dans l’arbre de dépendances ; elles n’ont pas été corrigées automatiquement.

## Bilan au 18 décembre 2026 avant simplification du suivi

## Deuxième passe — lancée le 18 décembre 2026

Le [nouveau plan](second-pass-plan.md) intègre les retours du test sur téléphone ([things_to_fix.md](things_to_fix.md)) et le [Figma actualisé](second-pass-figma.md). Les captures et métadonnées des pages UI et Guide Line actives ont été récupérées localement. Les décisions utilisateur sont validées : Accueil devient Séance du jour, Objectifs suit Progrès V3 et Communauté permet une publication texte avec séance facultative.

| Lot                             | État                                                                          |
| ------------------------------- | ----------------------------------------------------------------------------- |
| Préparation et références Figma | Validée                                                                       |
| 1 — Socle UI et navigation      | Validé sur Android — navigation, swipe, inscription et champs                 |
| 2 — Compte et Profil            | Validé sur Android — profil neuf, confidentialité et retours après sauvegarde |
| 3 — Accueil et séance           | À faire                                                                       |
| 4 — Cycle                       | À faire                                                                       |
| 5 — Planning                    | Suppression corrigée — calendrier et formulaire à faire                       |
| 6 — Objectifs                   | À faire                                                                       |
| 7 — Communauté                  | À faire                                                                       |
| 8 — Revue mobile                | À faire                                                                       |

Les détails des dépendances métier et des critères de validation par lot figurent dans le nouveau plan. La deuxième passe se poursuit sur la PR brouillon #144. L'Issue #143 est repassée en `In Progress` et les 58 Issues du Project ont été synchronisées.

- Lot 1 : Planning prend la teinte active uniquement lorsqu'il est sélectionné, Objectifs reprend le libellé validé, Cycle reste sélectionné sur la saisie des symptômes. Transition latérale React Navigation et geste de glissement sans capture systématique des contrôles enfants, boutons retour partagés, champs alignés verticalement, animation d'inscription et palette rose Figma.
- Lot 2 : l'identité utilise les données de l'API et les initiales de l'utilisatrice en l'absence de photo de profil. Les paramètres de confidentialité et de notifications sont dans un sous-écran dédié, avec chargements et erreurs indépendants. Une absence de réglages de confidentialité reconnue par son code métier propose les valeurs privées, statistiques/cycle masqués, à enregistrer explicitement. Les réglages existants sont conservés. L'action « Compléter mon profil » depuis Accueil retourne à l'accueil après sauvegarde. Une édition depuis Profil revient au profil. L'API renseigne des valeurs initiales dès la création du compte et ne fournit pas de marqueur fiable de première configuration.
- Suppression Planning : le client accepte les réponses HTTP 204 sans corps et rafraîchit la semaine après confirmation de suppression. Les tests UI de confirmation, actualisation et erreurs passent. Sur l’API isolée, création, suppression, absence après lecture, réponses HTTP 400 et 404 sont vérifiées.
- Validation Android : Metro de test sur le port 8082 et API/base isolées `maia_e2e`. Les six onglets, le glissement horizontal, l’inscription réelle et les actions de `profile-configuration` ont été rejoués sur Pixel 7. Le flow profil a été validé en plusieurs exécutions après adaptation des assertions aux valeurs initiales de l’API et à la position de défilement. Les captures sont dans `references/visual-audit/app-captures/second-pass-2026-12-18/`. Validation iOS et contrôle sur téléphone physique à réaliser en revue mobile.

Point de reprise : lot 3 — Accueil et séance.

## Première passe — bilan conservé

Préparation validée. Migration reprise le 18 décembre 2026 sur `feat/tech-design-002-migration-ui` et intégration de `develop` à `d2ae2c3`. Implémentation `a2dc0e7`, [ticket #143](https://github.com/maia-organization/maia-mobile-app/issues/143) et [PR #144](https://github.com/maia-organization/maia-mobile-app/pull/144) en brouillon pour la revue et les validations natives restantes.

Reprendre au premier parcours en cours du tableau. Réutiliser les références existantes : [nodes et routes](screen-mapping.md), [design system](design-system.md), [plan](migration-plan.md). Les pages Figma de référence sont exclusivement `UI` et `Guide Line` hors archive. L'[environnement](environment.md) et les [validations](visual-validation.md) sont à consulter au besoin.

## Suivi

| Périmètre                                                 | État               | Dernières vérifications et suite                                                                                                                                                                    |
| --------------------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Préparation                                               | Validée            | MCP authentifié, 71 frames inventoriées, captures de référence, Pixel 7 Android, API et base isolées, Maestro.                                                                                      |
| Composants communs                                        | Validé sur Android | Typographie, boutons, champs, couleurs de phase et safe areas mutualisés. Lint, 75 tests frontend et export Android réussis.                                                                        |
| Onboarding / accueil public                               | Validé sur Android | Photo exacte de `344:6278`, dégradé et CTA ; intro persistée, accès inscription et connexion vérifiés par Maestro.                                                                                  |
| Connexion                                                 | Validé sur Android | Composition photographique et icônes contrôlées sur Pixel 7 ; connexion réelle et flow de récupération réussis.                                                                                     |
| Inscription                                               | Validé sur Android | Trois étapes capturées ; création d'un compte réel et arrivée sur l'accueil réussies dans la base isolée.                                                                                           |
| Mot de passe oublié / nouveau mot de passe                | À valider          | Flow de demande et tests UI réussis ; lien natif à vérifier.                                                                                                                                        |
| Accueil authentifié                                       | Validé sur Android | Recommandation réelle, adaptation suite aux symptômes (durée ajustée de 30 à 20 minutes), démarrage et lancement d'une nouvelle séance réussis.                                                     |
| Navigation                                                | Validé sur Android | Six onglets confirmés par l'utilisateur le 18 décembre ; test UI et flow Maestro authentifié réussis.                                                                                               |
| Cycle                                                     | Validé sur Android | Direction sombre Maïa confirmée le 18 décembre. Anneau et calendrier alimentés par les projections API ; mise à jour du cycle et sauvegarde des symptômes réussies sur la base de test.             |
| Séance / récapitulatif                                    | Validé sur Android | Distance mise en avant, durée, allure et états GPS réels, récapitulatif ; démarrage, pause, reprise, arrêt et validation réels réussis.                                                             |
| Publication / ressenti                                    | Validé sur Android | Carte des métriques réelles, visibilité et choix existants, échelles accessibles ; ressenti sauvegardé puis publication privée d'une autre séance réussie via l'API.                                |
| Profil, Planning, Stats, Communauté et routes secondaires | Validé sur Android | Design system commun et safe areas ; onglets, configuration du profil, messages, groupes et abonnements revus et capturés sur Expo Go 58.0.7. Tests UI Planning et configuration du profil ajoutés. |

États utilisés : À faire, En cours, À valider (lot implémenté), Validé sur Android. Indiquer séparément la validation iOS lorsqu'elle est réalisée.

## Points à reprendre

- Compte : les données et tests existants sont utilisables ; l'ouverture du lien `maia://` nécessite un build natif de développement (Expo Go ne gère pas ce schéma). L'utilisateur a confirmé les droits des photos le 18 décembre.
- Navigation : l'utilisateur a confirmé les six destinations existantes. Cycle : structure inspirée du wireframe dans le design system sombre Maïa ; journal d'humeur et articles nécessitent des fonctionnalités supplémentaires. Le calendrier affiche les dates réellement projetées par l'API.
- Test authentifié : API et base `maia_e2e` rétablies, compte de référence avec préférences privées préparé et flow authentifié réussi. Le 404 de confidentialité sur un profil neuf a été constaté lors de cette première passe et traité au lot 2 de la deuxième passe.
- iOS : validation native à planifier avec un appareil ou un hôte compatible. Le dernier `npm install` (`expo-linear-gradient`) signale 22 vulnérabilités modérées dans l'arbre frontend ; diagnostic de dépendances non réalisé.
- Captures Android du 18 décembre dans `references/visual-audit/app-captures/2026-12-18/`. Émulateur Pixel 7, Expo Go 58 et API locale isolée, comptes de test `example.invalid`. Les flows `auth-entry-and-recovery`, `authenticated-tabs`, `auth-registration`, `cycle-and-session` et `session-publication` ont réussi. Un nouveau contrôle visuel des onglets et routes secondaires a réussi avec Expo Go 58.0.7. L'export SDK 58 actualisé est dans `/tmp/maia-ui-export-sdk58`.

Les résultats détaillés, les scores de comparaison et les incidents précédents sont conservés dans [l'historique](progress-history.md) et le [rapport visuel](visual-report.md). Les consulter seulement si utiles à la tâche. Les références privées restent ignorées par Git.
