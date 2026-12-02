export {};

// Draws the README artwork as SVG, in the board's Abyssal look: near-black,
// hairlines, white corner brackets, marine snow and light shafts.
//
//   bun scripts/readme-art.ts        writes docs/media/readme/*.svg
//
// Everything is drawn from code, so it stays sharp and diffable. The header has
// a light and a dark version, picked by the viewer's colour scheme.

const OUT = `${import.meta.dir}/../docs/media/readme/`;
const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

// Same seed, same picture: a tiny LCG instead of Math.random.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

interface Ink {
  bg0: string;
  bg1: string;
  text: string;
  muted: string;
  faint: string;
  hair: string;
  card: string;
  snow: string;
  shaft: string;
}

const DARK: Ink = {
  bg0: "#17171a",
  bg1: "#040405",
  text: "#ededeb",
  muted: "#9a9a96",
  faint: "#5c5c59",
  hair: "#2a2a2c",
  card: "#0c0c0d",
  snow: "#ffffff",
  shaft: "#ffffff",
};

const LIGHT: Ink = {
  bg0: "#ffffff",
  bg1: "#e9e9e6",
  text: "#121213",
  muted: "#55554f",
  faint: "#9a9a94",
  hair: "#d2d2cd",
  card: "#f7f7f5",
  snow: "#3a3a38",
  shaft: "#ffffff",
};

/** Two L-shaped brackets on opposite corners, like every card on the board. */
function brackets(x: number, y: number, w: number, h: number, ink: string, size = 10, width = 2) {
  return `<path d="M${x} ${y + size}V${y}H${x + size}M${x + w} ${y + h - size}V${y + h}H${x + w - size}" fill="none" stroke="${ink}" stroke-width="${width}"/>`;
}

function snow(seed: number, w: number, h: number, count: number, ink: string, max = 0.5) {
  const rand = rng(seed);
  let out = "";
  for (let i = 0; i < count; i++) {
    const x = r1(rand() * w);
    const y = r1(rand() * h);
    const r = r1(0.6 + rand() * 1.1);
    out += `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink}" opacity="${(0.08 + rand() * max).toFixed(2)}"/>`;
  }
  return out;
}

function shafts(id: string, w: number, h: number, ink: string, strength: number) {
  const defs = `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity="${strength}"/><stop offset="1" stop-color="${ink}" stop-opacity="0"/></linearGradient>`;
  const beams = (
    [
      [0.18, 0.08, 0.3],
      [0.46, 0.05, 0.22],
      [0.72, 0.1, 0.34],
    ] as const
  )
    .map(([at, top, spread]) => {
      const x = at * w;
      return `<path d="M${r1(x)} 0h${r1(top * w)}l${r1(spread * w * 0.6)} ${h}h-${r1(spread * w)}Z" fill="url(#${id})"/>`;
    })
    .join("");
  return { defs, beams };
}

/** A faint miniature board behind the header: cards on a 12-column grid. */
function boardMock(ink: Ink, x0: number, y0: number, cell: number, gap: number) {
  const cards: [number, number, number, number][] = [
    [0, 0, 4, 3],
    [4, 0, 4, 3],
    [8, 0, 4, 3],
    [0, 3, 6, 2],
    [6, 3, 6, 4],
    [0, 5, 6, 2],
  ];
  return cards
    .map(([cx, cy, cw, ch]) => {
      const x = x0 + cx * (cell + gap);
      const y = y0 + cy * (cell + gap);
      const w = cw * cell + (cw - 1) * gap;
      const h = ch * cell + (ch - 1) * gap;
      const lines = Array.from({ length: Math.max(1, ch * 2 - 1) }, (_, i) => {
        const ly = y + 22 + i * 14;
        if (ly > y + h - 10) return "";
        const lw = w * (0.35 + ((cx + i * 7) % 5) / 10);
        return `<rect x="${x + 14}" y="${ly}" width="${r1(lw)}" height="3" rx="1.5" fill="${ink.faint}" opacity=".5"/>`;
      }).join("");
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink.card}" stroke="${ink.hair}"/>${brackets(x, y, w, h, ink.muted, 7, 1.5)}${lines}`;
    })
    .join("");
}

