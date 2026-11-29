// Pictogrammen uit src/img/iconen/ als inline SVG (kleur via currentColor).
const files = import.meta.glob('./img/iconen/*.svg', { query: '?raw', import: 'default', eager: true });

let seq = 0;
export function iconSvg(name) {
  const raw = files[`./img/iconen/${name}.svg`];
  if (!raw) return '';
  // Elk inline exemplaar een eigen masker-id (camper-side gebruikt een masker voor de wielen).
  const id = `ic${++seq}`;
  return raw
    .replace(/id="m"/g, `id="${id}"`)
    .replace(/url\(#m\)/g, `url(#${id})`)
    .replace('<svg ', '<svg aria-hidden="true" focusable="false" ');
}

const TYPE_ICONS = {
  camping: 'camper-side',
  overnachting: 'camper-side',
  hotel: 'hotel',
  haven: 'harbour',
  bezienswaardigheid: 'tourist-sight',
  eten: 'food',
  activiteit: 'mountains',
  highlight: 'star',
  fietstocht: 'bicycle',
};

export const stopIconSvg = (type) => iconSvg(TYPE_ICONS[type] || 'tourist-sight');
