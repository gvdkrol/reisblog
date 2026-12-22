// Blog-connector voor rondjewereld.nl: een MCP-server die Claude (claude.ai) gebruikt om
// blogberichten aan een reis toe te voegen. Opslaan = een commit op GitHub; GitHub Actions
// bouwt en publiceert de site daarna zoals altijd.
//
// Lezen, stops, blogberichten en foto's toevoegen; met ONLY_DRAFTS = "true" alleen in concept-reizen
// (draft: true). Gepubliceerde reizen blijven onaangeroerd.
//
// Inloggen gaat via OAuth (de connector in claude.ai): een eigen inlogpagina met het
// wachtwoord BLOG_PASSWORD. Geheimen (niet in de repo, via npx wrangler secret put):
//   GITHUB_TOKEN    fine-grained token, alleen repo gvdkrol/reisblog, Contents: Read and write
//   BLOG_PASSWORD   wachtwoord voor de inlogpagina
//   CF_ACCESS_TOKEN alleen lezen in Cloudflare Access (voor gebruikers_lijst)

import { OAuthProvider, AuthorizationError, CimdFetchError } from '@cloudflare/workers-oauth-provider';
// Dezelfde regels als de editor: routes per traject (OSRM, met cache op key) en stop-id's.
import { routeLegs } from '../../scripts/routing.mjs';
import { slugify } from '../../src/slugify.js';
import { splitPosts, joinPosts, renderPost } from './posts.js';
import { listUsers } from './gebruikers.js';

const API = 'https://api.github.com';
const TRIPS = 'content/trips';
const MAX_TEXT = 20000;
const MAX_PHOTO_BYTES = 3 * 1024 * 1024; // na verkleinen in het bloggen-scherm ruim genoeg
const MAX_CAPTION = 300;

// ---------- hulpfuncties ----------
const escape = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function b64ToText(b64) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function bytesToB64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const textToB64 = (text) => bytesToB64(new TextEncoder().encode(text));

function b64ToBytes(b64) {
  const bin = atob(String(b64).replace(/^data:[^,]*,/, '').replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// Soort afbeelding aan de eerste bytes herkennen (niet aan wat de aanroeper zegt).
function imageKind(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'png';
  const ascii = (from, to) => String.fromCharCode(...b.subarray(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp';
  return null;
}

const dayMonth = new Intl.DateTimeFormat('nl-NL', { day: 'numeric', month: 'long', timeZone: 'UTC' });

function safeEqual(a, b) {
  const x = new TextEncoder().encode(String(a));
  const y = new TextEncoder().encode(String(b));
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

// ---------- GitHub ----------
function gh(env, path, init = {}) {
  return fetch(`${API}/repos/${env.REPO}${path}`, {
    ...init,
    headers: {
      ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}),
      'User-Agent': 'rondjewereld-blog-mcp',
      'X-GitHub-Api-Version': '2022-11-28',
      Accept: 'application/vnd.github+json',
      ...(init.headers || {}),
    },
  });
}

async function ghError(res, what) {
  const body = await res.text().catch(() => '');
  return new Error(`GitHub gaf een fout bij ${what} (${res.status}): ${body.slice(0, 200)}`);
}

// Een bestand lezen met zijn sha (nodig om veilig terug te schrijven).
async function readFile(env, path, at = env.BRANCH) {
  const ref = `?ref=${encodeURIComponent(at)}`;
  const res = await gh(env, `/contents/${path}${ref}`);
  if (res.status === 404) return null;
  if (!res.ok) throw await ghError(res, `lezen van ${path}`);
  const meta = await res.json();
  if (meta.encoding === 'base64' && meta.content) return { sha: meta.sha, text: b64ToText(meta.content) };
  // groter dan 1 MB: inhoud apart ophalen
  const raw = await gh(env, `/contents/${path}${ref}`, { headers: { Accept: 'application/vnd.github.raw+json' } });
  if (!raw.ok) throw await ghError(raw, `lezen van ${path}`);
  return { sha: meta.sha, text: await raw.text() };
}

async function writeFile(env, path, text, sha, message) {
  return gh(env, `/contents/${path}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: textToB64(text), sha, branch: env.BRANCH }),
  });
}

// Meerdere bestanden in één commit (Git Data API), zodat de site maar één keer bouwt en
// nooit een reis bevat die naar een nog niet opgeslagen foto verwijst.
// head: de commit waarop de bestanden gebaseerd zijn (uit headSha, vóór het lezen).
// files: [{ path, text }] of [{ path, base64 }]. Geeft false bij een gelijktijdige wijziging.
async function headSha(env) {
  const refRes = await gh(env, `/git/ref/heads/${encodeURIComponent(env.BRANCH)}`);
  if (!refRes.ok) throw await ghError(refRes, 'lezen van de branch');
  return (await refRes.json()).object.sha;
}

async function commitFiles(env, head, files, message) {
  const branch = encodeURIComponent(env.BRANCH);
  const commitRes = await gh(env, `/git/commits/${head}`);
  if (!commitRes.ok) throw await ghError(commitRes, 'lezen van de laatste commit');
  const baseTree = (await commitRes.json()).tree.sha;

  const tree = [];
  for (const f of files) {
    const blobRes = await gh(env, '/git/blobs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(f.base64 != null ? { content: f.base64, encoding: 'base64' } : { content: f.text, encoding: 'utf-8' }),
    });
    if (!blobRes.ok) throw await ghError(blobRes, `opslaan van ${f.path}`);
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: (await blobRes.json()).sha });
  }
  const treeRes = await gh(env, '/git/trees', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base_tree: baseTree, tree }),
  });
  if (!treeRes.ok) throw await ghError(treeRes, 'maken van de commit');
  const newCommit = await gh(env, '/git/commits', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, tree: (await treeRes.json()).sha, parents: [head] }),
  });
  if (!newCommit.ok) throw await ghError(newCommit, 'maken van de commit');
  const upd = await gh(env, `/git/refs/heads/${branch}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sha: (await newCommit.json()).sha, force: false }),
  });
  if (upd.ok) return true;
  if (upd.status === 422 || upd.status === 409) return false; // main is intussen verder: opnieuw
  throw await ghError(upd, 'opslaan');
}