function headerLayer(ink: Ink, cls: string, suffix: string) {
  const W = 1200;
  const H = 260;
  const light = shafts(`shaft-${suffix}`, W, H, ink.shaft, cls === "dark" ? 0.06 : 0.5);
  const fade = `<linearGradient id="fx-${suffix}"><stop stop-color="#000"/><stop offset=".2" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="m-${suffix}" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="url(#fx-${suffix})"/></mask>`;
  const bg = `<radialGradient id="bg-${suffix}" cx="50%" cy="0%" r="95%"><stop stop-color="${ink.bg0}"/><stop offset="1" stop-color="${ink.bg1}"/></radialGradient>`;
  // The title block sits on a solid card so the board behind it stays a texture.
  const tx = 330;
  const ty = 62;
  const tw = 540;
  const th = 136;
  const clip = `<clipPath id="c-${suffix}"><rect width="${W}" height="${H}" rx="14"/></clipPath>`;
  return `<g class="${cls}" clip-path="url(#c-${suffix})"><defs>${bg}${light.defs}${fade}${clip}</defs>
<rect width="${W}" height="${H}" fill="url(#bg-${suffix})"/>
<g mask="url(#m-${suffix})" opacity="${cls === "dark" ? 0.55 : 0.6}">${boardMock(ink, 40, 26, 30, 10)}${boardMock(ink, 640, 26, 30, 10)}</g>
${light.beams}
${snow(7, W, H, 140, ink.snow, 0.45)}
<rect x="${tx}" y="${ty}" width="${tw}" height="${th}" fill="${ink.card}" stroke="${ink.hair}"/>
${brackets(tx, ty, tw, th, ink.text, 14, 2.5)}
<text x="${tx + 28}" y="${ty + 32}" font-family="${MONO}" font-size="12" letter-spacing="2" fill="${ink.faint}">● FIW://HOME / HOME</text>
<text x="${tx + 26}" y="${ty + 84}" font-family="${MONO}" font-size="46" font-weight="700" fill="${ink.text}">HomePage</text>
<text x="${tx + 28}" y="${ty + 114}" font-family="${MONO}" font-size="15" fill="${ink.muted}">your new tab, homelabbed.</text>
<text x="${tx + tw - 28}" y="${ty + 84}" text-anchor="end" font-family="${MONO}" font-size="34" fill="${ink.text}">08:22</text>
</g>`;
}

function header() {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="260" viewBox="0 0 1200 260" role="img" aria-labelledby="t d"><title id="t">HomePage</title><desc id="d">HomePage: your new tab, homelabbed. A self-hosted dashboard of live widgets.</desc><style>.light{display:none}@media (prefers-color-scheme: light){.dark{display:none}.light{display:inline}}</style>${headerLayer(DARK, "dark", "d")}${headerLayer(LIGHT, "light", "l")}</svg>\n`;
}

// Feature panels: dark "screens", 600 × 340, one idea each.
const PW = 600;
const PH = 340;

function panel(id: string, title: string, desc: string, body: string) {
  const ink = DARK;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PW}" height="${PH}" viewBox="0 0 ${PW} ${PH}" role="img" aria-labelledby="t-${id} d-${id}"><title id="t-${id}">${title}</title><desc id="d-${id}">${desc}</desc><defs><radialGradient id="bg-${id}" cx="50%" cy="0%" r="100%"><stop stop-color="${ink.bg0}"/><stop offset="1" stop-color="${ink.bg1}"/></radialGradient></defs><rect width="${PW}" height="${PH}" rx="14" fill="url(#bg-${id})"/>${snow(id.length * 31, PW, PH, 60, ink.snow, 0.35)}${body}</svg>\n`;
}

function card(x: number, y: number, w: number, h: number, label: string, ink = DARK, accent = ink.text) {
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ink.card}" stroke="${ink.hair}"/>${brackets(x, y, w, h, accent, 8, 2)}<text x="${x + 14}" y="${y + 22}" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="2" fill="${ink.text}">${label}</text>`;
}

