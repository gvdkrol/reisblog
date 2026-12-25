# Rondjewereld-design

Alles speelt zich af in een vertrekhal. De bezoeker ziet zwarte vertrekborden en gele wegwijzers, en krijgt een crème ticket in de hand om te lezen. Borden wijzen de weg, papier vertelt het verhaal.

## Drie regels vooraf

1. **Zwart is de hal, geel wijst de weg, papier is om te lezen.** Zet pagina's op `bg`, acties en actieve keuzes in `sign`, en lange tekst op `paper`.
2. **Hoeken zijn recht.** Borden, knoppen, velden en filters krijgen `radius-0`. Alleen kaarten en vensters (`radius`), tickets (`radius-10`) en pins (rond) wijken af.
3. **Drie letters, elk met één taak.** Barlow Condensed in kapitalen voor alles wat een bord is, Barlow om te lezen, Chivo Mono voor datums, getallen en klapletters.

## Zo schrijf je

- Nederlands, je en jij, korte zinnen. De reizigers zeggen "we".
- Speel met de vertrekhal waar je iets doet: Inchecken, Ticket aanvragen, Vertrekhal, Gate open, Instappen. Leg het meteen gewoon uit in de regel eronder: "Ik heb al toegang · naar de reizen".
- In de verhalen zelf geen luchthavengrappen. Schrijf wat er gebeurde.
- Eén droge zin mag: "De vluchten zijn allang geland, de verhalen staan klaar aan de gate."
- Kapitalen komen uit de stijl (`text-transform`), typ gewoon "Namibië 2013".
- Een middenpunt scheidt gegevens: "Dag 15 · do 7 november". Getallen en datums Nederlands: 3.277 km, 24 oktober – 10 november 2013, 1u 10m.
- Geen emoji in nieuwe schermen; gebruik de pictogrammen.

## Kleur

- `sign` is één kleur geel met drie taken: de hoofdactie, wat nu gekozen is, en de streep van 2px boven een bord. Is alles geel, dan wijst niets meer de weg.
- Op geel staat altijd `sign-ink`, nooit wit.
- Tekst: `text` voor lezen, `muted` voor bijschriften, `faint` alleen voor tellers en placeholders (te licht om op te vertrouwen).
- Gekleurde tekst is `accent`: geel op zwart, donker oker op papier. Zet geen `sign` als tekst op papier.
- `green` betekent "nu instappen" of "gelukt", `error` een fout. Zet er altijd een woord bij.
- De kleuren `stop-…` horen alleen bij het label van een stoptype op papier. Op de kaart zijn alle stops geel en zegt het pictogram wat het is.

## Twee thema's

- **Bord** (donker) is de standaard. **Papier** is voor een vlak binnen de pagina: verhaalpaneel, instapkaart, ticketbalie.
- Zet `data-theme="papier"` op het element; `text`, `muted`, `line`, `accent` en `focus` kloppen dan vanzelf. Een zwart bord binnen papier krijgt `data-theme="bord"`.
- Een hele pagina op papier kan, maar dat doet rondjewereld.nl zelf niet.

## Letters

- Titels: `rw-titel` voor de pagina, `rw-kop` voor een stop, `rw-kaarttitel` op een kaart. Altijd kapitalen en strak op elkaar.
- Labels: `rw-label`, klein en ruim gespatieerd. Niet voor zinnen.
- Verhalen: `rw-verhaal` met regelhoogte 1,7.
- Datums, afstanden en aantallen: `rw-datum`. Kerncijfers: `rw-cijfer`.

## Indeling

- Inhoud tot `page` (1180px), met zijmarges van `gutter-min` tot `gutter-max`.
- De startpagina is één derde tekst links en twee derde foto rechts; onder 900px komt alles onder elkaar.
- Reiskaarten staan vier naast elkaar, met 18px ertussen. Knoppen en filters staan dicht op elkaar: 6 tot 10px.
- Een bord heeft een rand van 1px `line`, een gele streep van 2px en `shadow-lg` naar rechtsonder.
- Gestippeld betekent scheuren: de lijn van een ticket en de grens tussen twee verhalen.

## Beeld

- Eigen reisfoto's, liggend, zonder filter: landschap en licht voorop. Bijsnijden op 3:2 (kaart), 4:3 (raster) of 16:9 (pop-up).
- Een grote foto ligt in een lijst (`shadow-frame`), met plek en jaartal rechtsonder.
- Kaarten: donker voor het overzicht van alle reizen.

## Beweging

- Hover is klein: een pijl of knop schuift 4px, een kaart komt 3px omhoog, geel wordt `sign-hover`.
- Eén ding mag echt bewegen: klapletters, de rijdende camper, een langzaam zoomende foto of de pulserende stop. Niet alles tegelijk.
- Vraagt de bezoeker om minder beweging, dan staat alles stil. Dat zit in de stylesheet.
- Toetsenbordfocus: rand van 2px in `focus`, 3px van het element.

## Pictogrammen

- Negentien eigen pictogrammen, gevuld, op een raster van 24: van `camper-side` en `plane` tot `tourist-sight`. Zet ze als inline SVG neer, dan volgen ze de tekstkleur; `Rondjewereld.icon('camper-side')` geeft de code.
- Vaste vorm: geel pictogram in een zwart vakje op een geel bord, of zwart op geel in een pin.
- De camper kijkt naar links; laat hem in beweging naar rechts rijden (gespiegeld).
- Pijlen zijn gewone tekens: → verder, ← terug, ↗ naar een andere site.

## Gebruiken in een project

1. Kopieer deze map en zet in de `<head>`: `<link rel="stylesheet" href="rondjewereld-design/rondjewereld-design.css">`. De letters zitten erbij.
2. Zet `class="rw"` op de `<body>`.
3. Kopieer de HTML van een onderdeel uit `voorbeeld.html`; de klassen beginnen allemaal met `rw-`.
4. Alleen nodig voor klapletters en pictogrammen uit code: laad `rondjewereld-design.js` en roep `Rondjewereld.init()` aan.

Kleuren, maten en hoeken staan bovenin de stylesheet als variabelen; pas ze daar aan. `tokens.json` bevat dezelfde waarden met uitleg.
