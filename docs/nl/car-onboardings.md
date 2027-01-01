---
title: Onboardings
roles:
  - admin
---

# Onboardings

Auto-onboarding is een meerstappenproces waarbij voertuig- en gebruikersgegevens worden verzameld voordat een auto volledig op het platform kan
aansluiten.

## Voorbereiding

Tijdens de voorbereiding verzamelt het systeem contactgegevens en voertuigkenmerken in aparte stappen. Een voorbereidingsstatus houdt bij of de
vereiste invoer compleet is en of verdere wijzigingen nog zijn toegestaan.

Admins beheren de voorbereiding in de adminzone onder **Onboardings** (lijst en detail met tabbladen: eigenaar, gebruikersinfo, wageninfo,
verzekering, pechverhelping, waarde, startdatum autodelen, afronden). Na de voorbereiding staat een tweede menu **De instap** voor latere
stappen.

Wanneer een wagenonboarding wordt aangemaakt, krijgt operations een e-mail met een link ernaar in de adminzone. Als er bij het aanmaken al een
eigenaar is, krijgt die ook een welkomstmail met een link om de publieke onboarding voort te zetten. Dezelfde welkomstmail gaat uit wanneer een
admin later voor het eerst een eigenaar toewijst.

Op de lijst zoekt de zoekfunctie ook op naam en e-mail van de eigenaar. Je kunt de lijst ook filteren op eigenaar.

### Eigenaar

Wijst de eigenaar van de auto-onboarding toe en toont of die het legacy Dégage-account (Play connector) heeft gekoppeld.

Deze stap is compleet wanneer de eigenaar een Play connector-record heeft geconfigureerd.

### Infosessie

De eigenaar schrijft zich in voor een komende Degapp-infosessie voor auto-eigenaars in de publieke onboardingflow. Alleen eigenaarsessies worden
getoond.

| Status       | Betekenis                                                                     |
| ------------ | ----------------------------------------------------------------------------- |
| Todo         | De eigenaar is nog niet ingeschreven voor een infosessie.                     |
| Ingeschreven | De eigenaar is ingeschreven; wacht op bevestiging van aanwezigheid.           |
| Compleet     | Een beheerder heeft bevestigd dat de eigenaar de infosessie heeft bijgewoond. |

De eigenaar kan slechts in één sessie tegelijk ingeschreven zijn. Om een andere sessie te kiezen, moet hij zich eerst uitschrijven.

Eigenaarsinfo, wageninfo en bestaande verzekering blijven beschikbaar voordat de eigenaar een Degapp-account koppelt. Inschrijven ontgrendelt de
latere voorbereidingsstappen: pechverhelpingsplan, waarde van de auto, en naam en startdatum zodra de verzekering compleet is. Bevestiging van
aanwezigheid door een beheerder is nog steeds vereist voordat de infosessiestap als voltooid wordt gemarkeerd en de voorbereiding kan worden
afgerond.

Deze stap is compleet wanneer de infosessiestatus **Compleet** is.

### Eigenaarsinfo

Verzamelt de contactgegevens van de eigenaar: straat, huisnummer, gemeente en telefoon.

Deze stap is compleet wanneer straat, huisnummer, gemeente en telefoon zijn ingevuld.

### Wageninfo

Verzamelt voertuigkenmerken: merk, brandstoftype, voertuigtype (of vrije tekst), kilometerstand, zitplaatsen, datum eerste inschrijving,
bestelwagen, aangekochte wagen, nieuwe wagen, aankoopprijs, afschrijving per km, scans van het inschrijvingsbewijs (voor- en achterzijde),
keuringsbewijs, roze formulier en aankoopbewijs.

Geüploade documentfoto's worden automatisch gecontroleerd voordat ze worden opgeslagen. Als een foto onduidelijk is of niet overeenkomt met het
verwachte documenttype, wordt de upload geweigerd en wordt de gebruiker gevraagd een duidelijke foto te uploaden. De voorzijde van het
inschrijvingsbewijs kan ook VIN, nummerplaat en datum eerste inschrijving invullen wanneer die velden nog leeg zijn.

Wanneer de eigenaar een roze formulier uploadt of vervangt, krijgt operations een e-mail met een link naar de onboarding. Uploads door een admin
sturen die e-mail niet.