const validSlug = (s) => typeof s === 'string' && /^[a-z0-9-]{1,80}$/.test(s);

async function readTrip(env, slug, at) {
  if (!validSlug(slug)) throw new Error(`Ongeldige reis: ${slug}`);
  const file = await readFile(env, `${TRIPS}/${slug}/trip.json`, at);
  if (!file) throw new Error(`Reis "${slug}" bestaat niet. Vraag eerst reizen_lijst op.`);
  return { sha: file.sha, trip: JSON.parse(file.text) };
}

// Trip lezen, aanpassen en terugschrijven; bij een gelijktijdige wijziging opnieuw.
async function updateTrip(env, slug, change, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { sha, trip } = await readTrip(env, slug);
    const result = await change(trip);
    const res = await writeFile(env, `${TRIPS}/${slug}/trip.json`, JSON.stringify(trip, null, 2) + '\n', sha, message);
    if (res.ok) return result;
    if (res.status !== 409 && res.status !== 422) throw await ghError(res, 'opslaan');
  }
  throw new Error('Opslaan lukte niet: de reis werd tegelijk ergens anders gewijzigd. Probeer het nog eens.');
}

// ---------- tools ----------
// fietstocht ontbreekt bewust: die heeft een eigen GPS-spoor nodig (editor op de laptop)
const STOP_TYPES = ['camping', 'hotel', 'haven', 'bezienswaardigheid', 'eten', 'activiteit', 'highlight', 'via'];

