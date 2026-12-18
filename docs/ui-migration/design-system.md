# Design system

Pour la deuxième passe, consulter le [relevé actualisé](second-pass-figma.md), notamment les valeurs des styles Rose/100 à Rose/10. Les repères ci-dessous documentent les choix et valeurs de la première passe.

L’existant utilise les valeurs de `frontend/src/theme/` et les polices Montserrat et Space Grotesk. Consulter `docs/charte_graphique.md` pour comprendre l’interface actuelle.

Réutiliser les valeurs confirmées ci-dessous. Compléter les valeurs et variantes manquantes au fil des composants utilisés. Relier les tokens communs au thème et à leur référence Figma. Vérifier la disponibilité et la licence des assets avant diffusion.

Le compte Figma connecté expose uniquement un siège View sur Starter. Code Connect demande un plan et un siège éligibles, donc il reste non installé. Réévaluer si la bibliothèque comporte des composants stables et répétés comme boutons et champs et qu’un accès compatible est déjà disponible. [Documentation officielle Code Connect](https://developers.figma.com/docs/code-connect/)

## Relevé du 4 décembre 2026

La lecture MCP du contexte de `2413:7556` confirme que la frame Cycle est filaire : gris dominants `#676767`, `#b9b9b9` et `#f5f5f5`, avec Inter. Confirmer le traitement visuel avec l'utilisateur si cette frame et Guide Line impliquent des choix divergents.

La frame Connexion `447:7679` utilise un fond `#0f0f0f`, un texte `#fcfcfc`, un accent `#fcf4b0`, des bordures `#363636` et des libellés secondaires `#737373`. Elle utilise notamment Space Grotesk Medium 30/36 et Montserrat Medium 14/22,4. Les valeurs existantes `colors.ink`, `colors.white`, `colors.honey` et les graisses des polices chargées sont proches mais pas toutes identiques ; ne pas modifier ces tokens globaux sans vérifier les autres écrans qui les utilisent.

## Périmètre Figma validé par l’utilisateur

Les seules sources de la migration sont la page `UI` (`30:6397`) pour les écrans et parcours, et la page `Guide Line` (`30:6398`) pour les composants et fondations. La page `Guide Line` a été lue via MCP : fondations `2446:1538`, atomes `2446:1549`, molécules `2446:1579`, organismes `2446:1604`. Sa section archive `2446:1619` est explicitement marquée « À ne pas utiliser ».

Références utiles : typographie `318:22510`, couleurs `320:22530`, bouton principal `597:7565` (contexte et capture MCP récupérés : fond `#FCF4B0`, texte `#0F0F0F`, Montserrat Bold 14), champ texte `602:8191`, bouton humeur `2418:7040`, barre d’onglets `2169:6551`, barre supérieure `2088:5325`. Récupérer uniquement les variantes manquantes. Certains sous-groupes de fondations portent une indication contradictoire `❌` ; confirmer les styles via les composants actifs et les écrans UI avant adoption.

Les valeurs confirmées de texte, jaune, gris et bordure sont centralisées dans `frontend/src/theme/colors.js` sous `figmaText`, `figmaYellow`, `figmaMuted` et `figmaBorder`, sans modifier les couleurs historiques utilisées par les écrans non migrés. Le bouton principal partagé est également utilisé pour le démarrage de séance dans Home.

## Migration du 18 décembre 2026

Le bouton principal jaune arrondi et la typographie Space Grotesk Medium / Montserrat sont devenus les styles communs aux écrans. Les champs utilisent par défaut la variante Guide Line et les couleurs historiques du Cycle sont mutualisées dans `cyclePhaseColors`. L'utilisateur a confirmé l'application de la palette Maïa sombre au wireframe Cycle et le maintien des six onglets existants. La photo de l'accueil `344:6278` correspond à l'asset déjà présent `password-reset-background.jpg` (empreinte identique), et l'icône prénom de `447:7472` est intégrée depuis Figma. `expo-linear-gradient` fournit le dégradé photographique de l'accueil.

L'utilisateur a confirmé les droits de diffusion des photos de runneuses utilisées dans les maquettes le 18 décembre 2026.