function liveWidgets() {
  const ink = DARK;
  const heat = (() => {
    const rand = rng(3);
    let s = "";
    for (let c = 0; c < 14; c++)
      for (let r = 0; r < 7; r++) {
        const v = rand();
        const fill = v > 0.8 ? ink.text : v > 0.55 ? "#8f8f8c" : v > 0.3 ? "#4a4a48" : "#1d1d1f";
        s += `<rect x="${44 + c * 12}" y="${92 + r * 12}" width="10" height="10" fill="${fill}"/>`;
      }
    return s;
  })();
  const music = `<rect x="320" y="70" width="64" height="64" fill="#2a2a2d"/><path d="M346 116v-28l16-4v26" fill="none" stroke="${ink.text}" stroke-width="3"/><circle cx="342" cy="117" r="5" fill="${ink.text}"/><circle cx="358" cy="111" r="5" fill="${ink.text}"/><text x="398" y="84" font-family="${MONO}" font-size="9" letter-spacing="1.5" fill="${ink.faint}">PLAYING</text><text x="398" y="104" font-family="${MONO}" font-size="15" fill="${ink.text}">Abyssal Plain</text><text x="398" y="122" font-family="${MONO}" font-size="11" fill="${ink.muted}">Lowtide</text>${[
    10, 16, 8, 13,
  ]
    .map((h, i) => `<rect x="${398 + i * 7}" y="${140 - h}" width="4" height="${h}" fill="${ink.text}"/>`)
    .join("")}`;
  const stream = `<rect x="320" y="214" width="236" height="86" fill="#151517" stroke="${ink.hair}"/><text x="438" y="266" text-anchor="middle" font-family="${MONO}" font-size="28" font-weight="700" fill="${ink.text}">live</text><rect x="328" y="222" width="44" height="16" fill="none" stroke="#f87171"/><text x="350" y="234" text-anchor="middle" font-family="${MONO}" font-size="9" fill="#f87171">4.2k</text>`;
  return panel(
    "live",
    "Live widgets",
    "Cards for GitHub activity, music and Twitch streams, updating live.",
    `${card(28, 36, 236, 268, "DEVELOPER")}${heat}<text x="44" y="210" font-family="${MONO}" font-size="11" fill="${ink.text}">fix: keep the clock aligned</text><text x="44" y="226" font-family="${MONO}" font-size="9" fill="${ink.faint}">homepage · main</text><line x1="44" y1="240" x2="248" y2="240" stroke="${ink.hair}"/><text x="44" y="260" font-family="${MONO}" font-size="11" fill="${ink.text}">feat: add marine snow</text><text x="44" y="276" font-family="${MONO}" font-size="9" fill="${ink.faint}">abyssal-shell · main</text>${card(302, 36, 270, 128, "NOW PLAYING")}${music}${card(302, 180, 270, 124, "LIVE NOW")}${stream}<circle cx="552" cy="52" r="4" fill="#4ade80"/>`,
  );
}

