---
title: Onboardings
roles:
  - admin
---

# Onboardings

L'intégration véhicule est un processus en plusieurs étapes qui collecte les informations du véhicule et de l'utilisateur avant qu'une voiture
puisse rejoindre pleinement la plateforme.

## Préparation

Pendant la préparation, le système recueille les coordonnées et les caractéristiques du véhicule en étapes distinctes. Un statut de préparation
indique si les informations requises sont complètes et si de nouvelles modifications sont autorisées.

Les admins gèrent la préparation dans la zone admin **Onboardings** (liste et détail avec onglets : propriétaire, infos utilisateur, infos
véhicule, assurance, assistance routière, valeur, date de début du partage, finaliser). Après la préparation, un second menu **Intégration**
regroupe les étapes suivantes.

Lorsqu'une intégration voiture est créée, operations reçoit un e-mail avec un lien vers celle-ci dans la zone admin. Si un propriétaire est déjà
défini à la création, il reçoit aussi un e-mail de bienvenue avec un lien pour poursuivre l'intégration publique. Le même e-mail de bienvenue
est envoyé lorsqu'un admin assigne un propriétaire pour la première fois plus tard.

Dans la liste, la recherche porte aussi sur le nom et l'e-mail du propriétaire. Vous pouvez aussi filtrer la liste par propriétaire.

### Propriétaire

Attribue le propriétaire de l'intégration véhicule et indique s'il a lié son compte Dégage legacy (Play connector).

Cette étape est complète lorsque le propriétaire a configuré un enregistrement Play connector.

### Session d'info

Le propriétaire s'inscrit à une infosession Degapp pour propriétaires à venir dans le parcours d'onboarding public. Seules les sessions pour
propriétaires sont listées.

| Statut  | Signification                                                            |
| ------- | ------------------------------------------------------------------------ |
| Todo    | Le propriétaire n'est pas encore inscrit à une session d'info.           |
| Inscrit | Le propriétaire est inscrit ; en attente de confirmation de présence.    |
| Complet | Un admin a confirmé que le propriétaire a assisté à la session inscrite. |

Le propriétaire ne peut être inscrit qu'à une seule session à la fois. Pour en choisir une autre, il doit d'abord se désinscrire.

Les infos utilisateur, les infos véhicule et l'assurance existante restent disponibles avant que le propriétaire connecte un compte Degapp.
L'inscription débloque les étapes de préparation ultérieures : assistance routière, valeur, et nom et date de début une fois l'assurance
complète. La confirmation de présence par un admin reste nécessaire avant que l'étape session d'info soit marquée complète et que la préparation
puisse être finalisée.

Cette étape est complète lorsque le statut de session d'info est **Complet**.

### Infos utilisateur

Recueille les coordonnées du propriétaire : rue, numéro, commune et téléphone.

Cette étape est complète lorsque la rue, le numéro, la commune et le téléphone sont tous renseignés.

### Infos véhicule

Recueille les caractéristiques du véhicule : marque, type de carburant, type de véhicule (ou texte libre), kilométrage, places, date de première
immatriculation, utilitaire, véhicule acheté, véhicule neuf, prix d'achat, amortissement par km, scans du certificat d'immatriculation (recto et
verso), certificat de contrôle technique, formulaire rose et preuve d'achat.

Les images de documents téléversées sont vérifiées automatiquement avant d'être enregistrées. Si une photo est floue ou ne correspond pas au
type de document attendu, le téléversement est refusé et l'utilisateur est invité à téléverser une photo nette. Le recto du certificat
d'immatriculation peut aussi préremplir le VIN, la plaque d'immatriculation et la date de première immatriculation lorsque ces champs sont
encore vides.

Lorsque le propriétaire téléverse ou remplace un formulaire rose, operations reçoit un e-mail avec un lien vers l'intégration. Les
téléversements faits par un admin n'envoient pas cet e-mail.