Deze stap is compleet wanneer merk, brandstoftype en voertuigtype zijn ingesteld, en alle vereiste documenten voor de voertuigsituatie zijn
geüpload: voor- en achterkant van het inschrijvingsbewijs wanneer de wagen niet gekocht is; keuringsattest bovendien wanneer de wagen ouder is
dan vier jaar; roze formulier wanneer de wagen gekocht is en niet nieuw; aankoopbewijs wanneer de wagen gekocht is en nieuw. De aankoopprijs
inclusief btw moet zichtbaar zijn op het aankoopbewijs.

### Verzekering

Legt vast of de wagen al een verzekeringscontract heeft en, indien van toepassing, de huidige verzekeringsmaatschappij en startdatum van het
contract.

| Eigenschap                 | Beschrijving                                                                                                                             |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Heeft verzekeringscontract | Of de eigenaar al een verzekeringscontract heeft voor deze wagen.                                                                        |
| Verzekeraar                | Huidige verzekeringsmaatschappij (zichtbaar wanneer heeft verzekeringscontract aan staat).                                               |
| Start verzekeringscontract | Datum waarop het huidige verzekeringscontract is gestart (wanneer heeft verzekeringscontract aan staat). Kan niet in de toekomst liggen. |

| Status              | Betekenis                                                                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| Niet van toepassing | De wagen heeft geen bestaand verzekeringscontract om vast te leggen; verzekeringsvelden zijn niet verplicht. |
| Todo                | Heeft verzekeringscontract staat aan; verzekeringsgegevens kunnen later worden ingevuld.                     |
| Klaar               | Heeft verzekeringscontract staat aan en verzekeringsgegevens zijn ingevuld.                                  |

Het systeem zet de verzekeringsstatus automatisch bij opslaan. Wanneer **Heeft verzekeringscontract** uit staat, wordt de status **Niet van
toepassing** en worden verzekeringsvelden gewist.

De eigenaar kan verzekeringsgegevens bijwerken via een gedeeltelijke update zolang de status **Todo** is. Verzekeringsgegevens hoeven niet in
dezelfde indiening als het vlagveld.

Deze stap is compleet wanneer de verzekeringsstatus niet **Todo** is.

### Pechverhelpingsplan

Legt vast of de wagen al pechverhelping heeft. De eigenaar moet één van twee antwoorden kiezen. De vraag start leeg, zodat geen van beide
antwoorden wordt aangenomen. Een nieuw aangekochte wagen gebruikt dezelfde keuze. Een gewenst plan kiezen uit de catalogus is momenteel niet
verplicht.

| Eigenschap                             | Beschrijving                                                                                                                                                |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Heeft bestaand pechverhelpingsplan     | Verplichte keuze: de eigenaar heeft pechverhelping voor deze wagen, of heeft die nog niet. Start leeg. Een nieuw aangekochte wagen gebruikt dezelfde keuze. |
| Naam bestaand pechverhelpingsplan      | Naam van het huidige pechverhelpingsplan. Verplicht wanneer de eigenaar pechverhelping heeft. Anders verborgen.                                             |
| Einddatum bestaand pechverhelpingsplan | Einddatum van het huidige pechverhelpingsplan. Verplicht wanneer de eigenaar pechverhelping heeft. Anders verborgen.                                        |

| Status | Betekenis                                                                                                                                        |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Todo   | Nog geen keuze, of de eigenaar heeft pechverhelping maar de naam of einddatum van het plan ontbreekt.                                            |
| Klaar  | De eigenaar heeft nog geen pechverhelping, of heeft die wel en zowel de naam als de einddatum zijn ingevuld. Een gewenst plan is niet verplicht. |

Het systeem zet de status automatisch bij opslaan. Wanneer de eigenaar nog geen pechverhelping heeft, worden de naam en einddatum van het
bestaande plan gewist.

De eigenaar kan pechverhelpingsgegevens bijwerken via een gedeeltelijke update zolang de status **Todo** is.

Deze stap is compleet wanneer de pechverhelpingsstatus niet **Todo** is.

### Waarde van de auto

Onderhandelt over de geschatte huidige waarde van het voertuig tussen admin en eigenaar.