function editInPlace() {
  const ink = DARK;
  let grid = "";
  for (let c = 0; c <= 12; c++)
    grid += `<line x1="${36 + c * 44}" y1="36" x2="${36 + c * 44}" y2="304" stroke="${ink.hair}" stroke-dasharray="2 4"/>`;
  for (let r = 0; r <= 6; r++)
    grid += `<line x1="36" y1="${36 + r * 44.6}" x2="564" y2="${36 + r * 44.6}" stroke="${ink.hair}" stroke-dasharray="2 4"/>`;
  const ghost = `<rect x="300" y="170" width="260" height="130" fill="none" stroke="${ink.muted}" stroke-dasharray="6 5"/>`;
  const dragged = `<g transform="translate(286 150) rotate(-2)"><rect width="260" height="130" fill="#141416" stroke="${ink.text}" stroke-width="1.5"/><text x="14" y="24" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="2" fill="${ink.text}">GAME SHELF</text><rect x="14" y="38" width="232" height="44" fill="#2a2a2d"/>${[
    0, 1,
  ]
    .map(
      (i) =>
        `<rect x="14" y="${92 + i * 16}" width="40" height="10" fill="#2a2a2d"/><rect x="62" y="${94 + i * 16}" width="${110 - i * 30}" height="5" fill="${ink.muted}"/>`,
    )
    .join("")}<path d="M244 116l8 8M236 124l16-16" stroke="${ink.text}" stroke-width="2"/></g>`;
  const cursor = `<path d="M420 214l0 26 7-6 5 11 5-2-5-11 9-1Z" fill="${ink.text}" stroke="${ink.bg1}" stroke-width="1.5"/>`;
  return panel(
    "edit",
    "Edit in place",
    "The layout editor: drag a card on the board's grid, pull its corner to resize, and the rest re-tiles.",
    `${grid}${card(36, 36, 220, 120, "DEVELOPER")}${card(264, 36, 300, 120, "NOW PLAYING")}${card(36, 170, 220, 130, "MINECRAFT")}${ghost}${dragged}${cursor}<rect x="36" y="312" width="70" height="16" fill="${ink.text}"/><text x="71" y="324" text-anchor="middle" font-family="${MONO}" font-size="9" fill="${ink.bg1}">EDITING</text><text x="116" y="324" font-family="${MONO}" font-size="9" fill="${ink.faint}">drag to move · corner to resize · E to leave</text>`,
  );
}

function fronts() {
  const looks = [
    {
      name: "Abyssal",
      bg: "#0b0b0c",
      text: "#ededeb",
      accent: "#ededeb",
      font: MONO,
      weight: 700,
      bars: ["#ffffff", "#93b7b0", "#c48e93"],
    },
    {
      name: "Night console",
      bg: "#14100c",
      text: "#f3e9dc",
      accent: "#f59e0b",
      font: "Georgia, 'Times New Roman', serif",
      weight: 700,
      bars: ["#d97706", "#f59e0b", "#fb923c"],
    },
    {
      name: "Lumen",
      bg: "#08121a",
      text: "#e6f6f6",
      accent: "#2dd4bf",
      font: "Inter, system-ui, sans-serif",
      weight: 600,
      bars: ["#2dd4bf", "#60a5fa", "#f472b6"],
    },
    {
      name: "Ambient glass",
      bg: "#1a1530",
      text: "#ece8ff",
      accent: "#a78bfa",
      font: "Inter, system-ui, sans-serif",
      weight: 400,
      bars: ["#a78bfa", "#67e8f9", "#f9a8d4"],
    },
  ];
  const tiles = looks
    .map((l, i) => {
      const x = 28 + (i % 2) * 280;
      const y = 28 + Math.floor(i / 2) * 146;
      const bars = l.bars
        .map((c, j) => `<rect x="${x + 20 + j * 44}" y="${y + 92}" width="38" height="8" fill="${c}"/>`)
        .join("");
      const glass =
        i === 3
          ? `<rect x="${x + 12}" y="${y + 12}" width="240" height="66" rx="12" fill="#ffffff" opacity=".07" stroke="#ffffff" stroke-opacity=".18"/>`
          : "";
      return `<rect x="${x}" y="${y}" width="264" height="132" fill="${l.bg}" stroke="${i === 0 ? "#ededeb" : "#2a2a2c"}"/>${glass}<text x="${x + 20}" y="${y + 52}" font-family="${l.font}" font-size="24" font-weight="${l.weight}" fill="${l.text}">good <tspan fill="${l.accent}">evening</tspan></text>${bars}<text x="${x + 20}" y="${y + 120}" font-family="${MONO}" font-size="10" fill="#9a9a96">${l.name}</text>`;
    })
    .join("");
  return panel(
    "fronts",
    "Fronts and themes",
    "Four built-in fronts: Abyssal, Night console, Lumen and Ambient glass, each fully editable.",
    tiles,
  );
}

await Bun.write(`${OUT}header.svg`, header());
await Bun.write(`${OUT}widgets.svg`, liveWidgets());
await Bun.write(`${OUT}editor.svg`, editInPlace());
await Bun.write(`${OUT}fronts.svg`, fronts());
console.log(`wrote header, widgets, editor and fronts to ${OUT}`);
