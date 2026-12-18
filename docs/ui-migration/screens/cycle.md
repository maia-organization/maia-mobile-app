# Cycle · frame Figma `2413:7556`

Fichier Maïa `ofxOnhfqJppm9ZxhQkesWA`, page `UI`, node transmis `30:6397`. La frame mesure 402 × 2358 unités. La métadonnée et le contexte ont été lus le 4 décembre après activation du droit d’édition. Capture de référence complète conservée dans `../references/visual-audit/figma-sections/figma-cycle-reference.png` (402 × 2358).

La référence contient le header « Mon cycle », un journal d’humeur « Comment te sens-tu Camille ? », un anneau de suivi de phase, un conseil du jour, les phases, un calendrier, les légendes du suivi, les actions « Modifier le cycle » et « Ajouter des symptômes », puis plusieurs rubriques d’articles (cycle, alimentation, hydratation). La navigation visible comprend Accueil, Cycle, Démarrer, Runneuses et Profil. La capture actuelle de l’application est `/tmp/maia-ui-baseline/` et le parcours d’humeur/calendrier doit être comparé aux écrans et services disponibles.

Comparaison réelle effectuée sur Android le 4 décembre 2026. Rapport, références, capture app et overlay : `../references/visual-audit/comparisons/cycle/`. La comparaison du premier viewport commun (402 × 874, barres système exclues) donne 97,95 % de pixels différents à une tolérance couleur de 4 %. Écart manifeste : l’app affiche l’état de phase et ses dates sur thème sombre ; la maquette montre une prise d’humeur, un anneau, un conseil et le calendrier sur fond clair. Le résultat sert à localiser l’écart, pas à déclarer une conformité. Pour la migration, comparer aussi les sections scrollées et les états avec données alignées.

## État existant

`frontend/src/screens/CycleScreen.js` appelle `getCycleView`, conserve les dates et durées en état local, affiche la phase réelle et `CycleTimeline`, puis `CycleSettingsForm` permet de modifier le cycle et d’ouvrir Profil. `SymptomsScreen` est une route existante. `MainTabsNavigator` rend aussi les onglets Communauté, Planning et Stats. Ne pas supprimer ces parcours.

## Écarts à analyser avant le pilote

La référence comprend l’humeur quotidienne, le calendrier et des articles. Leur présence fonctionnelle doit être recherchée ciblée dans l’application avant de qualifier ces éléments de nouveaux. La navigation Figma suggère une organisation d’onglets différente. Recenser les destinations et parcours détaillés avant toute modification commune de la navigation. Consigner séparément les fonctionnalités existantes hors frame.

## Vérification de l’implémentation

Reprendre cet écran à l'étape Cycle du plan de migration. Réutiliser la frame de référence et les captures existantes. Consulter l'utilisateur si son aspect filaire impose une décision visuelle ou fonctionnelle. Vérifier les licences des nouveaux assets avant diffusion.

## Reprise de migration

Le contexte complet Figma a été relu via MCP : il s’agit d’un wireframe en niveaux de gris. Dans le code inspecté, l’humeur basse existe comme symptôme via `SymptomsScreen` et `saveTodaySymptoms`, mais cela ne démontre pas l’existence du journal d’humeur à plusieurs états montré par Figma. Aucun service d’articles ou de calendrier dédié n’a été identifié dans la recherche ciblée des écrans et services. Les données de phase et les réglages, eux, sont réels. Ne pas relier de contrôles à des actions fictives ni supposer que le wireframe gris constitue la palette finale.
