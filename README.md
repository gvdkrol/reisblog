# Reisblog

Statische reisblog-site: een overzicht van reizen, en per reis een kaart met de route over de weg. Klik op een stop om rechts het verhaal en de foto's te lezen.

## Bedieningsapp

Dubbelklik op de snelkoppeling **Reisblog** op het bureaublad of in het Startmenu. Er verschijnt een wereldbol-icoon rechtsonder bij de klok (systeemvak), zonder zwart venster. Klik erop voor het menu:

- **Dev-omgeving starten/stoppen** (haalt eerst online wijzigingen op)
- **Editor** en **site (lokaal)** openen, de **bedieningspagina** (dubbelklik op het icoon) en de live site
- de git-status (aantal gewijzigde bestanden, niet-gepushte commits)
- **Committen en pushen…**: vraagt een omschrijving, bouwt eerst, en pusht dan
- **Afsluiten**: stopt de dev-omgeving en de bedieningsapp

Het icoon is grijs als de dev-omgeving uit staat, oranje als die draait en geel als er een actie bezig is; een melding laat zien hoe een actie afliep. Het logboek van het icoon staat in `%TEMP%\reisblog-tray.log`. De snelkoppeling maak je (opnieuw) met:

```powershell
powershell -ExecutionPolicy Bypass -File tools\tray\maak-snelkoppeling.ps1
```

Met `-Opstarten` erachter staat het icoon na het aanmelden vanzelf klaar. De app zelf staat in `tools/tray/reisblog-tray.ps1` (Windows PowerShell en Windows Forms, niets te installeren) en gebruikt de bedieningsapp hieronder.

De oude manier werkt ook nog: dubbelklik op **Reisblog.cmd**. Er opent een venster en http://localhost:5170 in je browser, met:

- **Dev-omgeving** starten en stoppen, en links naar de editor en de lokale site
- de status van de laatste publicatie en een link naar de live site
- **Wijzigingen publiceren**: een overzicht van wat er veranderd is per reis, een omschrijving invullen en **Commit en push**. Eerst wordt gecontroleerd of de site goed bouwt; een `.env`-bestand wordt nooit meegecommit.

Sluit het venster om de app (en een door de app gestarte dev-omgeving) te stoppen. Zonder venster kan het ook: `npm run launcher`.

## Lokaal draaien

```bash
npm install
npm run dev
```

Open http://localhost:5173 voor de site en http://localhost:5173/admin voor de editor.

## Een reis schrijven (editor)

1. `npm run dev` en open http://localhost:5173/admin
2. **＋ Nieuwe reis** maakt een reis aan als *concept*; die verschijnt niet op de gepubliceerde site.
3. Voeg stops toe via het zoekveld of door op de kaart te klikken. Sleep markers om ze te verplaatsen en ⠿ om de volgorde te wijzigen.
4. Klik een stop open voor naam, datum, type, verhaal (Markdown) en foto's. Foto's worden in de browser verkleind tot max. 1600px (WebP). ★ maakt een foto de omslag van de reis.
   De verhalen van rondjewereld.nl staan al in de stops (overgenomen uit de export, op datum gekoppeld).
5. **Opslaan** (of Ctrl+S) schrijft `trip.json`, berekent de route voor gewijzigde trajecten en verwijdert foto's die niet meer gebruikt worden.
6. Klaar? Zet het vinkje *Concept* uit, sla op en publiceer:

```bash
git add -A
git commit -m "Nieuwe reis"
git push
```

GitHub Actions bouwt en publiceert de site daarna automatisch.

In de tab **Homepage** van de editor pas je het bovenschrift, de titel (het laatste woord wordt oranje), de introductie en de link-blokken aan, elk met een eigen afbeelding. Dit staat in `content/home/`.

Let op: de repository is publiek, dus ook concepten die je pusht zijn op GitHub te zien (alleen niet op de site). iPhone-foto's in HEIC-formaat werken niet; exporteer ze eerst als JPG.

## Inhoud

Elke reis staat in `content/trips/<slug>/`:

- `trip.json`: titel, samenvatting, omslagfoto, stops en de berekende trajecten (`legs`)
- `photos/`: foto's, waarnaar `trip.json` verwijst als `photos/<bestand>`

Stop-types: `camping`, `hotel`, `bezienswaardigheid`, `eten`, `activiteit`, `highlight` en `via` (zie `src/map.js`). Een **via**-punt is op de site alleen een rood stipje op de route, zonder nummer en niet aanklikbaar.

Een stop met het vinkje **Concept** wordt niet gepubliceerd; de trajecten ervoor en erna worden bij het bouwen samengevoegd. Met **🗑 Reis verwijderen** verwijder je een reis met alle stops en foto's (na een waarschuwing).

De editor berekent routes bij het opslaan. Handmatig alles opnieuw berekenen (via OSRM):

```bash
npm run route -- <slug>
```

Zonder slug worden alle reizen berekend. Zonder route vallen trajecten terug op een gestippelde rechte lijn.

## Links

- Overzicht: `index.html`
- Reis: `trip.html?reis=<slug>`
- Direct naar een stop: `trip.html?reis=<slug>#stop-<id>`
- Embedden zonder "Alle reizen"-link: voeg `&embed=1` toe

## Bouwen

```bash
npm run build
```

Het resultaat staat in `dist/` en is volledig statisch (geschikt voor GitHub Pages).
