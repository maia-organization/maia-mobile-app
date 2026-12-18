# Suivi de la migration UI

**Migration UI fusionnée sur `develop` le 18 décembre 2026 (PR #144, commit `74a02fe`).** CI validée, y compris Sonar, et scénario PostgreSQL isolé réussi. Les six corrections relevées sur téléphone, la validation iOS et le lien natif restent à traiter. Les contenus pédagogiques du cycle (PR #113) sont intégrés au nouvel écran Cycle.

| Lot                        | État                                 |
| -------------------------- | ------------------------------------ |
| 1 — Socle UI et navigation | Validé Android                       |
| 2 — Compte et Profil       | Validé Android                       |
| 3 — Accueil et séance      | Validé Android                       |
| 4 — Cycle                  | Validé Android                       |
| 5 — Planning               | Validé Android                       |
| 6 — Objectifs              | Validé Android                       |
| 7 — Communauté             | Validé Android et PostgreSQL         |
| 8 — Revue finale           | Android et contrôles globaux validés |

## Suite du plan

- Traiter les retours de migration déjà listés dans [things_to_fix.md](things_to_fix.md).
- Prochaine US produit : `US-SESSION-003` (#155, P1), choix du type et de l’intensité pour chaque nouvelle séance, puis `US-SESSION-004` (#156, P1), conserver ou abandonner une séance.
- S’appuyer sur les critères de l’Issue, les références du plan et les composants migrés. Consulter Figma uniquement pour une référence indispensable manquante.

## Bilan de la migration

- Test utilisateur Expo Go du 18 décembre : corrections et comparaison fonctionnelle Figma/implémentation/backlog dans [things_to_fix.md](things_to_fix.md). Les 15 nouvelles US #148 à #162 sont enregistrées dans le Project au statut Backlog.
- Lire seulement le [plan allégé](second-pass-plan.md), puis les références et le code du lot courant. La skill locale `maia-figma-expo` et les consignes de migration d’`AGENTS.md` définissent le workflow simplifié.
- Bilan des lots 1 et 2 : 90 tests frontend, lint, format, export Android, navigation, inscription et profil réel validés. Profil et confidentialité séparés, Planning corrigé pour HTTP 204.
- Lot 3 : accueil centré sur la séance du jour, commande de pause circulaire, récapitulatif, partage et ressenti revus. 15 tests UI ciblés et lint passent. Sur Android (base `maia_e2e`), démarrage, pause, arrêt, validation, ouverture du partage, enregistrement du ressenti et retour à l'accueil vérifiés. Les étapes détaillées, distances cibles, calories et carte de la séance nécessitent des données dédiées et restent différées.
- Lot 4 : anneau V3, couleurs des phases, calendrier commun et réglages accessibles par l'icône. Aperçu Android et 4 tests UI réussis. Humeur et articles différés.
- Lot 5 : calendrier mois/semaine/jour et création par type. Création, déplacement au lendemain et suppression vérifiés sur Android. Le titre, la durée et les autres données de séance restent générés selon le type, conformément à la décision produit.
- Lot 6 : objectif hebdomadaire en tête, statistiques compactes et historique avec détail des métriques. Aperçu Android et tests UI réussis. Objectifs de course datés, plan et statistiques avancées différés.
- Lot 7 : publication texte avec séance facultative, détail et commentaires, like animé et retrait. Migration `0013_community_text_posts` appliquée à `maia_e2e`. Publication privée, commentaires et interactions vérifiés sur Android, accès privés et blocages couverts par le scénario PostgreSQL. Issue #147 créée et synchronisée.
- Revue groupée : 99 tests frontend, 150 tests backend, scénario PostgreSQL, lint, format et export Android réussis. La CI de la migration a réussi. Restent la vérification native iOS et le lien de réinitialisation dans un build natif.
- Décisions actées : six onglets, accueil Séance du jour, Objectifs Progrès V3, post texte avec séance facultative. Photos Figma autorisées. Utiliser les données réelles disponibles.
- Références locales : `references/visual-audit/second-pass-2026-12-18/ui/frames/`. [Index des nodes et palette](second-pass-figma.md) au besoin. [Environnement](environment.md) uniquement pour un problème de lancement.
- À la revue finale : vérification mobile groupée, lien de réinitialisation natif et iOS si appareil disponible. [Historique détaillé](progress-history.md) en archive.

Mettre à jour uniquement l'état du lot courant, la vérification utile et les blocages réels. Enchaîner les lots sans relire cet historique.
