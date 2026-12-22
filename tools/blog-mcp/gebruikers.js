// Wie heeft toegang tot rondjewereld.nl/reizen en wie is er ingelogd? Alleen lezen, uit Cloudflare Access:
// - de gebruikerslijst (Zero Trust → Team & Resources → Users): iedereen die ooit is ingelogd
// - de policy "Toegestaan": iedereen die mag inloggen (ook wie dat nog nooit deed)
// Vraagt het geheim CF_ACCESS_TOKEN (Access: Users – Read en Access: Apps and Policies – Read).
const PER_PAGE = 100;
const MAX_PAGES = 20;

async function cf(env, path) {
  const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.ACCOUNT_ID}${path}`, {
    headers: { Authorization: `Bearer ${env.CF_ACCESS_TOKEN}` },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.success) {
    const why = (body.errors || []).map((e) => e.message).join('; ') || 'onbekende fout';
    const hint = res.status === 401 || res.status === 403 ? ' Controleer de rechten en de verloopdatum van CF_ACCESS_TOKEN.' : '';
    throw new Error(`Cloudflare gaf een fout (${res.status}): ${why}.${hint}`);
  }
  return body;
}

// Alle pagina's van een lijst ophalen.
async function cfAll(env, path) {
  const all = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const { result, result_info: info } = await cf(env, `${path}?per_page=${PER_PAGE}&page=${page}`);
    all.push(...(result || []));
    if (!result?.length || all.length >= (info?.total_count ?? 0)) return all;
  }
  throw new Error('De lijst van Cloudflare is langer dan verwacht en kon niet volledig worden opgehaald.');
}

async function allowedEmails(env) {
  const policy = (await cfAll(env, '/access/policies')).find((p) => p.name === env.POLICY_NAME);
  if (!policy) throw new Error(`Access-policy "${env.POLICY_NAME}" niet gevonden.`);
  return (policy.include || []).map((rule) => rule.email?.email).filter(Boolean);
}

// Cloudflare geeft voor "nooit" soms geen datum en soms het jaar 1.
const moment = (v) => (v && !v.startsWith('0001-') ? v : null);

export async function listUsers(env) {
  if (!env.CF_ACCESS_TOKEN) throw new Error('CF_ACCESS_TOKEN ontbreekt in de connector (npx wrangler secret put CF_ACCESS_TOKEN).');
  // Lukt de policy niet, dan is de gebruikerslijst op zichzelf nog steeds bruikbaar.
  let warning;
  const [users, allowed] = await Promise.all([
    cfAll(env, '/access/users'),
    allowedEmails(env).catch((e) => { warning = e.message; return null; }),
  ]);

  const byEmail = new Map();
  for (const u of users) {
    const email = String(u.email || '').toLowerCase();
    if (!email) continue;
    byEmail.set(email, {
      email,
      naam: u.name && u.name.toLowerCase() !== email ? u.name : null,
      laatste_aanmelding: moment(u.last_successful_login),
      eerste_keer: moment(u.created_at),
      toegestaan: allowed ? false : null,
    });
  }
  for (const raw of allowed || []) {
    const email = raw.toLowerCase();
    const known = byEmail.get(email);
    if (known) known.toegestaan = true;
    else byEmail.set(email, { email, naam: null, laatste_aanmelding: null, eerste_keer: null, toegestaan: true });
  }

  const gebruikers = [...byEmail.values()].sort(
    (a, b) => (b.laatste_aanmelding || '').localeCompare(a.laatste_aanmelding || '') || a.email.localeCompare(b.email),
  );
  return { opgehaald: new Date().toISOString(), waarschuwing: warning, gebruikers };
}
