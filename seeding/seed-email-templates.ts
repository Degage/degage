import { PrismaClient } from '@/storage/client/client';
import {
  BUTTON_EMAIL_DESIGN_ALIAS,
  SIMULATION_MANUAL_REVIEW_EMAIL_DESIGN_ALIAS,
  SIMULATION_RESULTS_EMAIL_DESIGN_ALIAS,
  TemplatesEnum,
} from '@/domain/email-template.model';

const pricesLink = 'https://www.degage.be/de-prijzen/';
const pricesLinkHtml = (label: string) => `<a href="${pricesLink}" style="color:#388E3C;text-decoration:underline;">${label}</a>`;

const verificationVariables = {
  en: {
    SUBJECT: 'Confirm your email',
    PREHEADER: 'Finish signing up — confirm your email.',
    HEADER: 'Email verification',
    HEADING: 'Confirm your email',
    BODY: 'Thanks for signing up. Use the button below to verify your email address.',
    BUTTON_TEXT: 'Confirm email',
    BUTTON_URL: '',
    FALLBACK_HINT: 'If the button does not work, copy and paste this link into your browser:',
    FOOTER: 'If you did not create an account, you can ignore this email.',
  },
  nl: {
    SUBJECT: 'Bevestig je e-mailadres',
    PREHEADER: 'Rond je registratie af — bevestig je e-mail.',
    HEADER: 'E-mailverificatie',
    HEADING: 'Bevestig je e-mailadres',
    BODY: 'Bedankt voor je registratie. Gebruik de knop hieronder om je e-mailadres te bevestigen.',
    BUTTON_TEXT: 'E-mail bevestigen',
    BUTTON_URL: '',
    FALLBACK_HINT: 'Werkt de knop niet? Kopieer en plak deze link in je browser:',
    FOOTER: 'Heb je geen account aangemaakt? Dan kun je deze e-mail negeren.',
  },
  fr: {
    SUBJECT: 'Confirmez votre adresse e-mail',
    PREHEADER: 'Terminez votre inscription — confirmez votre e-mail.',
    HEADER: 'Vérification e-mail',
    HEADING: 'Confirmez votre adresse e-mail',
    BODY: 'Merci pour votre inscription. Utilisez le bouton ci-dessous pour confirmer votre adresse e-mail.',
    BUTTON_TEXT: "Confirmer l'e-mail",
    BUTTON_URL: '',
    FALLBACK_HINT: 'Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur :',
    FOOTER: "Si vous n'avez pas créé de compte, vous pouvez ignorer cet e-mail.",
  },
} as const;

const resetPasswordVariables = {
  en: {
    SUBJECT: 'Reset your password',
    PREHEADER: 'Reset your password — use the link in this email.',
    HEADER: 'Password reset',
    HEADING: 'Reset your password',
    BODY: 'We received a request to reset your password. Use the button below to choose a new one.',
    BUTTON_TEXT: 'Reset password',
    BUTTON_URL: '',
    FALLBACK_HINT: 'If the button does not work, copy and paste this link into your browser:',
    FOOTER: 'If you did not request a password reset, you can ignore this email. The link expires after a short time.',
  },
  nl: {
    SUBJECT: 'Stel je wachtwoord opnieuw in',
    PREHEADER: 'Stel je wachtwoord opnieuw in — link in deze e-mail.',
    HEADER: 'Wachtwoord resetten',
    HEADING: 'Stel je wachtwoord opnieuw in',
    BODY: 'We hebben een verzoek gekregen om je wachtwoord te resetten. Gebruik de knop hieronder om een nieuw wachtwoord te kiezen.',
    BUTTON_TEXT: 'Wachtwoord resetten',
    BUTTON_URL: '',
    FALLBACK_HINT: 'Werkt de knop niet? Kopieer en plak deze link in je browser:',
    FOOTER: 'Heb je geen reset aangevraagd? Dan kun je deze e-mail negeren. De link verloopt na korte tijd.',
  },
  fr: {
    SUBJECT: 'Réinitialisez votre mot de passe',
    PREHEADER: 'Réinitialisez votre mot de passe — lien dans cet e-mail.',
    HEADER: 'Réinitialisation du mot de passe',
    HEADING: 'Réinitialisez votre mot de passe',
    BODY: 'Nous avons reçu une demande de réinitialisation de votre mot de passe. Utilisez le bouton ci-dessous pour en choisir un nouveau.',
    BUTTON_TEXT: 'Réinitialiser le mot de passe',
    BUTTON_URL: '',
    FALLBACK_HINT: 'Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur :',
    FOOTER: "Si vous n'avez pas demandé cette réinitialisation, ignorez cet e-mail. Le lien expire après un court délai.",
  },
} as const;

