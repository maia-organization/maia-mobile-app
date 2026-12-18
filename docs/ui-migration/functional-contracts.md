# Contrats fonctionnels à préserver

| Parcours   | Comportements à vérifier                                                                                                                                    |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Entrée     | Premier lancement et reprise, introduction persistée, inscription et validations, connexion et restauration, réinitialisation par lien profond, déconnexion |
| Activité   | Recommandation du jour, démarrage/arrêt de séance, localisation selon permission, résumé, retour, publication, agenda, indicateurs, objectif et rappels     |
| Cycle      | Lecture et mise à jour des dates et durées, phases et recommandations, journal de symptômes                                                                 |
| Communauté | Fil et interactions, publication de sortie, abonnements, groupes et adhésion, conversations et envoi                                                        |
| Profil     | Configuration et édition, préférences et autorisations, confidentialité                                                                                     |
| Tous       | Paramètres et retour de navigation, chargement, erreur réseau ou serveur, contenu vide, confirmations, conservation des données                             |

Utiliser les données de l’API sur une base de test et les tests existants comme référence. Une fiche écran précise les actions, dépendances et états applicables au cas réel.

Défaut observé avant migration sur une inscription neuve. `POST /auth/register` initialise les paramètres de notifications, mais `GET /privacy/settings` renvoie un 404 tant que les préférences de confidentialité n’existent pas. L’écran Profil affiche alors « Préférences de confidentialité introuvables. ». Le compte de référence de Maestro utilise `PUT /privacy/settings` pour exercer le parcours Profil initialisé. La correction de l’initialisation relève d’un changement fonctionnel séparé.
