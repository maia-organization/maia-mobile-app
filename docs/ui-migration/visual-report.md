# Comparaison visuelle Figma / application

État du 4 décembre 2026. Aucune source applicative ni logique métier n’a été modifiée pendant cet audit.

## Méthode et couverture

- Figma : fichier `Maïa` (`ofxOnhfqJppm9ZxhQkesWA`), page `UI`, lecture MCP réelle. Les 19 sections de parcours ont été exportées. **71 frames** en ont été extraites en captures individuelles ; la frame Cycle `2413:7556` a été exportée séparément en 402 × 2358. Dix variantes isolées Cycle/Home/Calendrier/Jogging sont également conservées.
- Application : Expo Go SDK 58 sur émulateur Android Pixel 7, API 34, 1080 × 2400 ; API Fastify et base PostgreSQL `maia_e2e` isolée. Les parcours ont utilisé un compte et un groupe privés de test. Aucune donnée de production n’a été utilisée.
- Captures de l’application : onboarding, accueil, cycle (haut et formulaire), communauté, planning, statistiques, profil, configuration profil, symptômes, connexion, inscription, demande de réinitialisation, séance active, récapitulatif, publication, ressenti après séance, liste de messages, nouveau chat, groupes, détail du groupe, abonnements et création de groupe.
- Comparaison : neuf paires d’écran en 402 × 874, plus une comparaison de la navigation limitée à 402 × 124. Les captures Android ont été ramenées de 1080 × 2400 à 402 × 894 puis recadrées à 874 px. Le score indique la part de pixels différents avec une tolérance couleur de 4 % ; ce n’est pas un score de qualité ni de conformité perceptuelle. Les barres système, données et rendu natif peuvent augmenter les écarts.

Les images, superpositions, cartes de différence et rapports se trouvent dans `references/visual-audit/`. L’inventaire node par node est dans [figma-inventory.md](figma-inventory.md) ; les correspondances de routes et divergences sont dans [screen-mapping.md](screen-mapping.md).

## Paires comparées

| Écran Figma                                     | Écran réellement capturé dans l’app | Pixels différents | Résultat et observation                                                                                                                                                                                                                                      |
| ----------------------------------------------- | ----------------------------------- | ----------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `344:6278` — Onboarding 1 · Bienvenue           | `WelcomeScreen`                     |           71,88 % | Figma utilise une photo plein écran et un CTA jaune ; l’écran d’accueil actuel a une composition typographique sombre distincte. [Overlay](references/visual-audit/comparisons/welcome/comparison.DjKJER/overlay.png)                                        |
| `447:7679` — Connexion                          | `LoginScreen`                       |           52,51 % | Structure connexion commune, mais tailles, disposition, boutons sociaux et accents divergent. [Overlay](references/visual-audit/comparisons/login/comparison.Clc9XR/overlay.png)                                                                             |
| `447:7472` — Inscription                        | `RegisterScreen`                    |           43,97 % | Formulaire comparable ; l’app ajoute des indicateurs de robustesse et regroupe le parcours. [Overlay](references/visual-audit/comparisons/register/comparison.lZy5lD/overlay.png)                                                                            |
| `456:7861` — Mot de passe oublié                | `PasswordResetRequestScreen`        |           56,25 % | Même tâche, présentation et formulation différentes. L’écran de nouveau mot de passe n’a pas été ouvert sans lien de test valable. [Overlay](references/visual-audit/comparisons/password-reset/comparison.GDfZfS/overlay.png)                               |
| `2325:6396` — Run 2 · Séance du jour            | `HomeScreen` avant démarrage        |           73,99 % | Même intention de recommandation et de démarrage, composition et hiérarchie différentes. [Overlay](references/visual-audit/comparisons/run-plan/comparison.Ma5GCv/overlay.png)                                                                               |
| `2234:18407` — Run 4 · En course                | `SessionScreen` en cours            |           62,05 % | Mesures et état de course présents ; traitement de la carte, commandes et composition diffèrent. [Overlay](references/visual-audit/comparisons/run-active/comparison.gQ6WUx/overlay.png)                                                                     |
| `2222:6988` — Run 8 · Carte à partager          | `PublishRunScreen`                  |           89,56 % | Le parcours de publication existe ; la carte/photo Figma n’a pas d’équivalent complet dans la capture app. [Overlay](references/visual-audit/comparisons/publish-run/comparison.XDXq6x/overlay.png)                                                          |
| `2234:19721` — Run 9 · Ressenti après           | `FeedbackScreen` après séance       |           81,18 % | Même étape de ressenti ; l’app utilise plusieurs échelles et saisies structurées. [Overlay](references/visual-audit/comparisons/run-feedback/comparison.b39UpM/overlay.png)                                                                                  |
| `2413:7556` — Cycle WireFrame, premier viewport | `CycleScreen`, premier viewport     |           97,95 % | Écart majeur : humeur/anneau/conseil côté Figma contre intro et carte de phases côté app. Figma complet : 402 × 2358 ; comparaison limitée au premier viewport de 874 px. [Overlay](references/visual-audit/comparisons/cycle/comparison.Yran14/overlay.png) |
| `2176:6744` — Navigation MVP, barre uniquement  | Barre d’onglets actuelle            |           55,62 % | Le MVP Figma a cinq destinations (Accueil, Cycle, Courir, Progrès, Profil) ; l’app en garde six (Accueil, Cycle, Communauté, Planning, Stats, Profil). [Overlay](references/visual-audit/comparisons/navigation/comparison.4iWA63/overlay.png)               |