Cette étape est complète lorsque la marque, le type de carburant et le type de véhicule sont tous définis, et que tous les documents requis pour
la situation du véhicule sont téléversés : certificat d'immatriculation recto et verso lorsque le véhicule n'a pas été acheté ; certificat de
contrôle technique en plus lorsque le véhicule a plus de quatre ans ; formulaire rose lorsque le véhicule a été acheté et n'est pas neuf ;
preuve d'achat lorsque le véhicule a été acheté et est neuf. Le prix d'achat TTC (TVA comprise) doit être visible sur la preuve d'achat.

### Assurance

Indique si le véhicule a déjà un contrat d'assurance et, le cas échéant, enregistre la compagnie d'assurance actuelle et la date de début du
contrat.

| Propriété                | Description                                                                                                                |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| A un contrat d'assurance | Indique si le propriétaire a déjà un contrat d'assurance pour ce véhicule.                                                 |
| Assureur                 | Compagnie d'assurance actuelle (affichée lorsque a un contrat d'assurance est activé).                                     |
| Début du contrat         | Date de début du contrat d'assurance actuel (lorsque a un contrat d'assurance est activé). Ne peut pas être dans le futur. |
| Hausse de tarif annoncée | Indique si l'assureur a annoncé une hausse de prime (affiché lorsque le contrat a commencé il y a moins d'un an).          |

| Statut         | Signification                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Non applicable | Le véhicule n'a pas de contrat d'assurance existant à enregistrer ; les champs assurance ne sont pas requis. |
| Todo           | A un contrat d'assurance est activé ; les détails d'assurance peuvent être renseignés plus tard.             |
| Prêt           | A un contrat d'assurance est activé et les détails d'assurance sont renseignés.                              |

Le système définit le statut d'assurance automatiquement à l'enregistrement. Lorsque **A un contrat d'assurance** est désactivé, le statut
devient **Non applicable** et les champs assurance sont effacés.

Le propriétaire peut mettre à jour les détails d'assurance via une mise à jour partielle tant que le statut est **Todo**. Les détails
d'assurance ne sont pas requis dans la même soumission que le drapeau.

Cette étape est complète lorsque le statut d'assurance n'est pas **Todo**.

### Assistance routière

Indique si le véhicule a déjà une assistance routière. Le propriétaire doit choisir l'une des deux réponses. La question commence vide, donc
aucune des deux réponses n'est présumée. Un véhicule neuf acheté utilise le même choix. Choisir un plan souhaité dans le catalogue n'est
actuellement pas requis.

| Propriété                                 | Description                                                                                                                                                         |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A un plan d'assistance existant           | Choix obligatoire : le propriétaire a une assistance routière pour ce véhicule, ou ne l'a pas encore. Commence vide. Un véhicule neuf acheté utilise le même choix. |
| Nom du plan d'assistance existant         | Nom du plan d'assistance actuel. Obligatoire lorsque le propriétaire a une assistance routière. Sinon masqué.                                                       |
| Date de fin du plan d'assistance existant | Date de fin du plan d'assistance actuel. Obligatoire lorsque le propriétaire a une assistance routière. Sinon masquée.                                              |

| Statut | Signification                                                                                                                                              |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Todo   | Pas encore de choix, ou le propriétaire a une assistance routière mais le nom ou la date de fin du plan manque.                                            |
| Prêt   | Le propriétaire n'a pas encore d'assistance routière, ou en a une et le nom ainsi que la date de fin sont remplis. Un plan souhaité n'est pas obligatoire. |

Le système définit le statut automatiquement à l'enregistrement. Lorsque le propriétaire n'a pas encore d'assistance routière, le nom et la date
de fin du plan existant sont effacés.

Le propriétaire peut mettre à jour les détails via une mise à jour partielle tant que le statut est **Todo**.

Cette étape est complète lorsque le statut d'assistance routière n'est pas **Todo**.

### Valeur

Négocie la valeur actuelle estimée du véhicule entre l'admin et le propriétaire.

