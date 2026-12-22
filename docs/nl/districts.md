---
title: Wijken
roles:
  - admin
---

# Wijken

Wijken zijn de buurten waarin Dégage actief is, zoals "Gent - Binnenstad" of "Mechelen". Elke wijk kan bij een hub horen en een wijkantenne
hebben: de vrijwilliger die het aanspreekpunt is voor die wijk.

| Eigenschap   | Beschrijving                                                                                    |
| ------------ | ----------------------------------------------------------------------------------------------- |
| Naam         | Naam die leden zien wanneer ze een wijk kiezen.                                                 |
| Hub          | De hub waartoe deze wijk behoort. Optioneel.                                                    |
| Wijkantenne  | De vrijwilliger die het aanspreekpunt is voor deze wijk. Optioneel.                             |
| E-mail       | Contactadres van de wijk. Optioneel.                                                            |
| Beschrijving | Vrije beschrijving van de wijk. Optioneel.                                                      |
| Legacy-ID    | ID van de wijk in de oude app, ingevuld door de import. Zichtbaar in de lijst, niet bewerkbaar. |

Heeft een wijk een legacy-ID, dan toont de bewerkpagina een knop **Degapp** die de wijk opent in de oude app.

Als een hub of gebruiker verwijderd wordt, blijft de wijk bestaan: de hub of wijkantenne wordt gewoon leeggemaakt.

Een wijk die door een infosessie gebruikt wordt, kan je niet verwijderen. Zet die infosessies eerst in een andere wijk.

## Export

Gebruik **Meer → Exporteren** om de huidige gefilterde/gesorteerde lijst te downloaden als CSV of JSON.

## Import

Gebruik **Meer → Importeren** om een JSON-bestand te uploaden dat eerder via Exporteren is gedownload. Records met een id worden bijgewerkt;
records zonder id worden toegevoegd. Elke rij toont zijn eigen status, en één fout stopt de andere rijen niet.
