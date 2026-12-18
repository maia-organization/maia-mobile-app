# Avancement Figma → Expo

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
