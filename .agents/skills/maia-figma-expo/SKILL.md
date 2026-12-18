---
name: maia-figma-expo
description: Migrer la présentation et les parcours mobiles Maïa de Figma vers Expo React Native, par parcours et avec des validations ciblées.
---

Travailler par parcours selon `docs/ui-migration/progress.md`. La préparation est validée. Utiliser ce workflow local ; consulter les autres skills seulement pour un besoin technique précis ou lorsque l'outil l'exige.

1. Repérer l'écran et son node ID dans `screen-mapping.md`. Réutiliser les captures, assets et valeurs déjà relevés (`design-system.md`, `references/visual-audit/`). Consulter uniquement les fichiers utiles.
2. Pour une référence manquante ou modifiée, utiliser le MCP Figma officiel en lecture : `UI` (`30:6397`) et `Guide Line` (`30:6398`, hors archive). Suivre `figma-design-to-code` lors des appels de contexte, demander la capture intégrée et les seuls nodes utiles. Utiliser les métadonnées si la structure manque et une capture séparée si nécessaire. Conserver les références autorisées localement.
3. Adapter les écrans en réutilisant le thème et les composants partagés. Préserver les fonctionnalités, les données réelles et les parcours existants selon `AGENTS.md`. Si une proposition Figma paraît peu conventionnelle ou nuit à l'ergonomie, demander l'avis de l'utilisateur avant de s'en écarter. Présenter brièvement le problème et une alternative concrète ; continuer les parties indépendantes.
4. Effectuer les tests ciblés et une vérification visuelle sur mobile. Réutiliser l'environnement de test et les captures initiales. Regrouper lint, export du bundle, captures et Maestro selon `visual-validation.md` à la fin du parcours. Corriger les écarts significatifs.
5. Actualiser uniquement les lignes concernées de `progress.md` et noter les décisions et écarts utiles. Consulter les fiches et l'historique seulement en cas de besoin.