const TOOLS = [
  {
    name: 'reizen_lijst',
    description:
      'Alle reizen van het reisblog rondjewereld.nl: slug, titel en of het een concept is (draft). Concept-reizen staan niet op de site; wat in een gepubliceerde reis wordt gezet, staat binnen een paar minuten online.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, title: 'Reizen opvragen' },
  },
  {
    name: 'reis_lezen',
    description:
      'De stops van één reis, in volgorde: id, naam, datum, type en het begin van de tekst. Gebruik dit om de stop te vinden waar een blogbericht bij hoort.',
    inputSchema: {
      type: 'object',
      properties: { reis: { type: 'string', description: 'slug van de reis, uit reizen_lijst' } },
      required: ['reis'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, title: 'Reis lezen' },
  },
  {
    name: 'tekst_toevoegen',
    description:
      'Voegt een blogbericht toe onder aan de tekst van een stop, als "**titel** · dag maand" met daaronder de tekst (Markdown, alinea\'s gescheiden door een lege regel). Wordt meteen opgeslagen (commit op GitHub); de site wordt daarna binnen een paar minuten bijgewerkt (bij een gepubliceerde reis staat het dan online). Vraag de gebruiker de tekst te bevestigen voordat je dit aanroept.',
    inputSchema: {
      type: 'object',
      properties: {
        reis: { type: 'string', description: 'slug van de reis' },
        stop: { type: 'string', description: 'id van de stop, uit reis_lezen' },
        titel: { type: 'string', description: 'titel van het bericht' },
        datum: { type: 'string', description: 'datum van het bericht, JJJJ-MM-DD' },
        tekst: { type: 'string', description: 'de tekst van het bericht (Markdown)' },
      },
      required: ['reis', 'stop', 'titel', 'datum', 'tekst'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, title: 'Blogbericht toevoegen' },
  },
  {
    name: 'berichten_lezen',
    description:
      'De volledige tekst van één stop, opgesplitst in eigen notities en de blogberichten (genummerd, met titel, datum en tekst). Gebruik dit vóór bericht_wijzigen.',
    inputSchema: {
      type: 'object',
      properties: {
        reis: { type: 'string', description: 'slug van de reis' },
        stop: { type: 'string', description: 'id van de stop' },
      },
      required: ['reis', 'stop'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, title: 'Berichten lezen' },
  },
  {
    name: 'bericht_wijzigen',
    description:
      'Wijzigt één bestaand blogbericht van een stop (titel, tekst en eventueel datum); de rest van de stoptekst blijft precies zoals hij was. Wordt meteen opgeslagen; bij een gepubliceerde reis staat het binnen een paar minuten online. Lees eerst berichten_lezen en laat de gebruiker de nieuwe tekst bevestigen.',
    inputSchema: {
      type: 'object',
      properties: {
        reis: { type: 'string', description: 'slug van de reis' },
        stop: { type: 'string', description: 'id van de stop' },
        nr: { type: 'integer', minimum: 1, description: 'nummer van het bericht uit berichten_lezen' },
        oude_titel: { type: 'string', description: 'de huidige titel van dat bericht (controle dat het het juiste bericht is)' },
        titel: { type: 'string', description: 'nieuwe titel (of dezelfde)' },
        tekst: { type: 'string', description: 'nieuwe tekst van het bericht (Markdown), zonder de kopregel' },
        datum: { type: 'string', description: 'optioneel: nieuwe datum JJJJ-MM-DD; weglaten = datum blijft' },
      },
      required: ['reis', 'stop', 'nr', 'oude_titel', 'titel', 'tekst'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: true, title: 'Blogbericht wijzigen' },
  },
  {
    name: 'foto_toevoegen',
    description:
      'Zet één foto bij een stop (achteraan de foto\'s van die stop), met een optioneel bijschrift. De foto komt als JPEG, PNG of WebP in base64; verklein hem vooraf tot max. ongeveer 1600 px (max. 3 MB). Wordt meteen opgeslagen (één commit); bij een gepubliceerde reis staat hij binnen een paar minuten online. Bedoeld voor het bloggen-scherm.',
    inputSchema: {
      type: 'object',
      properties: {
        reis: { type: 'string', description: 'slug van de reis' },
        stop: { type: 'string', description: 'id van de stop, uit reis_lezen' },
        foto: { type: 'string', description: 'de afbeelding, base64 (eventueel als data-URL)' },
        bijschrift: { type: 'string', description: 'optioneel: korte tekst bij de foto' },
      },
      required: ['reis', 'stop', 'foto'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, title: 'Foto toevoegen' },
  },
  {
    name: 'plaats_zoeken',
    description:
      'Zoekt een plaats, camping, hotel of bezienswaardigheid op (OpenStreetMap) en geeft max. 6 kandidaten met naam, omschrijving en coördinaten. Gebruik dit vóór stop_toevoegen en laat de gebruiker de juiste kiezen.',
    inputSchema: {
      type: 'object',
      properties: { zoek: { type: 'string', description: 'bijv. "Camping Elbeblick, Dresden" of "Kasteel Schwerin"' } },
      required: ['zoek'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, title: 'Plaats zoeken' },
  },
  {
    name: 'stop_toevoegen',
    description:
      'Voegt een nieuwe stop toe aan een reis, op volgorde van datum (of direct na een opgegeven stop), en berekent de route ernaartoe en erna opnieuw. Wordt meteen opgeslagen. Geeft het id van de nieuwe stop terug; daarna kan tekst_toevoegen een bericht bij die stop zetten.',
    inputSchema: {
      type: 'object',
      properties: {
        reis: { type: 'string', description: 'slug van de reis' },
        naam: { type: 'string', description: 'naam van de stop, bijv. "Dresden"' },
        datum: { type: 'string', description: 'JJJJ-MM-DD' },
        type: { type: 'string', enum: STOP_TYPES, description: 'soort stop' },
        lat: { type: 'number' },
        lng: { type: 'number' },
        na_stop: { type: 'string', description: 'optioneel: id van de stop waarna de nieuwe komt; anders op datum' },
      },
      required: ['reis', 'naam', 'datum', 'type', 'lat', 'lng'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, destructiveHint: false, title: 'Stop toevoegen' },
  },
  {
    name: 'gebruikers_lijst',
    description:
      'Wie toegang heeft tot de besloten reisblog (rondjewereld.nl/reizen) en wanneer die persoon voor het laatst is ingelogd, uit Cloudflare Access. toegestaan: staat nu in de toegangslijst; laatste_aanmelding null = nog nooit ingelogd. Alleen lezen. Bevat e-mailadressen van bezoekers: gebruik het alleen als de gebruiker ernaar vraagt en zet ze nooit in een blogbericht.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, title: 'Bloggebruikers bekijken' },
  },
];

async function listTrips(env) {
  const res = await gh(env, `/contents/${TRIPS}?ref=${encodeURIComponent(env.BRANCH)}`);
  if (!res.ok) throw await ghError(res, 'opvragen van de reizen');
  const dirs = (await res.json()).filter((e) => e.type === 'dir').map((e) => e.name);
  // Titel en concept staan bovenaan trip.json: lees alleen het begin (raw, via de CDN).
  const rows = await Promise.all(
    dirs.map(async (slug) => {
      try {
        const r = await fetch(`https://raw.githubusercontent.com/${env.REPO}/${env.BRANCH}/${TRIPS}/${slug}/trip.json`, {
          headers: { Range: 'bytes=0-2047', 'User-Agent': 'rondjewereld-blog-mcp' },
        });
        const head = await r.text();
        const title = /"title":\s*"((?:[^"\\]|\\.)*)"/.exec(head)?.[1];
        const draft = /"draft":\s*true/.test(head);
        return { slug, titel: title ? JSON.parse(`"${title}"`) : slug, concept: draft };
      } catch {
        return { slug, titel: slug, concept: null };
      }
    }),
  );
  return rows;
}

async function callTool(name, args, env, props) {
  if (name === 'reizen_lijst') return listTrips(env);
  if (name === 'gebruikers_lijst') return listUsers(env);

  if (name === 'reis_lezen') {
    const { trip } = await readTrip(env, args.reis);
    return {
      slug: trip.slug,
      titel: trip.title,
      concept: !!trip.draft,
      stops: (trip.stops || []).map((s) => ({
        id: s.id,
        naam: s.name,
        datum: s.date,
        type: s.type,
        concept: s.draft || undefined,
        fotos: (s.photos || []).length,
        tekst: (s.text || '').slice(0, 300) + ((s.text || '').length > 300 ? '…' : ''),
      })),
    };
  }

  if (name === 'tekst_toevoegen') {
    const { reis, stop, titel, datum, tekst } = args;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum || '') || isNaN(Date.parse(datum))) throw new Error('datum moet JJJJ-MM-DD zijn.');
    const title = String(titel || '').replace(/[\r\n*]+/g, ' ').trim();
    const body = String(tekst || '').replace(/\r\n/g, '\n').trim();
    if (!title || !body) throw new Error('titel en tekst zijn verplicht.');
    if (body.length > MAX_TEXT) throw new Error(`De tekst is te lang (max. ${MAX_TEXT} tekens).`);
    const who = String(props?.naam || 'onbekend').slice(0, 40);
    return updateTrip(
      env,
      reis,
      (trip) => {
        if (!trip.draft && env.ONLY_DRAFTS !== 'false') {
          throw new Error(`"${trip.title}" is geen concept-reis; de connector staat zo ingesteld dat hij alleen in concept-reizen schrijft (ONLY_DRAFTS).`);
        }
        const s = (trip.stops || []).find((x) => x.id === stop);
        if (!s) throw new Error(`Stop "${stop}" bestaat niet in deze reis. Vraag eerst reis_lezen op.`);
        const block = `**${title}** · ${dayMonth.format(new Date(datum))}\n\n${body}`;
        s.text = s.text?.trim() ? `${s.text.trim()}\n\n${block}` : block;
        return { opgeslagen: true, reis: trip.title, stop: s.name, toegevoegd: block };
      },
      `Blog via Claude (${who}): ${title} — ${reis}`,
    );
  }

  if (name === 'berichten_lezen') {
    const { trip } = await readTrip(env, args.reis);
    const s = (trip.stops || []).find((x) => x.id === args.stop);
    if (!s) throw new Error(`Stop "${args.stop}" bestaat niet in deze reis. Vraag eerst reis_lezen op.`);
    const { notes, posts } = splitPosts(s.text);
    return {
      reis: trip.title,
      concept: !!trip.draft,
      stop: { id: s.id, naam: s.name, datum: s.date },
      notities: notes.trim(),
      berichten: posts.map((p, i) => ({ nr: i + 1, titel: p.title, datum: p.date, tekst: p.body })),
    };
  }

  if (name === 'bericht_wijzigen') {
    const { reis, stop, nr, oude_titel, datum } = args;
    const title = String(args.titel || '').replace(/[\r\n*]+/g, ' ').trim();
    const body = String(args.tekst || '').replace(/\r\n/g, '\n').trim();
    if (!title || !body) throw new Error('titel en tekst zijn verplicht.');
    if (body.length > MAX_TEXT) throw new Error(`De tekst is te lang (max. ${MAX_TEXT} tekens).`);
    if (datum != null && datum !== '' && (!/^\d{4}-\d{2}-\d{2}$/.test(datum) || isNaN(Date.parse(datum)))) throw new Error('datum moet JJJJ-MM-DD zijn.');
    const who = String(props?.naam || 'onbekend').slice(0, 40);
    return updateTrip(
      env,
      reis,
      (trip) => {
        if (!trip.draft && env.ONLY_DRAFTS !== 'false') {
          throw new Error(`"${trip.title}" is geen concept-reis; de connector staat zo ingesteld dat hij alleen in concept-reizen schrijft (ONLY_DRAFTS).`);
        }
        const s = (trip.stops || []).find((x) => x.id === stop);
        if (!s) throw new Error(`Stop "${stop}" bestaat niet in deze reis.`);
        const split = splitPosts(s.text);
        const old = split.posts[Number(nr) - 1];
        if (!old) throw new Error(`Bericht ${nr} bestaat niet bij deze stop (er zijn er ${split.posts.length}).`);
        if (old.title !== String(oude_titel || '').trim()) {
          throw new Error(`Bericht ${nr} heet nu "${old.title}", niet "${oude_titel}". De tekst is intussen gewijzigd: lees de berichten opnieuw.`);
        }
        const date = datum ? dayMonth.format(new Date(datum)) : old.date;
        old.raw = renderPost(old, { title, date, body });
        s.text = joinPosts(split);
        return { opgeslagen: true, reis: trip.title, concept: !!trip.draft, stop: s.name, nr: Number(nr), kopregel: `**${title}** · ${date}` };
      },
      `Blog gewijzigd via Claude (${who}): ${title} — ${reis}`,
    );
  }

  if (name === 'foto_toevoegen') {
    const { reis, stop } = args;
    if (!validSlug(reis)) throw new Error(`Ongeldige reis: ${reis}`);
    let bytes;
    try {
      bytes = b64ToBytes(args.foto || '');
    } catch {
      throw new Error('De foto is geen geldige base64.');
    }
    if (!bytes.length) throw new Error('De foto is leeg.');
    if (bytes.length > MAX_PHOTO_BYTES) throw new Error(`De foto is te groot (${Math.round(bytes.length / 1024)} kB, max. ${MAX_PHOTO_BYTES / 1024 / 1024} MB). Verklein hem eerst.`);
    const ext = imageKind(bytes);
    if (!ext) throw new Error('Dit is geen JPEG-, PNG- of WebP-afbeelding.');
    const caption = String(args.bijschrift || '').replace(/\s+/g, ' ').trim().slice(0, MAX_CAPTION);
    const who = String(props?.naam || 'onbekend').slice(0, 40);
    const base64 = bytesToB64(bytes);

    for (let attempt = 0; attempt < 4; attempt++) {
      const head = await headSha(env);
      const { trip } = await readTrip(env, reis, head); // precies de stand waarop de commit voortbouwt
      if (!trip.draft && env.ONLY_DRAFTS !== 'false') {
        throw new Error(`"${trip.title}" is geen concept-reis; de connector staat zo ingesteld dat hij alleen in concept-reizen schrijft (ONLY_DRAFTS).`);
      }
      const s = (trip.stops || []).find((x) => x.id === stop);
      if (!s) throw new Error(`Stop "${stop}" bestaat niet in deze reis. Vraag eerst reis_lezen op.`);
      const file = `${stop}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}.${ext}`;
      const src = `photos/${file}`;
      (s.photos ||= []).push({ src, caption });
      if (!trip.cover) trip.cover = src;
      const ok = await commitFiles(
        env,
        head,
        [
          { path: `${TRIPS}/${reis}/${src}`, base64 },
          { path: `${TRIPS}/${reis}/trip.json`, text: JSON.stringify(trip, null, 2) + '\n' },
        ],
        `Foto via Claude (${who}): ${s.name} — ${reis}`,
      );
      if (ok) return { opgeslagen: true, reis: trip.title, concept: !!trip.draft, stop: s.name, foto: src, fotos: s.photos.length, kB: Math.round(bytes.length / 1024) };
    }
    throw new Error('Opslaan lukte niet: de reis werd tegelijk ergens anders gewijzigd. Probeer het nog eens.');
  }

  if (name === 'plaats_zoeken') {
    const q = String(args.zoek || '').trim().slice(0, 200);
    if (!q) throw new Error('Geef op wat je zoekt.');
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=nl&q=${encodeURIComponent(q)}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'reisblog-import/1.0 (blog-connector)' } });
    if (!res.ok) throw new Error(`Zoeken lukte niet (OpenStreetMap ${res.status}). Probeer het over een paar seconden opnieuw.`);
    return (await res.json()).map((r) => ({
      naam: r.name || r.display_name.split(',')[0],
      omschrijving: r.display_name,
      soort: r.type,
      lat: Math.round(Number(r.lat) * 1e5) / 1e5,
      lng: Math.round(Number(r.lon) * 1e5) / 1e5,
    }));
  }

  if (name === 'stop_toevoegen') {
    const { reis, datum, type, na_stop } = args;
    const naam = String(args.naam || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const lat = Number(args.lat);
    const lng = Number(args.lng);
    if (!naam) throw new Error('naam is verplicht.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(datum || '') || isNaN(Date.parse(datum))) throw new Error('datum moet JJJJ-MM-DD zijn.');
    if (!STOP_TYPES.includes(type)) throw new Error(`type moet een van deze zijn: ${STOP_TYPES.join(', ')}.`);
    if (!(Math.abs(lat) <= 90 && Math.abs(lng) <= 180)) throw new Error('lat/lng zijn ongeldig.');
    const who = String(props?.naam || 'onbekend').slice(0, 40);
    return updateTrip(
      env,
      reis,
      async (trip) => {
        if (!trip.draft && env.ONLY_DRAFTS !== 'false') {
          throw new Error(`"${trip.title}" is geen concept-reis; de connector staat zo ingesteld dat hij alleen in concept-reizen schrijft (ONLY_DRAFTS).`);
        }
        const stops = (trip.stops ||= []);
        let at;
        if (na_stop) {
          const i = stops.findIndex((s) => s.id === na_stop);
          if (i < 0) throw new Error(`Stop "${na_stop}" bestaat niet in deze reis.`);
          at = i + 1;
        } else {
          // na de laatste stop met dezelfde of een eerdere datum
          at = 0;
          stops.forEach((s, i) => { if (!s.date || s.date <= datum) at = i + 1; });
        }
        const base = slugify(naam) || 'stop';
        let id = base;
        for (let n = 2; stops.some((s) => s.id === id); n++) id = `${base}-${n}`;
        const stop = { id, name: naam, lat, lng, date: datum, type, text: '', photos: [] };
        stops.splice(at, 0, stop);
        const { legs, warnings } = await routeLegs(trip);
        trip.legs = legs;
        const into = legs.find((l) => l.to === id);
        return {
          opgeslagen: true,
          reis: trip.title,
          stop: { id, naam, datum, type, positie: at + 1, van: stops.length },
          route_ernaartoe: into?.km != null ? `${into.km} km` + (into.minutes ? `, ${into.minutes} min` : '') : null,
          waarschuwingen: warnings.length ? warnings : undefined,
        };
      },
      `Stop via Claude (${who}): ${naam} — ${reis}`,
    );
  }

  throw new Error(`Onbekende tool: ${name}`);
}

// ---------- MCP (JSON-RPC via Streamable HTTP, zonder sessies) ----------
const KNOWN_VERSIONS = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];

