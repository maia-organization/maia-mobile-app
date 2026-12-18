# Plan de migration

Ce document décrit la première passe. Pour la suite, utiliser le [plan de deuxième passe](second-pass-plan.md) et les [références Figma actualisées](second-pass-figma.md).

L'inventaire, les références visuelles, l'environnement et la préparation sont validés. Reprendre directement les écrans selon [progress.md](progress.md).

1. Mutualiser couleurs, typographies, champs, boutons, cartes, en-têtes et navigation au fil des besoins des parcours, à partir de `Guide Line` (`30:6398`, hors archive).
2. Finaliser l'onboarding et le compte (connexion, inscription, récupération, configuration du profil).
3. Finaliser l'accueil authentifié et la navigation.
4. Migrer Cycle et les actions associées.
5. Migrer la séance de running, le récapitulatif, la publication et le ressenti.
6. Harmoniser Profil, Planning, Stats, Communauté, Messages, Groupes et les autres écrans existants avec les composants communs.
7. Vérifier les parcours complets sur mobile, finaliser les écarts visuels et retirer la présentation devenue inutilisée. Planifier iOS sur un appareil compatible.

Utiliser `UI` (`30:6397`) pour les écrans. Préserver les actions et données existantes. Si une maquette paraît peu conventionnelle, crée une difficulté d'usage ou implique une évolution des parcours, demander l'avis de l'utilisateur avant de modifier cette intention. Continuer les autres parties possibles en attendant.

Faire les tests ciblés pendant l'implémentation, puis regrouper les contrôles selon [visual-validation.md](visual-validation.md) pour chaque parcours. Actualiser le tableau d'avancement au fur et à mesure.

Dry-run GitHub pour la phase produit, sous réserve d’une recherche actualisée des doublons. « En tant qu’utilisatrice de Maïa, je veux retrouver tous mes parcours dans l’interface Figma afin de bénéficier du nouveau design sans perdre mes données ni mes usages. » Identifiant proposé `TECH-DESIGN-002`. Critères proposés : correspondances et divergences documentées, parcours existants rejoués, captures vérifiées et présentation temporaire inutilisée retirée. L’issue historique #55 décrit le système visuel existant.
