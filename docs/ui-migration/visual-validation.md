# Validation UI simplifiée

## Par lot

- Exécuter les tests existants pertinents lorsqu’un comportement change, adapter les assertions nécessaires. Les simples retouches visuelles peuvent attendre la suite groupée. Ajouter des tests ciblés pour les régressions de comportement et les changements de contrat.
- Regarder rapidement le rendu sur une dimension mobile via Expo Go déjà lancé ou preview mobile. Une capture représentative suffit si utile. Utiliser les références locales et corriger les défauts visibles significatifs.
- Si le test natif demande de redémarrer ou reconstruire l'environnement, différer le contrôle à la revue groupée sauf nécessité fonctionnelle. Noter le contrôle restant dans `progress.md` et avancer.

## Revue finale unique

Laisser les hooks Git et la CI de la PR couvrir lint, format et suites standard. Exécuter une seule fois les contrôles complémentaires utiles (export Android, tests backend des contrats modifiés, parcours principaux sur mobile). Maestro facultatif si les actions ont été vérifiées manuellement ou par tests UI. Contrôler iOS et le lien natif si le matériel le permet.

Pour tout contrôle API/e2e, réutiliser la base isolée `maia_e2e` et l'[environnement existant](environment.md). Captures privées dans `references/` (ignoré par Git). Comparaisons pixel, rapports visuels détaillés et captures avant/après uniquement sur demande ou si un défaut bloque la migration.