| Statut   | Signification                                                                          |
| -------- | -------------------------------------------------------------------------------------- |
| Todo     | État initial ; en attente d'une proposition de valeur par l'admin.                     |
| Proposal | L'admin a proposé une valeur ; le propriétaire peut contre-proposer ou accepter.       |
| Counter  | Le propriétaire a soumis une contre-proposition ; en attente de la réponse de l'admin. |
| Resolved | Le propriétaire a accepté ; le sous-processus valeur est terminé.                      |

Lorsqu'un admin modifie la valeur alors que le statut est **Todo** ou **Counter**, le statut passe automatiquement à **Proposal**.

Le propriétaire peut soumettre une contre-proposition (valeur et message optionnel) lorsque le statut est **Proposal** ; le statut devient
**Counter**. Le propriétaire peut accepter lorsque le statut est **Proposal** ; le statut devient **Resolved**.

Lorsque le propriétaire soumet une contre-proposition, operations reçoit un e-mail avec la valeur proposée, la contre-proposition, le message du
propriétaire et un lien vers l'intégration. Les modifications faites par un admin n'envoient pas cet e-mail.

Les admins peuvent outrepasser l'accord sur l'onglet valeur lorsque le propriétaire a explicitement accepté en dehors du flux normal dans
l'application.

Cette étape est complète lorsque le statut de valeur est **Resolved**.

### Nom du véhicule et date de début du partage

Choisit un nom unique pour le véhicule et quand il devient disponible pour le partage. Le nom compte entre 3 et 13 caractères, utilise
uniquement des lettres et des chiffres (sans caractères spéciaux ni tirets) et ne doit pas déjà exister dans la flotte Play legacy ni sur un
autre onboarding. La date de début est toujours le premier du mois. Le mois le plus tôt autorisé dépend des détails d'assurance. Sans contrat
d'assurance existant, le mois le plus tôt est le premier de ce mois ou du mois suivant (le mois en cours uniquement le 1er). Les assureurs en
démarrage immédiat ignorent le délai d'attente habituel, avec le même mois le plus tôt. Le mois le plus tard autorisé est 18 mois à partir
d'aujourd'hui. Une date déjà enregistrée (y compris par un admin) est conservée jusqu'à ce que les détails d'assurance qui affectent la date la
plus tôt changent. Les admins peuvent encore fixer le mois en cours après son début.

| Propriété             | Description                                                               |
| --------------------- | ------------------------------------------------------------------------- |
| Nom du véhicule       | Nom unique du véhicule (3–13 caractères, lettres et chiffres uniquement). |
| Date de début partage | Premier jour du mois auquel le partage est prévu de commencer.            |

Cette étape ne se déverrouille qu'après que l'étape assurance est complète. Modifier les détails d'assurance qui affectent la date la plus tôt
efface la date de début choisie afin que le propriétaire doive la choisir à nouveau.

Cette étape est complète lorsqu'un nom de véhicule valide et une date de début sont définis.

### Stickers voiture

Le propriétaire peut choisir des designs de stickers supplémentaires dans le catalogue pendant le flux d'intégration public. Les stickers
supplémentaires sont facultatifs. Les stickers toujours inclus sont affichés comme pré-sélectionnés et ne peuvent pas être retirés ; ils ne sont
pas enregistrés sur l'enregistrement d'intégration. C'est la dernière étape de préparation.

| Propriété        | Description                                                                          |
| ---------------- | ------------------------------------------------------------------------------------ |
| Stickers voiture | Designs de stickers supplémentaires sélectionnés et enregistrés par le propriétaire. |

Cette étape est toujours complète ; les stickers supplémentaires sont facultatifs.

### Finaliser

Lorsque Play connector, session d'info, infos utilisateur, infos véhicule, assurance, assistance routière, valeur, date de début du partage,
stickers voiture et confirmation du propriétaire sont toutes complètes, le système définit le statut de préparation sur **Prêt** automatiquement
à l'enregistrement. Un admin peut ensuite verrouiller la préparation sur l'onglet **Finaliser**.