| Status   | Betekenis                                                                      |
| -------- | ------------------------------------------------------------------------------ |
| Todo     | Startstatus; wachten op een waarde-voorstel van de admin.                      |
| Proposal | Admin stelde een waarde voor; eigenaar kan tegenvoorstel doen of akkoord gaan. |
| Counter  | Eigenaar diende een tegenvoorstel in; wachten op admin-reactie.                |
| Resolved | Eigenaar ging akkoord; het waarde-proces is afgerond.                          |

Wijzigt een admin de waarde terwijl de status **Todo** of **Counter** is, dan gaat de status automatisch naar **Proposal**.

De eigenaar kan een tegenvoorstel (waarde en optioneel bericht) indienen wanneer de status **Proposal** is; de status wordt dan **Counter**. De
eigenaar kan akkoord gaan wanneer de status **Proposal** is; de status wordt dan **Resolved**.

Wanneer de eigenaar een tegenvoorstel indient, krijgt operations een e-mail met de voorgestelde waarde, het tegenvoorstel, het bericht van de
eigenaar en een link naar de onboarding. Wijzigingen door een admin sturen die e-mail niet.

Admins kunnen het akkoord overschrijven op het tabblad waarde wanneer de eigenaar expliciet buiten de normale app-flow akkoord is gegaan.

Deze stap is compleet wanneer de waarde-status **Resolved** is.

### Naam van de wagen en startdatum autodelen

Kiest een unieke naam voor de wagen en wanneer die beschikbaar wordt voor autodelen. De naam telt tussen de 3 en de 13 karakters, bevat alleen
letters en cijfers (geen speciale tekens of streepjes) en mag nog niet bestaan in het legacy Play-wagenpark of bij een andere auto-onboarding.
De startdatum is altijd de eerste van de maand. De vroegst toegelaten maand hangt af van de verzekeringsgegevens. Zonder bestaand
verzekeringscontract is de vroegste maand de eerste van deze of volgende maand (de huidige maand alleen op de 1ste). Verzekeraars met directe
start slaan de gebruikelijke wachttijd over, met dezelfde vroegste maand. De laatst toegelaten maand is 18 maanden vanaf vandaag. Een al
opgeslagen datum (ook door een admin) blijft staan tot verzekeringsgegevens die de vroegste datum beïnvloeden wijzigen. Admins mogen de huidige
maand nog instellen nadat die al begonnen is.

| Eigenschap        | Beschrijving                                                        |
| ----------------- | ------------------------------------------------------------------- |
| Naam van de wagen | Unieke naam voor de wagen (3–13 tekens, alleen letters en cijfers). |
| Startdatum delen  | Eerste dag van de maand waarop autodelen gepland is te starten.     |

Deze stap ontgrendelt pas nadat de verzekeringsstap compleet is. Wijzigingen aan verzekeringsgegevens die de vroegste datum beïnvloeden wissen
de gekozen startdatum, zodat de eigenaar opnieuw moet kiezen.

Deze stap is compleet wanneer een geldige wagennaam en een startdatum zijn ingesteld.

### Autostickers

De eigenaar kan extra stickerontwerpen uit de catalogus kiezen tijdens de publieke onboarding-flow. Extra stickers zijn optioneel.
Altijd-inbegrepen stickers worden vooraf geselecteerd getoond en kunnen niet worden verwijderd; ze worden niet opgeslagen op het
onboarding-record. Dit is de laatste voorbereidingsstap.

| Eigenschap   | Beschrijving                                                        |
| ------------ | ------------------------------------------------------------------- |
| Autostickers | Extra stickerontwerpen geselecteerd en opgeslagen door de eigenaar. |

Deze stap is altijd compleet; extra stickers zijn optioneel.

### Afronden

Wanneer Play connector, infosessie, gebruikersinfo, wageninfo, verzekering, pechverhelping, waarde, startdatum, autostickers en bevestiging door
de eigenaar allemaal compleet zijn, zet het systeem de voorbereidingsstatus automatisch op **Klaar** bij opslaan. Een admin kan daarna de
auto-onboarding vergrendelen op het tabblad **Afronden**.

De eigenaar kan de voorbereiding bevestigen zodra de andere stappen klaar zijn, ook als de infosessie alleen **Ingeschreven** is (nog niet door
een admin bevestigd). Na bevestiging worden de voorbereidingsgegevens alleen-lezen voor de eigenaar. De status wordt pas **Klaar** wanneer die
bevestiging er is én de infosessie **Compleet** is (samen met de overige vereisten).