async function handleRpc(msg, env, props) {
  const { id, method, params } = msg || {};
  const reply = (result) => ({ jsonrpc: '2.0', id, result });
  const fail = (code, message) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
  if (!msg || msg.jsonrpc !== '2.0' || typeof method !== 'string') return fail(-32600, 'Invalid Request');
  if (id === undefined) return null; // notificatie

  switch (method) {
    case 'initialize': {
      const asked = params?.protocolVersion;
      return reply({
        protocolVersion: asked && asked >= KNOWN_VERSIONS[0] ? asked : KNOWN_VERSIONS.at(-1),
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'rondjewereld-blog', title: 'Rondjewereld reisblog', version: '0.6.0' },
        instructions:
          'Hiermee schrijf je blogberichten in het reisblog van rondjewereld.nl. Werkwijze: reizen_lijst → reis_lezen → kies de stop op de juiste datum → laat de gebruiker titel en tekst bevestigen → tekst_toevoegen. Een bestaand bericht aanpassen: berichten_lezen → laat de gebruiker de nieuwe tekst bevestigen → bericht_wijzigen. Foto\'s gaan via het bloggen-scherm (foto_toevoegen). Bestaat de plek nog niet: plaats_zoeken → laat de gebruiker de juiste kandidaat en het type (camping, hotel, bezienswaardigheid …) kiezen → stop_toevoegen → daarna tekst_toevoegen bij het nieuwe id. Bij een gepubliceerde reis (concept: false) komt alles binnen een paar minuten online: laat de gebruiker altijd eerst de tekst bevestigen. Schrijf in het Nederlands, in de stijl van de gebruiker; verzin geen feiten.',
      });
    }
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const name = params?.name;
      if (!TOOLS.some((t) => t.name === name)) return fail(-32602, `Onbekende tool: ${name}`);
      try {
        const out = await callTool(name, params?.arguments || {}, env, props);
        return reply({ content: [{ type: 'text', text: JSON.stringify(out, null, 2) }] });
      } catch (e) {
        return reply({ content: [{ type: 'text', text: String(e?.message || e) }], isError: true });
      }
    }
    default:
      return fail(-32601, `Method not found: ${method}`);
  }
}

