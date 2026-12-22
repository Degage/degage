---
title: Infosessies
roles:
  - admin
---

# Infosessies

Elk nieuw lid volgt een infosessie voordat het een auto kan lenen of delen. Vrijwilligers (gastvrouwen en gastheren) plannen de sessies, leden
schrijven zich in na het aanmelden, en na de sessie duidt de gastvrouw of gastheer aan wie aanwezig was. Open **Infosessies** in het adminmenu
om alle sessies te bekijken en te beheren. Gastvrouwen en gastheren beheren hun eigen sessies onder **Mijn infosessies** in het
vrijwilligersgebied.

| Eigenschap                | Beschrijving                                                                                                                        |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Tijdstip                  | Wanneer de sessie begint, in Belgische tijd.                                                                                        |
| Type                      | Leners van auto of fiets, auto-eigenaars, of andere (met een korte beschrijving). Fietsdelen bestaat enkel nog voor oude sessies.   |
| Duur                      | Hoe lang de sessie duurt, gebruikt voor agenda-uitnodigingen. Meestal 90 minuten.                                                   |
| Maximum aantal deelnemers | Hoeveel mensen zich kunnen inschrijven. Laat leeg voor onbeperkt.                                                                   |
| Wijk                      | De wijk die leden zien wanneer ze een sessie kiezen.                                                                                |
| Gastvrouw / gastheer      | De vrijwilliger die de sessie geeft. Alleen beheerders kunnen iemand anders kiezen.                                                 |
| Opmerkingen               | Praktische info voor wie ingeschreven is, zoals hoe je de plek vindt.                                                               |
| Online                    | De sessie gaat online door. Wie ingeschreven is, krijgt de link naar de vergadering in plaats van een adres.                        |
| Adres                     | Straat, nummer, postcode, stad en land. Alleen wie ingeschreven is, de gastvrouw of gastheer en de beheerders zien het.             |
| Inschrijvingen            | Aantal ingeschreven personen, en het maximum als er een is.                                                                         |
| Status                    | Gepland, geannuleerd, of afgerond zodra de aanwezigheden afgesloten zijn. Een voorbije, nog geplande sessie wacht op aanwezigheden. |

## Wat automatisch gebeurt

- **Inschrijven** stuurt een bevestiging met het adres of de link en een agendalink. Een lid kan voor één geplande sessie per type ingeschreven
  zijn: inschrijven voor een andere sessie van hetzelfde type verplaatst de plaats.
- **Een dag op voorhand** krijgen ingeschrevenen een herinnering. Auto-eigenaars die hun autofiche nog niet invulden, worden gevraagd dat te
  doen.
- **Wijzigen** van tijdstip of plaats mailt iedereen die ingeschreven is. **Annuleren** van een sessie mailt hen ook en geeft hun plaats vrij.
- **Aanwezigheden**: vanaf het begin van de sessie duidt de gastvrouw of gastheer iedereen aanwezig of afwezig aan, en sluit daarna de
  aanwezigheden af. Wie nog niet aangeduid is, wordt afwezig gezet.
- **Na een sessie voor auto-eigenaars** krijgen afwezigen de mail "we zagen je niet", en aanwezigen zonder autofiche een mail met de vraag om
  die in te vullen.
- **Wagenonboarding**: aanwezig zijn op een sessie voor auto-eigenaars rondt de infosessiestap van de wagenonboarding af. Beheerders kunnen de
  stap nog altijd met de hand bevestigen.
- Een sessie kan je alleen verwijderen als er nooit iemand ingeschreven was. Annuleer ze anders.

## Mensen in een sessie

Op de pagina van een sessie zie je iedereen die ingeschreven is, met de aanwezigheid. Bij sessies voor auto-eigenaars zie je ook of iemand een
wagenonboarding begon en de autofiche invulde. Je kan:

- een persoon toevoegen (als beheerder ook aan een voorbije sessie, om de geschiedenis aan te vullen);
- de aanwezigheid aanduiden en een notitie toevoegen die alleen de gastvrouw of gastheer en de beheerders zien;
- iemand uitschrijven.

De pagina van een gebruiker in de adminzone toont elke infosessie waarvoor die persoon ingeschreven was, met de uitkomst.

## Overschakelen vanuit Degapp

Infosessies verhuizen in één keer van Degapp naar deze app. Volg deze stappen op de dag van de overschakeling.

1. **Vooraf**:
   - Probeer de hele overschakeling eerst uit op de staging-app.
   - Laat de gastvrouwen en gastheren weten dat ze hun sessies voortaan in het vrijwilligersgebied beheren. Geef hen de rol **Infosession
     host**.
   - Laat de goedkeurders van lidmaatschappen weten dat ze de aanwezigheid nu op de pagina van de gebruiker hier opzoeken.
   - Zorg dat de nieuwe tekst voor de website klaar is.
2. **Zet de infosessiepagina's in Degapp uit.** De rest van Degapp blijft online. Controleer dat je je daar niet meer kan inschrijven.
3. **Importeer** de infosessies uit Degapp. Het importteam doet dit en bezorgt je een verslag. Wacht daarop.
4. **Rond de import af**: open op de pagina **Infosessies** het menu **Meer** en klik op **Import afronden**. Lees eerst de controle, klik dan
   op **Echt uitvoeren**. Dit koppelt wagenonboardings aan hun sessie en mailt iedereen met een geplande inschrijving. Vink het vakje aan om ook
   de gastvrouwen en gastheren te mailen. Je kan dit opnieuw uitvoeren: wie de mail al kreeg, wordt overgeslagen, maar gastvrouwen en gastheren
   krijgen hem opnieuw als het vakje aangevinkt is.
5. **Zet** de feature flag "native-infosessions" aan onder **Feature flags**, en publiceer daarna de tekst op de website.
6. **Eerste week**:
   - Kijk op het tabblad **Aanwezigheden nodig** naar voorbije sessies die nog op hun aanwezigheden wachten.
   - Volg mails op die niet aankwamen.
