/* Rondjewereld-design: pictogrammen en klapletters, zonder afhankelijkheden. */
(function () {
  var ICONS = {
  "beach": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M3.5 11.2a8.5 8.5 0 0 1 17 0z\"/><rect x=\"11.2\" y=\"10.8\" width=\"1.6\" height=\"9\"/><path d=\"M1.5 22.5v-1.3c3.5-2 17.5-2 21 0v1.3z\"/><circle cx=\"12\" cy=\"2\" r=\".9\"/></svg>",
  "bicycle": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><circle cx=\"5.3\" cy=\"16\" r=\"4\"/><circle cx=\"18.7\" cy=\"16\" r=\"4\"/><path d=\"M5.3 16 9 9h7.2M9 9l3 7H5.3M12 16l4.2-7 2.5 7M15.2 6h2.6M7.4 7.2h3.2\"/></g></svg>",
  "camper-front": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M5.5 2.5h13a2.5 2.5 0 0 1 2.5 2.5v12.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a2.5 2.5 0 0 1 2.5-2.5zM8 4.2h8v2.1H8zM5 8.2h14v4.6H5zM6.6 14a1.3 1.3 0 1 0 0 2.6a1.3 1.3 0 1 0 0-2.6zM17.4 14a1.3 1.3 0 1 0 0 2.6a1.3 1.3 0 1 0 0-2.6zM9.5 14.6h5v1.4h-5z\"/><rect x=\"1\" y=\"8.4\" width=\"1.6\" height=\"3.4\" rx=\".5\"/><rect x=\"21.4\" y=\"8.4\" width=\"1.6\" height=\"3.4\" rx=\".5\"/><rect x=\"4.2\" y=\"18.3\" width=\"3.4\" height=\"3\" rx=\".6\"/><rect x=\"16.4\" y=\"18.3\" width=\"3.4\" height=\"3\" rx=\".6\"/></svg>",
  "camper-side": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><mask id=\"m\"><rect width=\"24\" height=\"24\" fill=\"#fff\"/><circle cx=\"6\" cy=\"18\" r=\"3.25\" fill=\"#000\"/><circle cx=\"18\" cy=\"18\" r=\"3.25\" fill=\"#000\"/></mask><path mask=\"url(#m)\" fill-rule=\"evenodd\" d=\"M22.5 17.5V5a2 2 0 0 0-2-2H4.5a2 2 0 0 0-2 2v2.6h3.2L1.5 12v5.5zM3.3 11.4l2.6-2.6h1.6v2.6zM13.2 6h6.3v3.6h-6.3zM9.3 8.8h2.6v6.5H9.3z\"/><circle cx=\"6\" cy=\"18\" r=\"2.6\"/><circle cx=\"18\" cy=\"18\" r=\"2.6\"/></svg>",
  "europe": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><polygon points=\"12.00,2.05 12.42,3.22 13.66,3.26 12.68,4.02 13.03,5.22 12.00,4.52 10.97,5.22 11.32,4.02 10.34,3.26 11.58,3.22\"/><polygon points=\"16.10,3.15 16.52,4.32 17.76,4.36 16.78,5.12 17.13,6.31 16.10,5.62 15.07,6.31 15.42,5.12 14.44,4.36 15.68,4.32\"/><polygon points=\"19.10,6.15 19.52,7.32 20.77,7.36 19.79,8.12 20.13,9.32 19.10,8.62 18.07,9.32 18.42,8.12 17.44,7.36 18.68,7.32\"/><polygon points=\"20.20,10.25 20.62,11.42 21.86,11.46 20.88,12.22 21.23,13.42 20.20,12.72 19.17,13.42 19.52,12.22 18.54,11.46 19.78,11.42\"/><polygon points=\"19.10,14.35 19.52,15.52 20.77,15.56 19.79,16.32 20.13,17.52 19.10,16.82 18.07,17.52 18.42,16.32 17.44,15.56 18.68,15.52\"/><polygon points=\"16.10,17.35 16.52,18.52 17.76,18.56 16.78,19.32 17.13,20.52 16.10,19.82 15.07,20.52 15.42,19.32 14.44,18.56 15.68,18.52\"/><polygon points=\"12.00,18.45 12.42,19.62 13.66,19.66 12.68,20.42 13.03,21.62 12.00,20.92 10.97,21.62 11.32,20.42 10.34,19.66 11.58,19.62\"/><polygon points=\"7.90,17.35 8.32,18.52 9.56,18.56 8.58,19.32 8.93,20.52 7.90,19.82 6.87,20.52 7.22,19.32 6.24,18.56 7.48,18.52\"/><polygon points=\"4.90,14.35 5.32,15.52 6.56,15.56 5.58,16.32 5.93,17.52 4.90,16.82 3.87,17.52 4.21,16.32 3.23,15.56 4.48,15.52\"/><polygon points=\"3.80,10.25 4.22,11.42 5.46,11.46 4.48,12.22 4.83,13.42 3.80,12.72 2.77,13.42 3.12,12.22 2.14,11.46 3.38,11.42\"/><polygon points=\"4.90,6.15 5.32,7.32 6.56,7.36 5.58,8.12 5.93,9.32 4.90,8.62 3.87,9.32 4.21,8.12 3.23,7.36 4.48,7.32\"/><polygon points=\"7.90,3.15 8.32,4.32 9.56,4.36 8.58,5.12 8.93,6.31 7.90,5.62 6.87,6.31 7.22,5.12 6.24,4.36 7.48,4.32\"/></svg>",
  "ferry": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M5 9.5h12.5l2.2 4.3H5zM7 10.9h2v1.6H7zM10.5 10.9h2v1.6h-2zM14 10.9h2v1.6h-2z\"/><path d=\"M9.5 5.5h3.2v3.2H9.5z\"/><path d=\"M1.8 14.8h20.4l-2.6 4.6H4.6z\"/><path d=\"M1.5 21.8c1.5 0 1.5-1.2 3-1.2s1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2 1.5 1.2 3 1.2 1.5-1.2 3-1.2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.4\" stroke-linecap=\"round\"/></svg>",
  "food": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M5 2h1.2v5.5h.9V2h1.2v5.5h.9V2h1.2v6.5c0 1.2-.9 2.1-2 2.4V22H7V10.9c-1.1-.3-2-1.2-2-2.4z\"/><path d=\"M15.5 22V2c2.4 0 4 3.5 4 8.5V13h-1.7v9z\"/></svg>",
  "fuel": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M5.5 2.5h7a2 2 0 0 1 2 2V20.5h-11V4.5a2 2 0 0 1 2-2zM5.6 4.8h6.8v4.6H5.6z\"/><rect x=\"2.5\" y=\"20.2\" width=\"13\" height=\"2\"/><path d=\"M14.5 10.5h1.6a1.4 1.4 0 0 1 1.4 1.4v5a1.6 1.6 0 0 0 3.2 0V8.2L18.2 5.6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
  "harbour": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><circle cx=\"12\" cy=\"4.2\" r=\"2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\"/><rect x=\"11.1\" y=\"6.2\" width=\"1.8\" height=\"14\"/><rect x=\"7.5\" y=\"8.6\" width=\"9\" height=\"1.7\" rx=\".4\"/><path d=\"M4.6 14c0 4 3.3 6.8 7.4 6.8s7.4-2.8 7.4-6.8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.9\"/><path d=\"M2.6 15.2 4.6 11.8l2 3.4zM17.4 15.2l2-3.4 2 3.4z\"/></svg>",
  "hotel": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><rect x=\"1.5\" y=\"4\" width=\"2.4\" height=\"17\" rx=\".6\"/><rect x=\"1.5\" y=\"13.2\" width=\"21\" height=\"3.6\" rx=\".6\"/><rect x=\"20.1\" y=\"16\" width=\"2.4\" height=\"5\" rx=\".6\"/><circle cx=\"7.2\" cy=\"10.4\" r=\"2.2\"/><path d=\"M10.3 8.4h9.7a2.5 2.5 0 0 1 2.5 2.5v1.8H10.3z\"/></svg>",
  "house": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M12 2.2 1.2 11.6l1.3 1.5L12 4.9l9.5 8.2 1.3-1.5-4.3-3.7V3.5h-2.8v2z\"/><path fill-rule=\"evenodd\" d=\"M4.5 12.2 12 5.8l7.5 6.4V21.5h-15zM9.8 14.6h4.4v6.9H9.8zM15.6 13.4h2.4v2.4h-2.4z\"/></svg>",
  "mountains": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M1.5 21 9 6.5l4.4 7.7L16.5 9 22.5 21zM9 6.5l2.3 4.1-1.2-.7L9 11.4l-1.1-1.5-1.2.7z\"/><circle cx=\"18.5\" cy=\"4.5\" r=\"2.2\"/></svg>",
  "photo": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M3 6.8h3.8l1.6-2.6h7.2l1.6 2.6H21a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.8a1 1 0 0 1 1-1zM16.4 13.4a4.4 4.4 0 1 0-8.8 0a4.4 4.4 0 1 0 8.8 0zM18 9h2.2v1.5H18z\"/><circle cx=\"12\" cy=\"13.4\" r=\"2.6\"/></svg>",
  "plane": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M21.5 12c0-.9-.7-1.6-1.6-1.6h-5.6L9.6 2.5H7.4l2.4 7.9H5.2L3.4 8H1.8l1.1 4-1.1 4h1.6l1.8-2.4h4.6l-2.4 7.9h2.2l4.7-7.9h5.6c.9 0 1.6-.7 1.6-1.6z\"/></svg>",
  "star": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><polygon stroke=\"currentColor\" stroke-width=\"1.2\" stroke-linejoin=\"round\" points=\"12.00,2.20 14.59,9.24 22.08,9.52 16.18,14.16 18.23,21.38 12.00,17.20 5.77,21.38 7.82,14.16 1.92,9.52 9.41,9.24\"/></svg>",
  "suitcases": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M4.8 8V5.2h4.4V8M15.8 11V8.2h4.4V11\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.6\" stroke-linejoin=\"round\"/><path fill-rule=\"evenodd\" d=\"M3.7 8h6.6a1.2 1.2 0 0 1 1.2 1.2v9.6a1.2 1.2 0 0 1-1.2 1.2H3.7a1.2 1.2 0 0 1-1.2-1.2V9.2A1.2 1.2 0 0 1 3.7 8zM5.2 10.2v7.6h1.1v-7.6zM7.7 10.2v7.6h1.1v-7.6z\"/><path fill-rule=\"evenodd\" d=\"M14.2 11h6.6a1.2 1.2 0 0 1 1.2 1.2v6.6a1.2 1.2 0 0 1-1.2 1.2h-6.6a1.2 1.2 0 0 1-1.2-1.2v-6.6a1.2 1.2 0 0 1 1.2-1.2zM15.9 13.2v4.6H17v-4.6zM18.6 13.2v4.6h1.1v-4.6z\"/><circle cx=\"4.6\" cy=\"21.4\" r=\"1\"/><circle cx=\"9.4\" cy=\"21.4\" r=\"1\"/><circle cx=\"15.1\" cy=\"21.4\" r=\"1\"/><circle cx=\"19.9\" cy=\"21.4\" r=\"1\"/></svg>",
  "tent-camping": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M12 4.2 22.5 20.5h-21zM12 10.5l-3.8 10h7.6z\"/><path d=\"M11.4 1h1.2v4h-1.2z\"/><path d=\"M12.6 1.2h3.6l-1 1.1 1 1.1h-3.6z\"/><rect x=\"1\" y=\"20.6\" width=\"22\" height=\"1.4\"/></svg>",
  "tourist-sight": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path d=\"M12 1.8 22 7.2H2z\"/><rect x=\"2.6\" y=\"8.2\" width=\"18.8\" height=\"1.8\"/><rect x=\"4\" y=\"11\" width=\"2.2\" height=\"7.4\"/><rect x=\"8.6\" y=\"11\" width=\"2.2\" height=\"7.4\"/><rect x=\"13.2\" y=\"11\" width=\"2.2\" height=\"7.4\"/><rect x=\"17.8\" y=\"11\" width=\"2.2\" height=\"7.4\"/><rect x=\"2.6\" y=\"19.2\" width=\"18.8\" height=\"1.6\"/><rect x=\"1.5\" y=\"21.2\" width=\"21\" height=\"1.4\"/></svg>",
  "train": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"currentColor\"><path fill-rule=\"evenodd\" d=\"M8 1.5h8a3.5 3.5 0 0 1 3.5 3.5v10.5a2.5 2.5 0 0 1-2.5 2.5H7a2.5 2.5 0 0 1-2.5-2.5V5A3.5 3.5 0 0 1 8 1.5zM7 5h10v5.5H7zM8.4 13a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8zM15.6 13a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8zM10 2.8h4v1H10z\"/><path d=\"M7.6 18.6h2.3l-2.6 4H5zM14.1 18.6h2.3l2.6 4h-2.3z\"/></svg>"
};
  var CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.-';
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');
  var seq = 0;

  // Pictogram als inline SVG; de kleur volgt de tekstkleur.
  function icon(name) {
    var raw = ICONS[name];
    if (!raw) return '';
    var id = 'rw-m' + ++seq; // camper-side heeft een masker: elk exemplaar een eigen id
    return raw.replace('id="m"', 'id="' + id + '"').replace('url(#m)', 'url(#' + id + ')').replace('<svg ', '<svg class="rw-icon" aria-hidden="true" focusable="false" ');
  }

  // Hoofdletters zonder accenten, op vaste lengte.
  function flapText(text, width) {
    var s = String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
    return width ? s.slice(0, width).padEnd(width, ' ') : s;
  }

  // Zet een tekst op een .rw-flap; de letters klappen erheen, tenzij de bezoeker minder beweging wil.
  function setFlap(el, text, width) {
    var target = flapText(text, width || el.children.length);
    while (el.children.length < target.length) el.appendChild(document.createElement('b')).textContent = ' ';
    while (el.children.length > target.length) el.lastChild.remove();
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', String(text));
    var run = (el._rwRun = (el._rwRun || 0) + 1); // een nieuwe tekst breekt de vorige af
    Array.prototype.forEach.call(el.children, function (cell, i) {
      if (cell.textContent === target[i]) return;
      if (still.matches) { cell.textContent = target[i]; return; }
      var steps = 3 + Math.floor(Math.random() * 6) + i;
      function tick() {
        if (el._rwRun !== run) return;
        if (still.matches) steps = 1;
        cell.classList.remove('flip'); void cell.offsetWidth; cell.classList.add('flip');
        steps -= 1;
        cell.textContent = steps <= 0 ? target[i] : CHARS[Math.floor(Math.random() * CHARS.length)];
        if (steps > 0) setTimeout(tick, 55);
      }
      setTimeout(tick, i * 18);
    });
  }

  // Vult <i data-rw-icon="camper-side"></i> en <span class="rw-flap" data-rw-flap="NAMIBIE"></span>.
  function init(root) {
    root = root || document;
    root.querySelectorAll('[data-rw-icon]').forEach(function (el) { el.innerHTML = icon(el.getAttribute('data-rw-icon')); });
    root.querySelectorAll('[data-rw-flap]').forEach(function (el) { setFlap(el, el.getAttribute('data-rw-flap'), Number(el.getAttribute('data-width')) || el.getAttribute('data-rw-flap').length); });
  }

  window.Rondjewereld = { icons: Object.keys(ICONS), icon: icon, flapText: flapText, setFlap: setFlap, init: init };
})();