| Status      | Betekenis                                                                                                                                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Open        | Onboarding is bezig; voorbereidingsstappen (inclusief bevestiging door de eigenaar) zijn nog niet allemaal compleet.                                                                                                                     |
| Klaar       | Play connector, infosessie (Compleet), gebruikersinfo, wageninfo, verzekering (niet Todo), waarde (Opgelost), startdatum, autostickers en bevestiging door de eigenaar zijn compleet. Het systeem zet dit automatisch.                   |
| Vergrendeld | Geen verdere gebruikerswijzigingen toegestaan. Admins kunnen het volledige record nog wel aanpassen. Vergrendelen via **Voorbereiding vergrendelen** op **Afronden** wanneer **Klaar**; ontgrendelen via **Voorbereiding ontgrendelen**. |

Wanneer de voorbereiding **Vergrendeld** is, of nadat de eigenaar heeft bevestigd, kunnen gebruikers gebruikersinfo, wageninfo, verzekering en
waarde niet meer bijwerken. Admins kunnen de bevestiging van de eigenaar wissen op **Afronden** wanneer de voorbereiding niet vergrendeld is.

Als de voorbereiding nog **Open** is en de eigenaar nog niet heeft bevestigd, kan een herinneringsmail worden verstuurd. Admins versturen die
vanaf het onboardingdetail. Dezelfde herinnering gaat ook automatisch uit wanneer er nog geen herinnering is verstuurd, of de laatste meer dan
zeven dagen geleden is.

## De instap

Na de voorbereiding beheren admins de instap zelf in een tweede menu.

### Contract

Via het tabblad **Contract** start een admin het eigenaarscontract (zelfde flow als bij Contracten: concept van type car-onboarding aanmaken en
via Documenso versturen). Zolang het contract verzonden is, kan de admin de handtekening opnieuw versturen. Als het getekend is, kan de
opgeslagen pdf vanaf dit tabblad of via Contracten worden geopend.

Op de publieke onboarding ziet de eigenaar, zodra de voorbereiding vergrendeld is en het contract is verstuurd, **Teken je eigenaarscontract**
onder **De overstap**. Tot iedereen getekend heeft, ziet de eigenaar dat de handtekening nog openstaat (via de e-mail-ondertekenlink). Na
ondertekening kan de eigenaar de pdf downloaden.

Het ondertekenen van het contract wijzigt **geen** statusveld van de auto-onboarding. Alleen het gekoppelde contract wordt `signed`; de publieke
stap ontgrendelt de download op basis van die contractstatus.

### Administratieve afhandeling

Dat menu heeft ook een tabblad **Administratieve afhandeling** waar admins de **Autofiche** (het wagenrecord in Play) en de **Google Sheet**-rij
kunnen synchroniseren. Autofiche-synchronisatie is niet beschikbaar tot de eigenaar het Play-account heeft gekoppeld. Als de voorbereiding nog
niet vergrendeld is, vraagt de admin eerst bevestiging voor elke sync.

## Record aanmaken

| Scenario         | Wie mag aanmaken         | Body                                                                                                  |
| ---------------- | ------------------------ | ----------------------------------------------------------------------------------------------------- |
| Vanuit simulatie | Elke ingelogde gebruiker | `{ "simulation": { "id": "<uuid>" } }` — wagengegevens worden gekopieerd; de aanroeper wordt eigenaar |
| Lege shell       | Alleen admin             | `{}` — record met standaardwaarden, zonder gekoppelde simulatie                                       |

## Eigenschappen

