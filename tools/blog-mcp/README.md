# Blog-connector voor Claude

Een Cloudflare Worker op `https://blog.rondjewereld.nl` die als **connector** (MCP-server) in claude.ai werkt. Daarmee kunnen Gerhard en zijn vrouw vanuit hun eigen Claude-account blogberichten in het reisblog zetten, zonder deze laptop.

- Opslaan = een commit op `main` via de GitHub API. GitHub Actions bouwt en publiceert de site daarna zoals altijd.
- Schrijft in alle reizen; wat in een gepubliceerde reis komt, staat na de build (± 1–2 min) online. Terug naar alleen concept-reizen: `ONLY_DRAFTS = "true"` in `wrangler.toml` en opnieuw deployen.
- Tools: `reizen_lijst`, `reis_lezen`, `tekst_toevoegen` (zet `**titel** · dag maand` + tekst onder aan de stop), `berichten_lezen` en `bericht_wijzigen` (één bericht aanpassen; `posts.js` splitst de stoptekst verliesvrij in notities en berichten), `plaats_zoeken` (OpenStreetMap/Nominatim) `stop_toevoegen` (op datum ingevoegd; trajecten opnieuw via `scripts/routing.mjs`, die wrangler meebundelt) en `foto_toevoegen` (één foto per aanroep, base64, max. 3 MB; foto en `trip.json` gaan samen in één commit via de Git Data API). Het bloggen-scherm verkleint foto's eerst tot 1600 px (WebP, in Safari JPEG). Fietstochten (eigen GPS-spoor) en het ordenen of verwijderen van foto's blijven voor de editor op de laptop.
- `gebruikers_lijst` (`gebruikers.js`): wie toegang heeft tot `/reizen` en wanneer die persoon voor het laatst inlogde, uit Cloudflare Access (alleen lezen). Iedereen met het blogwachtwoord kan hem aanroepen. Getoond in het artifact `artifact/gebruikers.html` (https://claude.ai/artifact/LGv3fVQAfPb8HFhiuBE7we); de lijst wordt live opgehaald. Cloudflare kent geen namen (inloggen gaat met een code per mail); die vul je in het artifact zelf in en staan alleen in de opslag van dat artifact.
- Bloggen-scherm: `artifact/bloggen.html`, gepubliceerd als Claude Artifact (https://claude.ai/artifact/VveFKMgYzS9dxY7T6sohnj); roept de connector aan onder de naam **Rondjewereld mcp**, dus zo moet hij in claude.ai heten.
- Inloggen: OAuth met een eigen inlogpagina (naam + wachtwoord `BLOG_PASSWORD`). De naam komt in het commitbericht: `Blog via Claude (<naam>): …`.
- De bedieningsapp doet nu eerst `git pull --rebase --autostash`, bij "Starten" en vóór het pushen, zodat online berichten niet botsen met lokaal werk.

## Eenmalig instellen

1. **GitHub-token** (door Gerhard): GitHub → Settings → Developer settings → Fine-grained tokens → *Generate new token*.
   Repository access: *Only select repositories* → `gvdkrol/reisblog`. Permissions: *Contents: Read and write* (de rest niet). Kies een verloopdatum.
2. In deze map (`tools/blog-mcp`):
   ```
   npm install
   npx wrangler secret put GITHUB_TOKEN
   npx wrangler secret put BLOG_PASSWORD
   npx wrangler deploy
   ```
   `deploy` maakt de KV-opslag voor OAuth aan en het subdomein `blog.rondjewereld.nl` (DNS gaat automatisch). Bij de eerste keer `secret put` vóór er een Worker is, vraagt wrangler of hij die mag aanmaken: ja.
3. **Cloudflare-token voor de gebruikerslijst** (door Gerhard): Cloudflare-dashboard → My Profile → API Tokens → *Create Token* → *Create Custom Token*. Permissions, beide op Account en Read: *Access: Users* en *Access: Apps and Policies*. Daarna `npx wrangler secret put CF_ACCESS_TOKEN`. Zonder dit token werkt al het andere gewoon.
4. **Connector toevoegen** (ieder in het eigen claude.ai-account): Instellingen → Connectors → *Add custom connector* → URL `https://blog.rondjewereld.nl/mcp`. Klik *Connect*, vul je naam en het wachtwoord in en klik *Toestaan*.

## Proberen

In een nieuwe chat in claude.ai (connector aan):

> Zet in de reis "Proef online bloggen" bij Utrecht een blogbericht "Eerste test" van 29 november: Vandaag geprobeerd of bloggen vanuit Claude werkt.

Claude vraagt toestemming voor de tool; daarna staat er een commit op GitHub. Lokaal: in de bedieningsapp "Starten" haalt de wijziging op.

## Lokaal testen

`.dev.vars` (niet in git) met `BLOG_PASSWORD=…` en `BASE_URL=http://localhost:8787`, en een kopie van `wrangler.toml` zonder de regel `routes` als `wrangler.test.toml`. Dan `npx wrangler dev -c wrangler.test.toml`. Zonder `GITHUB_TOKEN` werkt alleen lezen (anoniem, max. 60 verzoeken per uur).

## Stoppen of intrekken

- Toegang voor iedereen weg: `npx wrangler secret put BLOG_PASSWORD` (nieuw wachtwoord) en het GitHub-token intrekken op GitHub.
- Helemaal weg: `npx wrangler delete` in deze map, en de connector verwijderen in claude.ai.