const mcpHandler = {
  async fetch(request, env, ctx) {
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 });
    }
    const batch = Array.isArray(body);
    const replies = (await Promise.all((batch ? body : [body]).map((m) => handleRpc(m, env, ctx.props)))).filter(Boolean);
    if (!replies.length) return new Response(null, { status: 202 });
    return Response.json(batch ? replies : replies[0]);
  },
};

// ---------- inlogpagina (/authorize) ----------
function page(title, inner) {
  return `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><style>
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#111317;color:#f3efe3;font:16px/1.5 system-ui,sans-serif}
main{width:min(92vw,420px);background:#1b1e24;border:1px solid #2c313a;border-radius:10px;padding:28px}
h1{margin:0 0 6px;font-size:20px;letter-spacing:.04em;text-transform:uppercase;color:#f5c542}
p{color:#b9b4a6;margin:6px 0 16px}label{display:block;margin:12px 0 4px;font-size:14px;color:#d8d3c4}
input{width:100%;box-sizing:border-box;padding:10px;border-radius:6px;border:1px solid #3a404b;background:#0e1014;color:#f3efe3;font-size:16px}
.row{display:flex;gap:10px;margin-top:20px}button{flex:1;padding:11px;border-radius:6px;border:0;font-size:15px;cursor:pointer}
.ok{background:#f5c542;color:#111;font-weight:600}.no{background:#2c313a;color:#f3efe3}.err{color:#ff8f7a}.warn{color:#f5c542}
</style></head><body><main>${inner}</main></body></html>`;
}

