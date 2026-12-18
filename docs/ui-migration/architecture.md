# Architecture utile à la migration

- `frontend/App.js` attend les polices puis monte `AuthNavigator`. La pile React Navigation gère le démarrage, la session, les écrans transverses et le lien `maia://reset-password`. `MainTabsNavigator` fournit la barre personnalisée et les gestes horizontaux. Le routage reste programmatique.
- `frontend/src/screens/` combine actuellement présentation et état React. Aucun store global dédié dans cette arborescence. `authStorage` restaure la session, `onboardingStorage` mémorise l’introduction, `authApi` et `userApi` appellent Fastify, `weeklyGoalReminder` gère les rappels. Hooks partagés `useBrandFonts` et `useReducedMotion`.
- `src/theme/` expose couleurs, espacements, rayons et styles de texte. `BrandButton`, `TextField`, `AuthScreenLayout`, `CycleFields`, `CycleSettingsForm`, `CycleTimeline`, `PasswordRequirements` et `SessionMetric` sont les points de réutilisation initiaux.
- `backend/src/routes/` porte Fastify et les contrats JSON. `backend/drizzle/` versionne PostgreSQL. `docs/spec.md` et `docs/spec_tech.md` détaillent les parcours et contrats à consulter au besoin.