## Parcours comparés et écarts de périmètre

### Onboarding et compte

Les sections Figma contiennent les étapes bienvenue, inscription/connexion, pseudo, naissance, niveau, objectif, course cible, fréquence, jours et durée des séances, forme et informations de cycle, symptômes, contraception, génération du programme et tarification. Les frames sont inventoriées dans les planches `figma-screens/2092_*`.

L’application actuelle propose une introduction courte, la création de compte, puis un écran `ProfileSetup` qui regroupe une partie des données. Plusieurs états Figma n’ont donc pas d’écran actuel correspondant. Les inclure dans la refonte demanderait de décider si ces questions sont seulement visuelles ou ajoutent des fonctions : aucune nouvelle collecte de données ne doit être créée par simple rapprochement visuel.

### Séance de running

Les sections capturées couvrent le ressenti avant, la séance du jour, dix états de compte à rebours, les mesures en direct, la carte, la confirmation d’arrêt, le partage et le ressenti après. L’app a été parcourue réellement jusqu’au récapitulatif, à la publication privée, puis au ressenti après séance. Le récapitulatif n’a pas de frame Figma clairement identifiée ; les groupes Figma intitulés « Séance terminée » contiennent surtout des variantes de partage.

### Cycle et navigation

Le wireframe Cycle long et ses variantes ont été lus. Le score du premier viewport confirme un écart de présentation important, pas une absence de données métier : l’app affiche déjà les dates/phase réelles et permet de modifier le cycle. Le wireframe contient en plus humeur quotidienne, anneau, calendrier, conseils, articles et navigation différente. La saisie symptômes reste accessible dans l’app, mais son écran n’a pas de frame dédiée identifiée.

### Écrans app sans référence Figma précise

Les onglets Planning, Stats, Communauté et Profil, ainsi que Messages, Groupes, Détail groupe, Abonnements et Symptômes ont été capturés sur l’application réelle. Aucun écran produit précis ne leur correspond dans les sections sélectionnées. Il faudra conserver ces parcours et réutiliser seulement les patterns visuels confirmés, ou signaler les éléments à maquetter.

Les états Tarification « Piste », les images/cartes sources, `OLD`, `V4`, `V7`, l’écran de jogging isolé et les prototypes Home/Cycle provenant d’autres concepts sont inventoriés comme explorations ou inspirations, pas comme exigences finales. La planche `Utilisateurs` est une planche de composants/profil, non un flow mobile complet.

## Limites restantes

- Comparaisons et captures faites sur Android uniquement. Cet environnement Linux ne fournit pas Xcode ni simulateur iOS ; aucune capture native iOS n’est déclarée.
- Le lien permettant d’ouvrir `PasswordResetScreen` dépend d’un token reçu par e-mail. L’environnement E2E n’a pas de livraison e-mail configurée ; cette étape reste non capturée.
- Les frames d’inspiration et les variantes explicitement anciennes ne sont pas notées contre l’app comme si elles étaient des références de production.
- Aucun code UI n’a été migré pendant cet audit.
