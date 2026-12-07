---
title: Utilisateurs
roles:
  - admin
---

# Utilisateurs

Comptes pouvant se connecter à l'application. Ouvrez un utilisateur depuis son nom ou l'action **Modifier** pour changer les informations
modifiables, y compris les rôles de la personne.

| Propriété             | Description                                                                                                                                                                |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nom                   | Nom affiché dans l'application.                                                                                                                                            |
| E-mail                | Adresse e-mail de connexion. Elle ne peut pas être modifiée depuis l'écran d'admin.                                                                                        |
| Super admin           | Cochée lorsque cette personne est un super admin.                                                                                                                          |
| Rôles                 | Ensembles nommés de droits. Une personne peut en avoir plusieurs. **Administrateur** ouvre la zone d'administration. **Bénévole** affiche l'espace bénévoles dans le menu. |
| Langue                | Langue utilisée pour l'application et les e-mails.                                                                                                                         |
| Email vérifié         | Indique si l'utilisateur a confirmé son adresse e-mail.                                                                                                                    |
| Statut                | Les utilisateurs **actifs** peuvent se connecter ; les utilisateurs **bannis** non.                                                                                        |
| Motif du bannissement | Note facultative enregistrée lorsqu'un utilisateur est banni.                                                                                                              |
| Créé le               | Date de création du compte.                                                                                                                                                |
| Modifié le            | Date de la dernière modification du compte.                                                                                                                                |

Il n'y a pas d'action de création ni de suppression ici. Les personnes créent leur compte en s'inscrivant. Au moins une personne doit conserver
le rôle **Administrateur** : vous ne pouvez pas retirer ce rôle à son dernier détenteur, ni le bannir. Modifier les rôles exige le droit admin.
