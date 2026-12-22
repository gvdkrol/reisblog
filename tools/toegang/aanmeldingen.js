// Mail naar de beheerder als iemand zich aanmeldt bij rondjewereld.nl (elke 5 minuten, zie [triggers] in wrangler.toml).
// Cloudflare legt een aanmelding pas vast als iemand een code invult; het aanvragen van een code zelf staat nergens.
// De stand staat in KV: { start, tot, gezien }. De eerste keer begint de telling: oude aanmeldingen worden niet gemaild.
const KEY = "aanmeldingen";
const OVERLAP = 30 * 60 * 1000; // logregels kunnen iets later binnenkomen; dubbele vallen weg via "gezien"
const LIMIT = 100;
const tijd = new Intl.DateTimeFormat("nl-NL", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Amsterdam" });

// cf: Cloudflare-API; mail: ({ subject, rows }) versturen
export async function meldAanmeldingen(env, { cf, mail, now = Date.now() }) {
  const stand = await env.STAND.get(KEY, "json");
  if (!stand) return env.STAND.put(KEY, JSON.stringify({ start: now, tot: now, gezien: [] }));

  const since = Math.max(stand.start, stand.tot - OVERLAP);
  const id = l => l.ray_id || `${l.user_email} ${l.created_at}`;
  const perId = new Map();
  // doorbladeren tot een pagina niets nieuws meer oplevert
  for (let page = 1, voor = -1; perId.size > voor; page++) {
    voor = perId.size;
    const deel = await cf(env, "/access/logs/access_requests?" + new URLSearchParams({
      since: new Date(since).toISOString(), until: new Date(now).toISOString(), direction: "asc", page, per_page: LIMIT, limit: LIMIT
    }));
    for (const l of deel || []) perId.set(id(l), l);
  }
  const logs = [...perId.values()];
  const gezien = new Set(stand.gezien);
  const owner = env.OWNER.toLowerCase();
  const nieuw = logs.filter(l => l.action === "login" && Date.parse(l.created_at) >= since && !gezien.has(id(l)) && (l.user_email || "").toLowerCase() !== owner);

  if (nieuw.length) {
    const rows = nieuw.map(l => ({ email: l.user_email || "onbekend", gelukt: l.allowed, wanneer: tijd.format(new Date(l.created_at)), land: l.country || "" }));
    const wie = [...new Set(rows.map(r => r.email))];
    await mail({
      subject: `${rows.some(r => r.gelukt) ? "Aanmelding" : "Mislukte aanmelding"} rondjewereld.nl: ${wie[0]}${wie.length > 1 ? ` en ${wie.length - 1} meer` : ""}`,
      rows
    });
  }
  // pas na het mailen opslaan: mislukt de mail, dan volgt hij de volgende keer
  await env.STAND.put(KEY, JSON.stringify({ start: stand.start, tot: now, gezien: [...perId.keys()] }));
}
