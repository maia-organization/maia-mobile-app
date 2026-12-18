# Connexion · migration en cours

Route `Login` dans `AuthNavigator`, implémentée par `frontend/src/screens/LoginScreen.js`. Frame Figma `447:7679`, références locales déjà disponibles.

- États à cadrer : initial, clavier et saisie, mot de passe visible, soumission, erreur de champ, erreur API.
- Préserver la normalisation de l’adresse, la validation locale, l’affichage du mot de passe, le basculement vers inscription et récupération, le stockage du JWT et le retour vers `MainTabs` après succès.
- Contrôles : `LoginScreen.ui.test.js`, `PasswordResetRequestScreen.ui.test.js` et flows Maestro `auth-*`. Capturer la frame correspondante avec les mêmes données et l’état du clavier.

## Migration en cours

Frame UI `447:7679` et bouton Guide Line `597:7565` : fond photographique Figma téléchargé localement, feuille arrondie, typographie et champs adaptés. Authentification, validations, erreurs, affichage du mot de passe, inscription et récupération restent branchés aux actions existantes. Apple/Google et cases des conditions, présentes dans Figma, ne sont pas ajoutées sans fonctionnalité réelle ; icônes de champ et géométrie finale restent à traiter. Vérifier la licence de la photographie avant diffusion.

Le flow complet `auth-entry-and-recovery.yaml` a réussi sur Android avec le nouveau bundle. Les icônes Figma sont intégrées et les 14 tests UI ciblés du compte ont réussi. Les captures actualisées sont dans `../references/visual-audit/comparisons/login-icons/` et `../references/visual-audit/comparisons/password-reset-after/`. Ajuster les écarts visuels encore pertinents, puis valider le parcours compte selon `../visual-validation.md`. Voir `../progress-history.md` pour les résultats détaillés.
