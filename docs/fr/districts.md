---
title: Quartiers
roles:
  - admin
---

# Quartiers

Les quartiers sont les zones où Dégage est actif, comme « Gent - Binnenstad » ou « Mechelen ». Chaque quartier peut appartenir à un hub et avoir
une antenne de quartier : le bénévole qui est la personne de contact pour ce quartier.

| Propriété           | Description                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| Nom                 | Nom que les membres voient en choisissant un quartier.                                                  |
| Hub                 | Le hub auquel ce quartier appartient. Facultatif.                                                       |
| Antenne de quartier | Le bénévole qui est la personne de contact pour ce quartier. Facultatif.                                |
| E-mail              | Adresse e-mail de contact du quartier. Facultatif.                                                      |
| Description         | Description libre du quartier. Facultatif.                                                              |
| ID historique       | ID du quartier dans l'ancienne application, rempli par l'import. Visible dans la liste, non modifiable. |

Quand un quartier a un ID historique, sa page de modification affiche un bouton **Degapp** qui ouvre le quartier dans l'ancienne application.

La suppression d'un hub ou d'un utilisateur ne supprime pas le quartier : le hub ou l'antenne de quartier est simplement retiré.

Un quartier utilisé par une séance d'info ne peut pas être supprimé. Déplacez d'abord ces séances vers un autre quartier.

## Export

Utilisez **Plus → Exporter** pour télécharger la liste filtrée/triée en CSV ou JSON.

## Import

Utilisez **Plus → Importer** pour téléverser un fichier JSON obtenu précédemment via Exporter. Les enregistrements avec un id sont mis à jour ;
ceux sans id sont ajoutés. Chaque ligne affiche son propre statut, et un échec n'arrête pas les autres lignes.