const simulationFieldLabels = {
  en: {
    LABEL_TOWN: 'Town:',
    LABEL_BRAND: 'Brand:',
    LABEL_FUEL: 'Fuel type:',
    LABEL_PURCHASED: 'Purchased car:',
    LABEL_MILEAGE: 'Mileage:',
    LABEL_VALUE: 'Car value:',
    LABEL_DEPRECIATION: 'Depreciation rate:',
    LINK_INTRO: 'You can return to your result anytime using this link:',
    BUTTON_TEXT: 'View your simulation',
    HEADER: 'Simulation',
    GREETING: 'Hello,',
  },
  nl: {
    LABEL_TOWN: 'Gemeente/stad:',
    LABEL_BRAND: 'Merk:',
    LABEL_FUEL: 'Brandstof:',
    LABEL_PURCHASED: 'Aangekochte wagen:',
    LABEL_MILEAGE: 'Kilometerstand:',
    LABEL_VALUE: 'Waarde wagen:',
    LABEL_DEPRECIATION: 'Afschrijving per km:',
    LINK_INTRO: 'Je kunt je resultaat altijd terugvinden via deze link:',
    BUTTON_TEXT: 'Bekijk je simulatie',
    HEADER: 'Simulatie',
    GREETING: 'Hallo,',
  },
  fr: {
    LABEL_TOWN: 'Ville/commune :',
    LABEL_BRAND: 'Marque :',
    LABEL_FUEL: 'Carburant :',
    LABEL_PURCHASED: 'Véhicule acheté :',
    LABEL_MILEAGE: 'Kilométrage :',
    LABEL_VALUE: 'Valeur du véhicule :',
    LABEL_DEPRECIATION: 'Dépréciation par km :',
    LINK_INTRO: 'Vous pouvez retrouver votre résultat à tout moment via ce lien :',
    BUTTON_TEXT: 'Voir votre simulation',
    HEADER: 'Simulation',
    GREETING: 'Bonjour,',
  },
} as const;