| Eigenschap                             | Beschrijving                                                                                                                        |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Straat                                 | Straatadres van de gebruiker.                                                                                                       |
| Huisnummer                             | Huisnummer van de gebruiker.                                                                                                        |
| Gemeente                               | Gemeente van de gebruiker (postcode en plaats).                                                                                     |
| Telefoon                               | Telefoonnummer van de gebruiker.                                                                                                    |
| Merk                                   | Voertuigmerk.                                                                                                                       |
| Brandstoftype                          | Brandstoftype van het voertuig.                                                                                                     |
| Voertuigtype                           | Voertuigmodel/type uit de catalogus.                                                                                                |
| Voertuigtype (overig)                  | Vrije tekst wanneer geen catalogusitem van toepassing is.                                                                           |
| Aangekochte wagen                      | Of het voertuig is aangekocht.                                                                                                      |
| Aankoopprijs                           | Aankoopprijs van het voertuig.                                                                                                      |
| Inschrijvingsbewijs voorzijde          | Scan of foto van de voorzijde van het inschrijvingsbewijs.                                                                          |
| Inschrijvingsbewijs achterzijde        | Scan of foto van de achterzijde van het inschrijvingsbewijs.                                                                        |
| Keuringsbewijs                         | Geldig keuringsrapport (verplicht voor wagens ouder dan 4 jaar).                                                                    |
| Roze formulier                         | Overdrachtsformulier (roze formulier) voor aangekochte tweedehandswagens.                                                           |
| Aankoopbewijs                          | Factuur of aankoopdocument voor nieuwe aangekochte wagens. De aankoopprijs inclusief btw moet zichtbaar zijn.                       |
| Prijs op aankoopbewijs                 | Aankoopbedrag inclusief btw, gelezen van het aankoopbewijs.                                                                         |
| Waarde van de wagen                    | Geschatte huidige waarde van het voertuig (voorgesteld door admin).                                                                 |
| Tegenvoorstel                          | Alternatieve waarde voorgesteld door de eigenaar.                                                                                   |
| Tegenvoorstel bericht                  | Optionele toelichting bij het tegenvoorstel.                                                                                        |
| Waarde-status                          | Voortgang van het waarde-onderhandelingsproces.                                                                                     |
| Verzekeraar                            | Huidige verzekeringsmaatschappij van het voertuig.                                                                                  |
| Verzekeringscontract gestart           | Datum waarop het verzekeringscontract startte.                                                                                      |
| Tariefverhoging aangekondigd           | Of de verzekeraar een premieverhoging heeft aangekondigd (getoond wanneer het contract minder dan een jaar geleden startte).        |
| Verzekeringsstatus                     | Voortgang van het verzekeringsproces.                                                                                               |
| Naam bestaand pechverhelpingsplan      | Naam van het huidige pechverhelpingsplan, wanneer de eigenaar al pechverhelping heeft.                                              |
| Afschrijving per km                    | Geschatte afschrijvingskost per gereden kilometer.                                                                                  |
| Nieuwe wagen                           | Of het voertuig nieuw is.                                                                                                           |
| Kilometerstand                         | Huidige kilometerstand.                                                                                                             |
| Eerste inschrijving                    | Datum van eerste inschrijving.                                                                                                      |
| Zitplaatsen                            | Aantal zitplaatsen.                                                                                                                 |
| Bestelwagen                            | Of het voertuig als bestelwagen wordt geclassificeerd.                                                                              |
| Eigenaar                               | Platformgebruiker die dit onboardingrecord bezit (optioneel voorlopig).                                                             |
| Eigenaar Play connector                | Of de eigenaar een Play connector-account heeft gekoppeld (Ja/Nee).                                                                 |
| Infosessie datum                       | Geplande datum van de ingeschreven infosessie.                                                                                      |
| Infosessie PC-id                       | Play connector-identificatie van de ingeschreven infosessie.                                                                        |
| Autofiche                              | Play-identificatie van de gesynchroniseerde autofiche. Admins synchroniseren die vanuit Administratieve afhandeling.                |
| Google Sheet-rij                       | Rijnummer in de Google Spreadsheet voor auto-onboarding. Admins synchroniseren die vanuit Administratieve afhandeling.              |
| Infosessiestatus                       | Voortgang van het infosessie-proces.                                                                                                |
| Simulatie                              | Gekoppelde simulatie-run, indien aanwezig.                                                                                          |
| Voorbereiding bevestigd op             | Datum en tijd waarop de eigenaar de voorbereidingsgegevens bevestigde.                                                              |
| Laatste herinneringsmail voorbereiding | Datum en tijd van de laatste herinneringsmail die de eigenaar vraagt de voorbereiding af te ronden.                                 |
| Voorbereiding                          | Discrete voortgang van de voorbereidingsstappen; elk blok heeft een kleur per status, toont de stapnaam bij hover en opent die tab. |
| Voorbereidingsstatus                   | Volgt de voortgang: Open, Klaar of Vergrendeld.                                                                                     |