function loginPage(details, handle, error = '') {
  return page(
    'Inloggen reisblog',
    `<h1>Reisblog rondjewereld.nl</h1>
<p><strong>${escape(details.clientName)}</strong> wil blogberichten schrijven in het reisblog.
De toegang gaat naar <strong>${escape(details.redirectHost)}</strong>.</p>
${details.redirectIsLoopback ? '<p class="warn">Let op: dit gaat naar een programma op je eigen computer. Ga alleen door als je dat net zelf hebt gestart.</p>' : ''}
${error ? `<p class="err">${escape(error)}</p>` : ''}
<form method="post">
<input type="hidden" name="handle" value="${escape(handle)}">
<label for="naam">Wie ben je?</label><input id="naam" name="naam" autocomplete="name" required maxlength="40">
<label for="pw">Wachtwoord</label><input id="pw" name="wachtwoord" type="password" autocomplete="current-password" required>
<div class="row"><button class="ok" name="decision" value="approve">Toestaan</button><button class="no" name="decision" value="deny" formnovalidate>Weigeren</button></div>
</form>`,
  );
}

const html = (body, status = 200, headers = new Headers()) => {
  headers.set('Content-Type', 'text/html; charset=utf-8');
  return new Response(body, { status, headers });
};

async function authorize(request, env) {
  const oauth = env.OAUTH_PROVIDER;
  try {
    if (request.method === 'GET') {
      const req = await oauth.parseAuthRequest(request);
      const details = await oauth.describeConsent(req);
      const consent = await oauth.beginConsent(req);
      return html(loginPage(details, consent.handle), 200, consent.headers);
    }
    if (request.method !== 'POST') return new Response('Method Not Allowed', { status: 405 });

    const form = await request.formData();
    const handle = String(form.get('handle') || '');
    if (form.get('decision') !== 'approve') {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }
    const ip = request.headers.get('CF-Connecting-IP') || 'onbekend';
    const { success } = env.LIMIT ? await env.LIMIT.limit({ key: ip }) : { success: true };
    if (!success) return html(page('Even wachten', '<h1>Even wachten</h1><p>Te veel pogingen. Probeer het over een minuut opnieuw vanuit Claude.</p>'), 429);
    if (!env.BLOG_PASSWORD || !safeEqual(form.get('wachtwoord') || '', env.BLOG_PASSWORD)) {
      return html(page('Onjuist wachtwoord', '<h1>Onjuist wachtwoord</h1><p>Ga terug naar Claude en probeer opnieuw te verbinden.</p>'), 401);
    }
    const naam = String(form.get('naam') || '').trim().slice(0, 40) || 'onbekend';
    const approved = await oauth.approveConsent(request, handle, { scope: ['blog'] });
    const { redirectTo } = await oauth.completeAuthorization({
      request: approved.request,
      userId: naam.toLowerCase(),
      metadata: { naam },
      scope: approved.request.scope,
      props: { naam },
    });
    approved.headers.set('Location', redirectTo);
    return new Response(null, { status: 302, headers: approved.headers });
  } catch (error) {
    if (error instanceof AuthorizationError && error.redirectTo) return Response.redirect(error.redirectTo, 302);
    if (error instanceof AuthorizationError || error instanceof CimdFetchError) {
      const message = error instanceof AuthorizationError ? error.description : 'Deze app kon niet worden gecontroleerd.';
      return html(page('Fout', `<h1>Dat lukte niet</h1><p>${escape(message)}</p><p>Ga terug naar Claude en probeer opnieuw te verbinden.</p>`), 400);
    }
    throw error;
  }
}