Le propriétaire peut confirmer la préparation une fois les autres étapes terminées, même si la session d'info est seulement **Inscrit** (pas
encore confirmée par un admin). Après confirmation, ses données de préparation deviennent en lecture seule. La préparation ne passe à **Prêt**
qu'après cette confirmation et lorsque la session d'info est **Complet** (avec les autres exigences).

| Statut     | Signification                                                                                                                                                                                                                                             |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ouvert     | L'intégration est en cours ; les étapes de préparation (y compris la confirmation du propriétaire) ne sont pas toutes complètes.                                                                                                                          |
| Prêt       | Play connector, session d'info (Complet), infos utilisateur, infos véhicule, assurance (pas Todo), valeur (Résolu), date de début, stickers voiture et confirmation du propriétaire sont complètes. Le système définit ce statut automatiquement.         |
| Verrouillé | Aucune mise à jour utilisateur n'est autorisée. Les admins peuvent toujours modifier l'enregistrement complet. Verrouiller avec **Verrouiller la préparation** sur **Finaliser** lorsque **Prête** ; déverrouiller avec **Déverrouiller la préparation**. |

Lorsque la préparation est **Verrouillée**, ou après confirmation du propriétaire, les utilisateurs ne peuvent plus mettre à jour les infos
utilisateur, infos véhicule, assurance ou la valeur. Les admins peuvent effacer la confirmation du propriétaire depuis **Finaliser** lorsque la
préparation n'est pas verrouillée.

Si la préparation est encore **Ouverte** et que le propriétaire n'a pas confirmé, un e-mail de rappel peut être envoyé. Les admins l'envoient
depuis la fiche d'intégration. Le même rappel part aussi automatiquement lorsqu'aucun rappel n'a encore été envoyé, ou que le dernier date de
plus de sept jours.

## Intégration

Après la préparation, les admins gèrent l'intégration elle-même dans un second menu.

### Contrat

Depuis l'onglet **Contrat**, un admin démarre le contrat d'intégration (même flux que les Contrats : brouillon de type car-onboarding, puis
envoi via Documenso). Tant que le contrat est envoyé, l'admin peut renvoyer la demande de signature. Une fois signé, le PDF stocké peut être
ouvert depuis cet onglet ou depuis Contrats.

Sur l'onboarding public, une fois la préparation verrouillée et le contrat envoyé, le propriétaire voit **Signer votre contrat propriétaire**
sous **La transition**. Tant que la signature n'est pas faite, l'étape indique qu'elle est encore due (via le lien e-mail). Quand le contrat est
signé, le propriétaire peut télécharger le PDF.

La signature du contrat ne change **aucun** champ de statut de l'onboarding voiture. Seul le contrat lié passe à signé ; l'étape publique
débloque le téléchargement à partir de ce statut de contrat.

### Clôture administrative

Ce menu a aussi un onglet **Clôture administrative** pour synchroniser l'**Autofiche** (la fiche voiture dans Play) et la ligne **Google
Sheet**. La synchronisation Autofiche n'est pas disponible tant que le propriétaire n'a pas lié son compte Play. Si la préparation n'est pas
encore verrouillée, l'admin doit d'abord confirmer chaque synchronisation.

## Création d'un enregistrement

| Scénario              | Qui peut créer            | Body                                                                                                       |
| --------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Depuis une simulation | Tout utilisateur connecté | `{ "simulation": { "id": "<uuid>" } }` — les champs véhicule sont copiés ; l'appelant devient propriétaire |
| Enregistrement vide   | Admin uniquement          | `{}` — valeurs par défaut, sans simulation liée                                                            |

## Propriétés

