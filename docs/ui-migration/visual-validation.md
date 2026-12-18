# Validation visuelle

## Pendant l'implémentation

- Réutiliser les captures Figma et captures initiales archivées. Recapturer seulement si une référence manque, a changé ou si un nouvel état le nécessite.
- Vérifier les écrans modifiés sur des dimensions mobiles, polices chargées et données représentatives. Comparer à l'œil la composition, les couleurs, la typographie, les espacements et les assets ; vérifier cibles tactiles, clavier, safe areas, chargements et erreurs selon l'écran.
- Adapter et lancer les tests unitaires/UI pertinents, notamment l'action principale et les erreurs réseau/serveur associées. Réutiliser l'application et l'API de test pendant le parcours ; privilégier le rafraîchissement du bundle pour les itérations.

## À la fin d'un parcours

- Regrouper lint, tests des écrans touchés, export Android et Maestro pour les flows concernés. Utiliser l'API et la base isolées décrites dans [environment.md](environment.md). S'assurer que l'appareil utilise le bundle actuel. Fermer la session Agent Device avant Maestro.
- Contrôler la navigation réelle et le rendu sur Android des écrans migrés, avec des captures représentatives. Vérifier les tailles mobiles et les interactions pertinentes. Consigner dans [progress.md](progress.md) le résultat, les écarts significatifs et les points encore à vérifier. Valider iOS dès qu'un appareil compatible est accessible ; identifier explicitement la plateforme validée.
- Si un contrôle échoue, cibler la cause et rejouer le contrôle concerné. Les contrôles plus larges sont utiles à la fin de la refonte ou si un changement partagé le justifie.

## Comparaison d'images (facultative)

Utiliser une superposition ou le calcul d'écart de pixels lorsque l'examen visuel laisse un écart difficile à localiser. Cadrer la même zone dans les deux images et utiliser des états et données comparables.

```bash
agent-device screenshot /tmp/maia-ui-baseline/login.png
scripts/ui-migration/compare.sh reference-cadree.png capture-cadree.png /tmp/maia-ui-baseline/visual
```

Le script produit une superposition, une carte de différences et un rapport de pixels à une tolérance de 4 %. Les différences de contenu dynamique et de rendu natif influencent le résultat. La qualité visuelle est évaluée sur la composition et l'usage, sans seuil numérique imposé.

Pour Expo Go, les paramètres `__expo_disable_onboarding=1`, `__expo_disable_fab=1` et `__expo_disable_auto_launch=1` retirent les contrôles de l'application hôte des captures. Les références privées et captures restent dans `references/` (ignoré par Git) ou hors dépôt. Les comparaisons initiales, dont la frame Cycle complète, sont dans [visual-report.md](visual-report.md).
