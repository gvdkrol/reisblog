// Blogberichten in de tekst van een stop: elk bericht begint met een regel
// "**titel** · datum" (zie CLAUDE.md, "Stopteksten"). Wat erboven staat zijn eigen
// notities (bijv. "2 nachten", hoteladres).
//
// splitPosts is verliesvrij: notities + alle stukken achter elkaar = de oorspronkelijke tekst,
// zodat een wijziging in één bericht de rest van de tekst precies laat zoals hij was.

const HEADER = /^\*\*([^*\n]+)\*\* · ([^\n]*)$/gm;

export function splitPosts(text) {
  const src = String(text || '');
  const starts = [...src.matchAll(HEADER)].map((m) => ({ at: m.index, title: m[1].trim(), date: m[2].trim(), header: m[0] }));
  const notes = src.slice(0, starts.length ? starts[0].at : src.length);
  const posts = starts.map((s, i) => {
    const raw = src.slice(s.at, i + 1 < starts.length ? starts[i + 1].at : src.length);
    const body = raw.slice(s.header.length).trim();
    return { title: s.title, date: s.date, body, raw };
  });
  return { notes, posts };
}

export function joinPosts({ notes, posts }) {
  return notes + posts.map((p) => p.raw).join('');
}

// Nieuw stuk tekst voor één bericht; houdt de witruimte erna gelijk aan het origineel,
// zodat het volgende bericht net zo los blijft staan.
export function renderPost(old, { title, date, body }) {
  const trailing = /\s*$/.exec(old.raw)[0];
  return `**${title}** · ${date}\n\n${body.trim()}${trailing || ''}`;
}