const simulationResultsVariables = {
  en: {
    ...simulationFieldLabels.en,
    SUBJECT: 'Your Dégage simulation result',
    HEADING: 'Your simulation result',
    BODY: `Here is a summary of your simulation. Your car fits in the Dégage fleet. ${pricesLinkHtml('Here')} you can find more information about the categories and matching per-km rates.`,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    ...simulationFieldLabels.nl,
    SUBJECT: 'Resultaat van je simulatie bij Dégage',
    HEADING: 'Je simulatieresultaat',
    BODY: `Hier vind je de samenvatting van je simulatie. Je auto past in de Dégage-vloot. ${pricesLinkHtml('Hier')} vind je meer uitleg rond de categorieën en de bijpassende kilometerprijzen.`,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    ...simulationFieldLabels.fr,
    SUBJECT: 'Résultat de votre simulation chez Dégage',
    HEADING: 'Résultat de votre simulation',
    BODY: `Voici le résumé de votre simulation. Votre voiture entre dans la flotte Dégage. ${pricesLinkHtml('Ici')}, vous trouverez plus d'informations sur les catégories et les tarifs kilométriques correspondants.`,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const simulationManualReviewVariables = {
  en: {
    ...simulationFieldLabels.en,
    SUBJECT: 'Your car sharing check needs a manual review',
    HEADING: 'Manual review',
    BODY: 'Your simulation did not get an automatic yes or no. Our team will look at your details and follow up by email.',
    FOOTER: 'Reply to this email if you have questions.',
  },
  nl: {
    ...simulationFieldLabels.nl,
    SUBJECT: 'Je autodelen-check vraagt een handmatige beoordeling',
    HEADING: 'Handmatige beoordeling',
    BODY: 'Je simulatie kreeg geen automatische ja- of nee-uitslag. Ons team bekijkt je gegevens en volgt per e-mail op.',
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    ...simulationFieldLabels.fr,
    SUBJECT: "Votre simulation d'autopartage nécessite un examen manuel",
    HEADING: 'Examen manuel',
    BODY: "Votre simulation n'a pas abouti à un oui ou non automatique. Notre équipe examine votre dossier et vous recontactera par e-mail.",
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const buttonFallback = {
  en: 'If the button does not work, copy and paste this link into your browser:',
  nl: 'Werkt de knop niet? Kopieer en plak deze link in je browser:',
  fr: 'Si le bouton ne fonctionne pas, copiez-collez ce lien dans votre navigateur :',
} as const;

const simulationResultsSupportVariables = {
  en: {
    SUBJECT: '[Support] New simulation — result sent – {{{RECIPIENT_EMAIL}}}',
    PREHEADER: 'A simulation result was sent to a user.',
    HEADER: 'Internal',
    HEADING: 'Simulation — internal notification',
    BODY: 'A simulation result was sent to {{{RECIPIENT_EMAIL}}}. Purchased car: {{{IS_PURCHASED}}}. Open the simulation in admin for the full summary.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Reply to this email to contact the user.',
  },
  nl: {
    SUBJECT: '[Support] Nieuwe simulatie — resultaat verstuurd – {{{RECIPIENT_EMAIL}}}',
    PREHEADER: 'Er is een simulatieresultaat naar een gebruiker verstuurd.',
    HEADER: 'Intern',
    HEADING: 'Simulatie — interne notificatie',
    BODY: 'Er is een simulatieresultaat naar {{{RECIPIENT_EMAIL}}} verstuurd. Aangekochte wagen: {{{IS_PURCHASED}}}. Open de simulatie in admin voor de volledige samenvatting.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Antwoord op deze e-mail om de gebruiker te contacteren.',
  },
  fr: {
    SUBJECT: '[Support] Nouvelle simulation — résultat envoyé – {{{RECIPIENT_EMAIL}}}',
    PREHEADER: 'Un résultat de simulation a été envoyé à un utilisateur.',
    HEADER: 'Interne',
    HEADING: 'Simulation — notification interne',
    BODY: "Un résultat de simulation a été envoyé à {{{RECIPIENT_EMAIL}}}. Véhicule acheté : {{{IS_PURCHASED}}}. Ouvrez la simulation dans l'admin pour le résumé complet.",
    BUTTON_TEXT: "Ouvrir dans l'admin",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: "Répondez à cet e-mail pour contacter l'utilisateur.",
  },
} as const;

const simulationManualReviewSupportVariables = {
  en: {
    SUBJECT: '[Internal] Manual review — simulation',
    PREHEADER: 'A simulation needs a manual review.',
    HEADER: 'Internal',
    HEADING: 'Manual review — internal notification',
    BODY: 'A user requested a manual review or provided an email address for a simulation with this outcome. User email: {{{RECIPIENT_EMAIL}}}. Purchased car: {{{IS_PURCHASED}}}.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Reply to this email to contact the user.',
  },
  nl: {
    SUBJECT: '[Intern] Handmatige beoordeling — simulatie',
    PREHEADER: 'Een simulatie vraagt een handmatige beoordeling.',
    HEADER: 'Intern',
    HEADING: 'Handmatige beoordeling — interne notificatie',
    BODY: 'Een gebruiker heeft een handmatige beoordeling aangevraagd of een e-mailadres opgegeven bij een simulatie met deze uitkomst. Gebruikerse-mail: {{{RECIPIENT_EMAIL}}}. Aangekochte wagen: {{{IS_PURCHASED}}}.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Antwoord op deze e-mail om de gebruiker te contacteren.',
  },
  fr: {
    SUBJECT: '[Interne] Examen manuel — simulation',
    PREHEADER: 'Une simulation nécessite un examen manuel.',
    HEADER: 'Interne',
    HEADING: 'Examen manuel — notification interne',
    BODY: 'Un utilisateur a demandé un examen manuel ou a fourni une adresse e-mail pour une simulation avec ce résultat. E-mail utilisateur : {{{RECIPIENT_EMAIL}}}. Véhicule acheté : {{{IS_PURCHASED}}}.',
    BUTTON_TEXT: "Ouvrir dans l'admin",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: "Répondez à cet e-mail pour contacter l'utilisateur.",
  },
} as const;

const carOnboardingPreparationNudgeVariables = {
  en: {
    SUBJECT: 'Complete your car onboarding',
    PREHEADER: 'A few details are still missing before your car can join Dégage.',
    HEADER: 'Car onboarding',
    HEADING: 'Finish your car profile',
    BODY: 'You started adding your car to Dégage, but some details are still missing. Continue your onboarding so we can keep going.',
    BUTTON_TEXT: 'Continue onboarding',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Rond je wagenonboarding af',
    PREHEADER: 'Er ontbreken nog gegevens voordat je wagen bij Dégage kan.',
    HEADER: 'Wagenonboarding',
    HEADING: 'Vul je wagenprofiel verder in',
    BODY: 'Je bent begonnen met het toevoegen van je wagen bij Dégage, maar er ontbreken nog gegevens. Ga verder met je onboarding zodat we kunnen verdergaan.',
    BUTTON_TEXT: 'Verdergaan met onboarding',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Terminez l'intégration de votre voiture",
    PREHEADER: 'Quelques informations manquent encore avant que votre voiture puisse rejoindre Dégage.',
    HEADER: 'Intégration voiture',
    HEADING: 'Complétez le profil de votre voiture',
    BODY: "Vous avez commencé à ajouter votre voiture chez Dégage, mais il manque encore des informations. Poursuivez l'intégration pour que nous puissions avancer.",
    BUTTON_TEXT: "Continuer l'intégration",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const carOnboardingPinkFormUploadedNotificationVariables = {
  en: {
    SUBJECT: '[Notification] Pink form uploaded — {{{OWNER_EMAIL}}}',
    PREHEADER: 'An owner uploaded a pink form during car onboarding.',
    HEADER: 'Internal',
    HEADING: 'Pink form uploaded',
    BODY: '{{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}) uploaded a pink form during car onboarding. Open the onboarding in admin to follow up.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Reply to this email to contact the owner.',
  },
  nl: {
    SUBJECT: '[Notificatie] Roze formulier geüpload — {{{OWNER_EMAIL}}}',
    PREHEADER: 'Een eigenaar uploadde een roze formulier tijdens wagenonboarding.',
    HEADER: 'Intern',
    HEADING: 'Roze formulier geüpload',
    BODY: '{{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}) uploadde een roze formulier tijdens wagenonboarding. Open de onboarding in admin om op te volgen.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Antwoord op deze e-mail om de eigenaar te contacteren.',
  },
  fr: {
    SUBJECT: '[Notification] Formulaire rose téléversé — {{{OWNER_EMAIL}}}',
    PREHEADER: "Un propriétaire a téléversé un formulaire rose pendant l'intégration voiture.",
    HEADER: 'Interne',
    HEADING: 'Formulaire rose téléversé',
    BODY: "{{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}) a téléversé un formulaire rose pendant l'intégration voiture. Ouvrez l'intégration dans l'admin pour le suivi.",
    BUTTON_TEXT: "Ouvrir dans l'admin",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Répondez à cet e-mail pour contacter le propriétaire.',
  },
} as const;

const carOnboardingCarValueCounterNotificationVariables = {
  en: {
    SUBJECT: '[Notification] Car value counter — {{{OWNER_EMAIL}}}',
    PREHEADER: 'An owner submitted a car value counter proposal.',
    HEADER: 'Internal',
    HEADING: 'Car value counter proposal',
    BODY: '{{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}) submitted a counter proposal during car onboarding. Proposed value: {{{PROPOSED_VALUE}}}. Counter value: {{{COUNTER_VALUE}}}. Message: {{{COUNTER_MESSAGE}}}. Open the onboarding in admin to respond.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Reply to this email to contact the owner.',
  },
  nl: {
    SUBJECT: '[Notificatie] Tegenvoorstel wagenwaarde — {{{OWNER_EMAIL}}}',
    PREHEADER: 'Een eigenaar diende een tegenvoorstel voor de wagenwaarde in.',
    HEADER: 'Intern',
    HEADING: 'Tegenvoorstel wagenwaarde',
    BODY: '{{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}) diende een tegenvoorstel in tijdens wagenonboarding. Voorgestelde waarde: {{{PROPOSED_VALUE}}}. Tegenvoorstel: {{{COUNTER_VALUE}}}. Bericht: {{{COUNTER_MESSAGE}}}. Open de onboarding in admin om te antwoorden.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Antwoord op deze e-mail om de eigenaar te contacteren.',
  },
  fr: {
    SUBJECT: '[Notification] Contre-proposition valeur — {{{OWNER_EMAIL}}}',
    PREHEADER: 'Un propriétaire a soumis une contre-proposition de valeur.',
    HEADER: 'Interne',
    HEADING: 'Contre-proposition de valeur',
    BODY: "{{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}) a soumis une contre-proposition pendant l'intégration voiture. Valeur proposée : {{{PROPOSED_VALUE}}}. Contre-proposition : {{{COUNTER_VALUE}}}. Message : {{{COUNTER_MESSAGE}}}. Ouvrez l'intégration dans l'admin pour répondre.",
    BUTTON_TEXT: "Ouvrir dans l'admin",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Répondez à cet e-mail pour contacter le propriétaire.',
  },
} as const;

const carOnboardingCreatedVariables = {
  en: {
    SUBJECT: 'Your car onboarding has started',
    PREHEADER: 'Continue your car onboarding at Dégage.',
    HEADER: 'Car onboarding',
    HEADING: 'Your car onboarding has started',
    BODY: 'We have started your car onboarding at Dégage. Continue with the steps so we can get your car ready.',
    BUTTON_TEXT: 'Continue onboarding',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Je wagenonboarding is gestart',
    PREHEADER: 'Ga verder met je wagenonboarding bij Dégage.',
    HEADER: 'Wagenonboarding',
    HEADING: 'Je wagenonboarding is gestart',
    BODY: 'We hebben je wagenonboarding bij Dégage gestart. Ga verder met de stappen zodat we je wagen klaar kunnen maken.',
    BUTTON_TEXT: 'Verdergaan met onboarding',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "L'intégration de votre voiture a commencé",
    PREHEADER: "Poursuivez l'intégration de votre voiture chez Dégage.",
    HEADER: 'Intégration voiture',
    HEADING: "L'intégration de votre voiture a commencé",
    BODY: "Nous avons démarré l'intégration de votre voiture chez Dégage. Poursuivez les étapes pour que nous puissions préparer votre voiture.",
    BUTTON_TEXT: "Continuer l'intégration",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const carOnboardingCreatedNotificationVariables = {
  en: {
    SUBJECT: '[Notification] New car onboarding — {{{OWNER_EMAIL}}}',
    PREHEADER: 'A car onboarding was created.',
    HEADER: 'Internal',
    HEADING: 'New car onboarding',
    BODY: 'A car onboarding was created for {{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}). Open it in admin to follow up.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Reply to this email to contact the owner when an address is available.',
  },
  nl: {
    SUBJECT: '[Notificatie] Nieuwe wagenonboarding — {{{OWNER_EMAIL}}}',
    PREHEADER: 'Er is een wagenonboarding aangemaakt.',
    HEADER: 'Intern',
    HEADING: 'Nieuwe wagenonboarding',
    BODY: 'Er is een wagenonboarding aangemaakt voor {{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}). Open die in admin om op te volgen.',
    BUTTON_TEXT: 'Open in admin',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Antwoord op deze e-mail om de eigenaar te contacteren wanneer er een adres is.',
  },
  fr: {
    SUBJECT: '[Notification] Nouvelle intégration voiture — {{{OWNER_EMAIL}}}',
    PREHEADER: 'Une intégration voiture a été créée.',
    HEADER: 'Interne',
    HEADING: 'Nouvelle intégration voiture',
    BODY: "Une intégration voiture a été créée pour {{{OWNER_NAME}}} ({{{OWNER_EMAIL}}}). Ouvrez-la dans l'admin pour le suivi.",
    BUTTON_TEXT: "Ouvrir dans l'admin",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: "Répondez à cet e-mail pour contacter le propriétaire lorsqu'une adresse est disponible.",
  },
} as const;

const infosessionDetails = {
  en: '<strong>When:</strong> {{{SESSION_DATE}}}<br><strong>Where:</strong> {{{SESSION_PLACE}}}{{{SESSION_COMMENTS}}}',
  nl: '<strong>Wanneer:</strong> {{{SESSION_DATE}}}<br><strong>Waar:</strong> {{{SESSION_PLACE}}}{{{SESSION_COMMENTS}}}',
  fr: '<strong>Quand :</strong> {{{SESSION_DATE}}}<br><strong>Où :</strong> {{{SESSION_PLACE}}}{{{SESSION_COMMENTS}}}',
} as const;

const calendarLink = {
  en: '<br><br><a href="{{{CALENDAR_URL}}}" style="color:#388E3C;text-decoration:underline;">Add to your calendar</a>',
  nl: '<br><br><a href="{{{CALENDAR_URL}}}" style="color:#388E3C;text-decoration:underline;">Zet in je agenda</a>',
  fr: '<br><br><a href="{{{CALENDAR_URL}}}" style="color:#388E3C;text-decoration:underline;">Ajouter à votre agenda</a>',
} as const;

const infosessionEnrollmentConfirmationVariables = {
  en: {
    SUBJECT: 'You are enrolled for the infosession',
    PREHEADER: 'The details of your Dégage infosession.',
    HEADER: 'Infosession',
    HEADING: 'See you at the infosession',
    BODY: `You are enrolled for the infosession {{{SESSION_TYPE}}}.<br><br>${infosessionDetails.en}${calendarLink.en}<br><br>Can't make it after all? Cancel your place in the app, so someone else can take it.`,
    BUTTON_TEXT: 'View my infosessions',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Je bent ingeschreven voor de infosessie',
    PREHEADER: 'De gegevens van je Dégage-infosessie.',
    HEADER: 'Infosessie',
    HEADING: 'Tot op de infosessie',
    BODY: `Je bent ingeschreven voor de infosessie {{{SESSION_TYPE}}}.<br><br>${infosessionDetails.nl}${calendarLink.nl}<br><br>Toch verhinderd? Schrijf je uit in de app, dan kan iemand anders je plaats innemen.`,
    BUTTON_TEXT: 'Bekijk mijn infosessies',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Vous êtes inscrit à la séance d'info",
    PREHEADER: "Les détails de votre séance d'info Dégage.",
    HEADER: "Séance d'info",
    HEADING: "À bientôt à la séance d'info",
    BODY: `Vous êtes inscrit à la séance d'info {{{SESSION_TYPE}}}.<br><br>${infosessionDetails.fr}${calendarLink.fr}<br><br>Finalement empêché ? Désinscrivez-vous dans l'application, pour libérer votre place.`,
    BUTTON_TEXT: "Voir mes séances d'info",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const infosessionReminderVariables = {
  en: {
    SUBJECT: 'Reminder: your infosession is tomorrow',
    PREHEADER: 'Your Dégage infosession starts soon.',
    HEADER: 'Infosession',
    HEADING: 'Your infosession is coming up',
    BODY: `A quick reminder of the infosession {{{SESSION_TYPE}}} you enrolled for.<br><br>${infosessionDetails.en}{{{CAR_HINT}}}${calendarLink.en}<br><br>Can't make it? Cancel your place in the app.`,
    BUTTON_TEXT: 'View my infosessions',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Herinnering: je infosessie is morgen',
    PREHEADER: 'Je Dégage-infosessie begint binnenkort.',
    HEADER: 'Infosessie',
    HEADING: 'Je infosessie komt eraan',
    BODY: `Een korte herinnering aan de infosessie {{{SESSION_TYPE}}} waarvoor je bent ingeschreven.<br><br>${infosessionDetails.nl}{{{CAR_HINT}}}${calendarLink.nl}<br><br>Toch verhinderd? Schrijf je uit in de app.`,
    BUTTON_TEXT: 'Bekijk mijn infosessies',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Rappel : votre séance d'info a lieu demain",
    PREHEADER: "Votre séance d'info Dégage commence bientôt.",
    HEADER: "Séance d'info",
    HEADING: "Votre séance d'info approche",
    BODY: `Un petit rappel de la séance d'info {{{SESSION_TYPE}}} à laquelle vous êtes inscrit.<br><br>${infosessionDetails.fr}{{{CAR_HINT}}}${calendarLink.fr}<br><br>Empêché ? Désinscrivez-vous dans l'application.`,
    BUTTON_TEXT: "Voir mes séances d'info",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const infosessionChangedVariables = {
  en: {
    SUBJECT: 'Your infosession has changed',
    PREHEADER: 'The time or place of your infosession changed.',
    HEADER: 'Infosession',
    HEADING: 'New details for your infosession',
    BODY: `The infosession {{{SESSION_TYPE}}} you enrolled for has changed. These are the new details:<br><br>${infosessionDetails.en}${calendarLink.en}<br><br>Doesn't this suit you anymore? Cancel your place in the app and pick another session.`,
    BUTTON_TEXT: 'View my infosessions',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Je infosessie is gewijzigd',
    PREHEADER: 'Het tijdstip of de plaats van je infosessie is gewijzigd.',
    HEADER: 'Infosessie',
    HEADING: 'Nieuwe gegevens voor je infosessie',
    BODY: `De infosessie {{{SESSION_TYPE}}} waarvoor je bent ingeschreven, is gewijzigd. Dit zijn de nieuwe gegevens:<br><br>${infosessionDetails.nl}${calendarLink.nl}<br><br>Past het niet meer? Schrijf je uit in de app en kies een andere sessie.`,
    BUTTON_TEXT: 'Bekijk mijn infosessies',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Votre séance d'info a changé",
    PREHEADER: "L'heure ou le lieu de votre séance d'info a changé.",
    HEADER: "Séance d'info",
    HEADING: "Nouveaux détails pour votre séance d'info",
    BODY: `La séance d'info {{{SESSION_TYPE}}} à laquelle vous êtes inscrit a changé. Voici les nouveaux détails :<br><br>${infosessionDetails.fr}${calendarLink.fr}<br><br>Cela ne vous convient plus ? Désinscrivez-vous dans l'application et choisissez une autre séance.`,
    BUTTON_TEXT: "Voir mes séances d'info",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const infosessionCancelledVariables = {
  en: {
    SUBJECT: 'Your infosession is cancelled',
    PREHEADER: 'Pick another infosession in the app.',
    HEADER: 'Infosession',
    HEADING: 'This infosession does not take place',
    BODY: 'Sorry: the infosession {{{SESSION_TYPE}}} of {{{SESSION_DATE}}} is cancelled. Your enrollment has been cancelled too.<br><br>Please pick another session in the app.',
    BUTTON_TEXT: 'Choose another session',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Je infosessie is geannuleerd',
    PREHEADER: 'Kies een andere infosessie in de app.',
    HEADER: 'Infosessie',
    HEADING: 'Deze infosessie gaat niet door',
    BODY: 'Sorry: de infosessie {{{SESSION_TYPE}}} van {{{SESSION_DATE}}} is geannuleerd. Je inschrijving is daarmee ook geannuleerd.<br><br>Kies een andere sessie in de app.',
    BUTTON_TEXT: 'Kies een andere sessie',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Votre séance d'info est annulée",
    PREHEADER: "Choisissez une autre séance d'info dans l'application.",
    HEADER: "Séance d'info",
    HEADING: "Cette séance d'info n'a pas lieu",
    BODY: "Désolé : la séance d'info {{{SESSION_TYPE}}} du {{{SESSION_DATE}}} est annulée. Votre inscription est donc annulée aussi.<br><br>Choisissez une autre séance dans l'application.",
    BUTTON_TEXT: 'Choisir une autre séance',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const infosessionOwnerAbsentVariables = {
  en: {
    SUBJECT: 'We missed you at the infosession for car owners',
    PREHEADER: 'Enroll for another session, or let us know.',
    HEADER: 'Infosession',
    HEADING: 'We missed you',
    BODY: "You enrolled for the infosession for car owners, but we didn't see you there. A pity, but it happens.<br><br>Would you like to follow another session? Enroll in the app.<br><br>No longer interested in sharing your car? Just reply to this email, so we stop sending you reminders.",
    BUTTON_TEXT: 'Enroll for another session',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Kind regards, the Dégage team',
  },
  nl: {
    SUBJECT: 'Afwezig op de infosessie voor auto-eigenaars',
    PREHEADER: 'Schrijf je in voor een nieuwe sessie, of laat het ons weten.',
    HEADER: 'Infosessie',
    HEADING: 'We zagen je niet',
    BODY: 'Je schreef je in voor de infosessie om auto-eigenaar te worden, maar we zagen je daar niet. Jammer, maar kan gebeuren.<br><br>Wil je graag een nieuwe sessie volgen? Schrijf je dan in via de app.<br><br>Heb je niet langer interesse in het delen van je wagen? Antwoord dan op deze e-mail, zodat we je geen nutteloze herinneringen blijven sturen.',
    BUTTON_TEXT: 'Schrijf je in voor een nieuwe sessie',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Met vriendelijke groet, het Dégage-team',
  },
  fr: {
    SUBJECT: "Absent à la séance d'info pour propriétaires",
    PREHEADER: 'Inscrivez-vous à une autre séance, ou dites-le-nous.',
    HEADER: "Séance d'info",
    HEADING: 'Nous ne vous avons pas vu',
    BODY: "Vous vous étiez inscrit à la séance d'info pour propriétaires de voiture, mais nous ne vous y avons pas vu. Dommage, mais cela arrive.<br><br>Vous souhaitez suivre une autre séance ? Inscrivez-vous dans l'application.<br><br>Vous n'êtes plus intéressé par le partage de votre voiture ? Répondez simplement à cet e-mail, pour ne plus recevoir de rappels.",
    BUTTON_TEXT: 'Choisir une autre séance',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: "Bien à vous, l'équipe Dégage",
  },
} as const;

const infosessionOwnerPresentNoCarVariables = {
  en: {
    SUBJECT: 'Thanks for coming: next, your car details',
    PREHEADER: 'Fill in your car details for a full simulation.',
    HEADER: 'Infosession',
    HEADING: 'Thanks for coming to the infosession',
    BODY: 'You attended the infosession for car owners. Do you have a car you would like to share? Fill in its details, and we will send you a full simulation so you can make an informed decision.<br><br>Did you just come out of interest, or do you have more questions? Reply to this email.',
    BUTTON_TEXT: 'Fill in my car details',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Kind regards, the Dégage team',
  },
  nl: {
    SUBJECT: 'Bedankt voor je komst: nu de gegevens van je wagen',
    PREHEADER: 'Vul de gegevens van je wagen in voor een volledige simulatie.',
    HEADER: 'Infosessie',
    HEADING: 'Bedankt voor je komst',
    BODY: 'Je was aanwezig op de infosessie voor auto-eigenaars. Heb je een concrete wagen die je wil delen? Vul dan de gegevens van je wagen in. Wij bezorgen je een volledige simulatie, zodat je een geïnformeerde beslissing kan maken.<br><br>Volgde je gewoon uit interesse, of heb je nog vragen? Antwoord dan op deze e-mail.',
    BUTTON_TEXT: 'Vul de gegevens van mijn wagen in',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Veel groeten, het Dégage-team',
  },
  fr: {
    SUBJECT: 'Merci de votre venue : maintenant, les données de votre voiture',
    PREHEADER: 'Complétez les données de votre voiture pour une simulation complète.',
    HEADER: "Séance d'info",
    HEADING: "Merci d'être venu",
    BODY: "Vous avez assisté à la séance d'info pour propriétaires de voiture. Vous avez une voiture que vous aimeriez partager ? Complétez ses données, et nous vous enverrons une simulation complète pour décider en connaissance de cause.<br><br>Vous êtes venu par simple intérêt, ou vous avez d'autres questions ? Répondez à cet e-mail.",
    BUTTON_TEXT: 'Compléter les données de ma voiture',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: "Bien à vous, l'équipe Dégage",
  },
} as const;

const infosessionMigrationNoticeVariables = {
  en: {
    SUBJECT: 'Your infosession enrollment has moved to the new app',
    PREHEADER: 'Your place is kept. Here is where to find it.',
    HEADER: 'Infosession',
    HEADING: 'Your enrollment has moved',
    BODY: `Infosessions are now managed in the new Dégage app instead of Degapp. Your enrollment has moved with it: you don't need to do anything.<br><br>You are enrolled for the infosession {{{SESSION_TYPE}}}.<br><br>${infosessionDetails.en}<br><br>Sign in to the app to see your infosession, add it to your calendar or cancel your place.`,
    BUTTON_TEXT: 'View my infosessions',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Je inschrijving voor de infosessie is verhuisd naar de nieuwe app',
    PREHEADER: 'Je plaats blijft behouden. Hier vind je ze terug.',
    HEADER: 'Infosessie',
    HEADING: 'Je inschrijving is verhuisd',
    BODY: `Infosessies worden voortaan beheerd in de nieuwe Dégage-app in plaats van in Degapp. Je inschrijving is mee verhuisd: je hoeft niets te doen.<br><br>Je bent ingeschreven voor de infosessie {{{SESSION_TYPE}}}.<br><br>${infosessionDetails.nl}<br><br>Meld je aan in de app om je infosessie te bekijken, ze in je agenda te zetten of je uit te schrijven.`,
    BUTTON_TEXT: 'Bekijk mijn infosessies',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Votre inscription à la séance d'info est passée dans la nouvelle application",
    PREHEADER: 'Votre place est conservée. Voici où la retrouver.',
    HEADER: "Séance d'info",
    HEADING: 'Votre inscription a déménagé',
    BODY: `Les séances d'info sont désormais gérées dans la nouvelle application Dégage au lieu de Degapp. Votre inscription a suivi : vous n'avez rien à faire.<br><br>Vous êtes inscrit à la séance d'info {{{SESSION_TYPE}}}.<br><br>${infosessionDetails.fr}<br><br>Connectez-vous à l'application pour voir votre séance, l'ajouter à votre agenda ou vous désinscrire.`,
    BUTTON_TEXT: "Voir mes séances d'info",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const infosessionHostMigrationNoticeVariables = {
  en: {
    SUBJECT: 'Your infosessions are now in the volunteer area',
    PREHEADER: 'Manage your infosessions in the new Dégage app.',
    HEADER: 'Volunteers',
    HEADING: 'Your infosessions have moved',
    BODY: 'Thank you for hosting infosessions! From now on you manage them in the volunteer area of the new Dégage app instead of Degapp: create sessions, see who enrolled, and mark who was present.<br><br>Your {{{UPCOMING_COUNT}}} upcoming session(s) and their enrollments have already moved.',
    BUTTON_TEXT: 'Open my infosessions',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.en,
    FOOTER: 'Questions? Reply to this email.',
  },
  nl: {
    SUBJECT: 'Je infosessies staan nu in de vrijwilligerszone',
    PREHEADER: 'Beheer je infosessies in de nieuwe Dégage-app.',
    HEADER: 'Vrijwilligers',
    HEADING: 'Je infosessies zijn verhuisd',
    BODY: 'Bedankt om infosessies te geven! Voortaan beheer je ze in de vrijwilligerszone van de nieuwe Dégage-app in plaats van in Degapp: sessies aanmaken, zien wie ingeschreven is en aanduiden wie aanwezig was.<br><br>Je {{{UPCOMING_COUNT}}} geplande sessie(s) en hun inschrijvingen zijn al mee verhuisd.',
    BUTTON_TEXT: 'Open mijn infosessies',
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.nl,
    FOOTER: 'Vragen? Antwoord op deze e-mail.',
  },
  fr: {
    SUBJECT: "Vos séances d'info sont maintenant dans l'espace bénévoles",
    PREHEADER: "Gérez vos séances d'info dans la nouvelle application Dégage.",
    HEADER: 'Bénévoles',
    HEADING: "Vos séances d'info ont déménagé",
    BODY: "Merci d'animer des séances d'info ! Désormais, vous les gérez dans l'espace bénévoles de la nouvelle application Dégage au lieu de Degapp : créer des séances, voir qui est inscrit et indiquer qui était présent.<br><br>Vos {{{UPCOMING_COUNT}}} séance(s) à venir et leurs inscriptions ont déjà suivi.",
    BUTTON_TEXT: "Ouvrir mes séances d'info",
    BUTTON_URL: '',
    FALLBACK_HINT: buttonFallback.fr,
    FOOTER: 'Des questions ? Répondez à cet e-mail.',
  },
} as const;

const templates = [
  { code: TemplatesEnum.VerificationEmail, designId: BUTTON_EMAIL_DESIGN_ALIAS, variables: verificationVariables },
  { code: TemplatesEnum.ResetPasswordEmail, designId: BUTTON_EMAIL_DESIGN_ALIAS, variables: resetPasswordVariables },
  { code: TemplatesEnum.SimulationResultsEmail, designId: SIMULATION_RESULTS_EMAIL_DESIGN_ALIAS, variables: simulationResultsVariables },
  {
    code: TemplatesEnum.SimulationResultsSupportEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: simulationResultsSupportVariables,
  },
  {
    code: TemplatesEnum.SimulationManualReviewEmail,
    designId: SIMULATION_MANUAL_REVIEW_EMAIL_DESIGN_ALIAS,
    variables: simulationManualReviewVariables,
  },
  {
    code: TemplatesEnum.SimulationManualReviewSupportEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: simulationManualReviewSupportVariables,
  },
  {
    code: TemplatesEnum.CarOnboardingPreparationNudgeEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: carOnboardingPreparationNudgeVariables,
  },
  {
    code: TemplatesEnum.CarOnboardingPinkFormUploadedNotificationEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: carOnboardingPinkFormUploadedNotificationVariables,
  },
  {
    code: TemplatesEnum.CarOnboardingCarValueCounterNotificationEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: carOnboardingCarValueCounterNotificationVariables,
  },
  {
    code: TemplatesEnum.CarOnboardingCreatedEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: carOnboardingCreatedVariables,
  },
  {
    code: TemplatesEnum.CarOnboardingCreatedNotificationEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: carOnboardingCreatedNotificationVariables,
  },
  {
    code: TemplatesEnum.InfosessionEnrollmentConfirmationEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: infosessionEnrollmentConfirmationVariables,
  },
  { code: TemplatesEnum.InfosessionReminderEmail, designId: BUTTON_EMAIL_DESIGN_ALIAS, variables: infosessionReminderVariables },
  { code: TemplatesEnum.InfosessionChangedEmail, designId: BUTTON_EMAIL_DESIGN_ALIAS, variables: infosessionChangedVariables },
  { code: TemplatesEnum.InfosessionCancelledEmail, designId: BUTTON_EMAIL_DESIGN_ALIAS, variables: infosessionCancelledVariables },
  { code: TemplatesEnum.InfosessionOwnerAbsentEmail, designId: BUTTON_EMAIL_DESIGN_ALIAS, variables: infosessionOwnerAbsentVariables },
  {
    code: TemplatesEnum.InfosessionOwnerPresentNoCarEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: infosessionOwnerPresentNoCarVariables,
  },
  {
    code: TemplatesEnum.InfosessionMigrationNoticeEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: infosessionMigrationNoticeVariables,
  },
  {
    code: TemplatesEnum.InfosessionHostMigrationNoticeEmail,
    designId: BUTTON_EMAIL_DESIGN_ALIAS,
    variables: infosessionHostMigrationNoticeVariables,
  },
] as const;

const locales = ['en', 'nl', 'fr'] as const;

const renameEyebrowToHeader = (variables: unknown): Record<string, string> | null => {
  if (!variables || typeof variables !== 'object' || Array.isArray(variables)) {
    return null;
  }
  const record = { ...(variables as Record<string, string>) };
  if (!('EYEBROW' in record)) {
    return null;
  }
  if (!('HEADER' in record) || record.HEADER === '') {
    record.HEADER = record.EYEBROW;
  }
  delete record.EYEBROW;
  return record;
};

export async function seedEmailTemplates(prisma: PrismaClient) {
  console.log('Seeding email templates...');

  for (const template of templates) {
    const existing = await prisma.emailTemplate.findUnique({
      where: { code: template.code },
      include: { translations: true },
    });
    if (existing) {
      for (const translation of existing.translations) {
        const renamed = renameEyebrowToHeader(translation.variables);
        if (!renamed) continue;
        await prisma.emailTemplateTranslation.update({
          where: { id: translation.id },
          data: { variables: renamed },
        });
      }
      console.log(`  Skipped existing: ${template.code}`);
      continue;
    }

    await prisma.emailTemplate.create({
      data: {
        code: template.code,
        designId: template.designId,
        translations: {
          createMany: {
            data: locales.map((locale) => ({
              locale,
              variables: template.variables[locale],
            })),
          },
        },
      },
    });
    console.log(`  Seeded: ${template.code}`);
  }

  console.log('Email template seeding complete.');
}