const defaultHandler = {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/authorize') return authorize(request, env);
    if (pathname === '/') return new Response('Blog-connector voor rondjewereld.nl. Voeg https://' + new URL(request.url).host + '/mcp toe als connector in Claude.\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    return new Response('Niet gevonden', { status: 404 });
  },
};

// De provider hangt af van BASE_URL (uit wrangler.toml), dus per omgeving één keer maken.
let provider;
export default {
  fetch(request, env, ctx) {
    provider ??= new OAuthProvider({
      apiRoute: '/mcp',
      apiHandler: mcpHandler,
      defaultHandler,
      authorizeEndpoint: '/authorize',
      tokenEndpoint: '/token',
      clientRegistrationEndpoint: '/register',
      clientIdMetadataDocumentEnabled: true,
      scopesSupported: ['blog'],
      resourceMetadata: {
        resource: `${env.BASE_URL}/mcp`,
        authorization_servers: [env.BASE_URL],
        resource_name: 'Rondjewereld reisblog',
      },
    });
    // Altijd het adres uit BASE_URL gebruiken (wrangler dev geeft anders de productie-host door).
    const url = new URL(request.url);
    if (url.origin !== env.BASE_URL) request = new Request(env.BASE_URL + url.pathname + url.search, request);
    return provider.fetch(request, env, ctx);
  },
};
