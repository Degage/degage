---
title: Séances d'info
roles:
  - admin
---

# Séances d'info

Chaque nouveau membre suit une séance d'info avant de pouvoir emprunter ou partager une voiture. Des bénévoles (hôtes) planifient les séances,
les membres s'inscrivent après s'être connectés, et après la séance l'hôte indique qui était présent. Ouvrez **Séances d'info** dans le menu
d'administration pour voir et gérer toutes les séances. Les hôtes gèrent leurs propres séances sous **Mes séances d'info** dans l'espace
bénévoles.

| Propriété                      | Description                                                                                                                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Date et heure                  | Début de la séance, en heure belge.                                                                                                                                    |
| Type                           | Emprunteurs de voiture ou de vélo, propriétaires de voiture, ou autre (avec une courte description). Le partage de vélos n'existe plus que pour les anciennes séances. |
| Durée                          | Durée de la séance, utilisée pour les invitations d'agenda. Généralement 90 minutes.                                                                                   |
| Nombre maximum de participants | Combien de personnes peuvent s'inscrire. Laissez vide pour illimité.                                                                                                   |
| Quartier                       | Le quartier que les membres voient lorsqu'ils choisissent une séance.                                                                                                  |
| Hôte                           | Le bénévole qui anime la séance. Seuls les administrateurs peuvent choisir quelqu'un d'autre.                                                                          |
| Remarques                      | Informations pratiques pour les inscrits, par exemple comment trouver le lieu.                                                                                         |
| En ligne                       | La séance a lieu en ligne. Les inscrits reçoivent le lien de la réunion au lieu d'une adresse.                                                                         |
| Adresse                        | Rue, numéro, code postal, ville et pays. Seuls les inscrits, l'hôte et les administrateurs la voient.                                                                  |
| Inscriptions                   | Nombre d'inscrits, et le maximum s'il y en a un.                                                                                                                       |
| Statut                         | Planifiée, annulée, ou clôturée une fois les présences clôturées. Une séance passée encore planifiée attend ses présences.                                             |

## Ce qui se passe automatiquement

- **L'inscription** envoie une confirmation avec l'adresse ou le lien de la réunion et un lien d'agenda. Un membre peut être inscrit à une
  séance à venir par type : s'inscrire à une autre séance du même type y déplace sa place.
- **La veille**, les inscrits reçoivent un rappel. Les propriétaires qui n'ont pas encore complété la fiche de leur voiture sont invités à le
  faire.
- **Modifier** l'heure ou le lieu envoie un e-mail à tous les inscrits. **Annuler** une séance leur envoie aussi un e-mail et libère leur place.
- **Présences** : dès le début de la séance, l'hôte indique chaque personne présente ou absente, puis clôture les présences. Les personnes pas
  encore indiquées sont marquées absentes.
- **Après une séance pour propriétaires**, les absents reçoivent l'e-mail « nous ne vous avons pas vu », et les présents sans fiche voiture
  reçoivent un e-mail leur demandant de la compléter.
- **Intégration voiture** : être présent à une séance pour propriétaires valide l'étape séance d'info de l'intégration voiture. Les
  administrateurs peuvent toujours confirmer l'étape à la main.
- Une séance ne peut être supprimée que si personne ne s'y est jamais inscrit. Sinon, annulez-la.

## Les personnes d'une séance

La page d'une séance montre toutes les personnes inscrites, avec leur présence. Pour les séances pour propriétaires, elle indique aussi si la
personne a commencé une intégration voiture et complété la fiche de sa voiture. Vous pouvez :

- ajouter une personne (aussi à une séance passée, en tant qu'administrateur, pour compléter l'historique) ;
- indiquer la présence et ajouter une note que seuls l'hôte et les administrateurs voient ;
- désinscrire quelqu'un.

La page d'un utilisateur dans la zone d'administration liste toutes les séances d'info auxquelles cette personne s'est inscrite, avec le
résultat.

## Passer de Degapp à cette application

Les séances d'info passent de Degapp à cette application en une fois. Suivez ces étapes le jour du passage.

1. **Avant** :
   - Essayez d'abord tout le passage sur l'application de staging.
   - Prévenez les hôtes qu'ils gèrent désormais leurs séances dans l'espace bénévoles. Donnez-leur le rôle **Infosession host**.
   - Prévenez les personnes qui valident les adhésions que la présence se consulte maintenant sur la page de l'utilisateur ici.
   - Préparez le nouveau texte du site web.
2. **Désactivez les pages des séances d'info dans Degapp.** Le reste de Degapp reste en ligne. Vérifiez qu'on ne peut plus s'y inscrire.
3. **Importez** les séances d'info depuis Degapp. L'équipe d'import s'en charge et vous envoie un rapport. Attendez-le.
4. **Finalisez l'import** : sur la page **Séances d'info**, ouvrez **Plus** et cliquez sur **Finaliser l'import**. Lisez d'abord la
   vérification, puis cliquez sur **Exécuter pour de vrai**. Cela lie les intégrations voiture à leur séance et envoie un e-mail à chaque
   personne inscrite à une séance à venir. Cochez la case pour prévenir aussi les hôtes. Vous pouvez le relancer : les personnes déjà prévenues
   sont ignorées, mais les hôtes reçoivent à nouveau l'e-mail si la case est cochée.
5. **Activez** le feature flag « native-infosessions » sous **Feature flags**, puis publiez le texte du site web.
6. **Première semaine** :
   - Consultez l'onglet **Présences à indiquer** pour les séances passées qui attendent encore leurs présences.
   - Suivez les e-mails qui ne sont pas arrivés.