| Propriété                               | Description                                                                                                                            |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Rue                                     | Adresse (rue) de l'utilisateur.                                                                                                        |
| Numéro                                  | Numéro de maison de l'utilisateur.                                                                                                     |
| Commune                                 | Commune de l'utilisateur (code postal et localité).                                                                                    |
| Téléphone                               | Numéro de téléphone de l'utilisateur.                                                                                                  |
| Marque                                  | Marque du véhicule.                                                                                                                    |
| Type de carburant                       | Type de carburant du véhicule.                                                                                                         |
| Type de véhicule                        | Modèle/type du véhicule dans le catalogue.                                                                                             |
| Type de véhicule (autre)                | Texte libre lorsqu'aucune entrée du catalogue ne convient.                                                                             |
| Véhicule acheté                         | Indique si le véhicule a été acheté.                                                                                                   |
| Prix d'achat                            | Prix d'achat du véhicule.                                                                                                              |
| Certificat d'immatriculation (recto)    | Scan ou photo du recto du certificat d'immatriculation.                                                                                |
| Certificat d'immatriculation (verso)    | Scan ou photo du verso du certificat d'immatriculation.                                                                                |
| Certificat de contrôle technique        | Rapport de contrôle technique valide (requis pour les véhicules de plus de 4 ans).                                                     |
| Formulaire rose                         | Formulaire de cession du véhicule (formulaire rose) pour les véhicules achetés d'occasion.                                             |
| Preuve d'achat                          | Facture ou document d'achat pour les véhicules neufs achetés. Le prix d'achat TTC (TVA comprise) doit être visible.                    |
| Prix sur la preuve d'achat              | Montant d'achat TTC (TVA comprise) lu sur la preuve d'achat.                                                                           |
| Valeur du véhicule                      | Valeur actuelle estimée du véhicule (proposée par l'admin).                                                                            |
| Contre-proposition                      | Valeur alternative proposée par le propriétaire.                                                                                       |
| Message de contre-proposition           | Explication optionnelle de la contre-proposition.                                                                                      |
| Statut de valeur                        | Progression de la négociation sur la valeur du véhicule.                                                                               |
| Assureur                                | Compagnie d'assurance actuelle du véhicule.                                                                                            |
| Début du contrat d'assurance            | Date de début du contrat d'assurance.                                                                                                  |
| Statut d'assurance                      | Progression du sous-processus assurance.                                                                                               |
| Nom du plan d'assistance existant       | Nom du plan d'assistance actuel, lorsque le propriétaire a déjà une couverture.                                                        |
| Amortissement par km                    | Coût d'amortissement estimé par kilomètre parcouru.                                                                                    |
| Véhicule neuf                           | Indique si le véhicule est neuf.                                                                                                       |
| Kilométrage                             | Kilométrage actuel.                                                                                                                    |
| Première immatriculation                | Date de première immatriculation.                                                                                                      |
| Places                                  | Nombre de places assises.                                                                                                              |
| Utilitaire                              | Indique si le véhicule est classé comme utilitaire.                                                                                    |
| Propriétaire                            | Utilisateur de la plateforme propriétaire de cet enregistrement (optionnel pour l'instant).                                            |
| Propriétaire Play connector             | Indique si le propriétaire a lié un compte Play connector (Oui/Non).                                                                   |
| Date session d'info                     | Date prévue de la session d'info inscrite.                                                                                             |
| ID PC session d'info                    | Identifiant Play connector de la session d'info inscrite.                                                                              |
| Autofiche                               | Identifiant Play de la fiche voiture synchronisée. Les admins la synchronisent depuis Clôture administrative.                          |
| Ligne Google Sheet                      | Numéro de ligne dans le Google Spreadsheet d'onboarding voiture. Les admins la synchronisent depuis Clôture administrative.            |
| Statut session d'info                   | Progression du sous-processus session d'info.                                                                                          |
| Simulation                              | Simulation associée, le cas échéant.                                                                                                   |
| Préparation confirmée le                | Date et heure auxquelles le propriétaire a confirmé les données de préparation.                                                        |
| Dernier e-mail de rappel de préparation | Date et heure du dernier e-mail de rappel demandant au propriétaire de terminer la préparation.                                        |
| Préparation                             | Progression discrète des étapes de préparation ; chaque bloc est coloré selon le statut, affiche le nom au survol et ouvre cet onglet. |
| Statut de préparation                   | Suit la progression : Ouvert, Prêt ou Verrouillé.                                                                                      |
