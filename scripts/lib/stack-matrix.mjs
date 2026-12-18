import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const USERNAME = process.env.GITHUB_USERNAME || 'josiascardosodias-glitch';
const TOKEN = process.env.GITHUB_TOKEN;

// Linguagem do GitHub (linguist) -> ficha da categoria LANGUAGES.
const LANGUAGE_MAP = {
  HTML: 'HTML',
  CSS: 'CSS',
  JavaScript: 'JAVASCRIPT',
  TypeScript: 'TYPESCRIPT',
  Java: 'JAVA',
  Python: 'PYTHON',
  C: 'C',
  'C++': 'C++',
  Shell: 'SHELL',
  Go: 'GO',
  Rust: 'RUST',
  Kotlin: 'KOTLIN',
  PHP: 'PHP',
};

// Tópico do repositório -> [categoria, ficha].
const TOPIC_MAP = {
  react: ['FRONTEND', 'REACT'],
  vite: ['FRONTEND', 'VITE'],
  bootstrap: ['FRONTEND', 'BOOTSTRAP'],
  tailwindcss: ['FRONTEND', 'TAILWIND CSS'],
  'react-native': ['FRONTEND', 'REACT NATIVE'],
  expo: ['FRONTEND', 'EXPO'],
  remotion: ['FRONTEND', 'REMOTION'],
  nodejs: ['BACKEND & APIs', 'NODE.JS'],
  express: ['BACKEND & APIs', 'EXPRESS'],
  spring: ['BACKEND & APIs', 'SPRING'],
  'google-apps-script': ['BACKEND & APIs', 'APPS SCRIPT'],
  ollama: ['BACKEND & APIs', 'OLLAMA'],
  mysql: ['TOOLS & INFRA', 'MYSQL'],
  docker: ['TOOLS & INFRA', 'DOCKER'],
  'github-actions': ['TOOLS & INFRA', 'GITHUB ACTIONS'],
  vercel: ['TOOLS & INFRA', 'VERCEL'],
};

const CATEGORIES = ['LANGUAGES', 'FRONTEND', 'BACKEND & APIs', 'TOOLS & INFRA'];

async function api(url) {
  const res = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'stack-matrix-generator',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`Erro na API (${res.status}): ${url}`);
  return res.json();
}

// Base curada (scripts/stack.json) + o que aparece nos repositórios públicos.
export async function getStack() {
  const base = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'stack.json'), 'utf-8'));
  const stack = Object.fromEntries(CATEGORIES.map((c) => [c, [...(base[c] ?? [])]]));
  const add = (cat, label) => {
    if (!stack[cat].includes(label)) stack[cat].push(label);
  };

  const repos = (
    await api(`https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner`)
  ).filter((r) => !r.fork && !r.archived);

  for (const repo of repos) {
    for (const topic of repo.topics ?? []) {
      if (TOPIC_MAP[topic]) add(...TOPIC_MAP[topic]);
    }
    const langs = await api(repo.languages_url);
    for (const lang of Object.keys(langs)) {
      if (LANGUAGE_MAP[lang]) add('LANGUAGES', LANGUAGE_MAP[lang]);
    }
  }
  return stack;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const f1 = (n) => n.toFixed(1);
const f2 = (n) => n.toFixed(2);
const f4 = (n) => n.toFixed(4);

// Animação "digitando": a largura do clip cresce em degraus até `target`.
function clipPath(id, x, y, h, target, steps, begin, dur) {
  const keyTimes = Array.from({ length: steps + 1 }, (_, i) => f4(i / steps)).join(';');
  const values = Array.from({ length: steps + 1 }, (_, i) => f1((target * i) / steps)).join(';');
  return `    <clipPath id="${id}">
      <rect x="${x}" y="${y}" width="0" height="${h}">
        <animate attributeName="width" begin="${f2(begin)}s" dur="${f2(dur)}s" fill="freeze" calcMode="discrete"
          keyTimes="${keyTimes}" values="${values}"/>
      </rect>
    </clipPath>`;
}

const CARD_W = 386.8;
const INNER_LEFT = 18;
const INNER_RIGHT = 378;
const PILL_GAP_X = 8;
const PILL_ROW_Y = 52;
const PILL_ROW_PITCH = 31;
const PILL_H = 24;
const GRID_GAP = 17.2;
const COL_X = [0, 404];

const pillWidth = (label) => Math.round(7 * label.length + 32);

// Preenche linha a linha; se a próxima ficha não cabe, procura uma posterior que caiba.
function layoutPills(labels) {
  const queue = labels.map((label) => ({ label, w: pillWidth(label) }));
  const placed = [];
  let row = 0;
  while (queue.length) {
    let x = INNER_LEFT;
    for (let i = 0; i < queue.length; ) {
      const pill = queue[i];
      if (x === INNER_LEFT || x + pill.w <= INNER_RIGHT) {
        placed.push({ ...pill, x, y: PILL_ROW_Y + row * PILL_ROW_PITCH });
        x += pill.w + PILL_GAP_X;
        queue.splice(i, 1);
      } else {
        i += 1;
      }
    }
    row += 1;
  }
  return placed;
}

export function buildStackMatrixSvg(stack) {
  const cards = CATEGORIES.map((cat, i) => {
    const pills = layoutPills(stack[cat]);
    const rows = pills.length ? pills[pills.length - 1].y : PILL_ROW_Y;
    return { cat, i, pills, bottom: rows + PILL_H };
  });

  // Cada linha da grade (2 cards) tem a altura do maior card.
  const gridRows = [cards.slice(0, 2), cards.slice(2, 4)];
  let yCursor = 0;
  for (const row of gridRows) {
    const h = Math.max(...row.map((c) => c.bottom)) + 12.8;
    for (const c of row) {
      c.x = COL_X[row.indexOf(c)];
      c.y = yCursor;
      c.h = h;
    }
    yCursor += h + GRID_GAP;
  }
  const totalH = Math.ceil(yCursor - GRID_GAP + 1.2);

  const clips = [];
  const body = [];
  let pillIdx = 0;
  cards.forEach((c) => {
    const tBegin = 0.25 * c.i;
    clips.push(clipPath(`v3_t_${c.i}`, 16, 12, 22, 200, 16, tBegin, 0.55));
    clips.push(clipPath(`v3_c_${c.i}`, 278, 12, 22, 95, 11, tBegin + 0.25, 0.45));
    const perim = Math.round(2 * (CARD_W + c.h) + 4.8);
    const count = String(c.pills.length).padStart(2, '0');
    const num = String(c.i + 1).padStart(2, '0');
    const lines = [];
    lines.push(`  <g transform="translate(${c.x}, ${f1(c.y).replace(/\.0$/, '')})">`);
    lines.push(`    <rect x="0.6" y="0.6" width="${CARD_W}" height="${f1(c.h)}" rx="12" fill="#100c19" stroke="#361854" stroke-width="1.2"/>`);
    lines.push(`    <rect x="0.6" y="0.6" width="${CARD_W}" height="${f1(c.h)}" rx="12" fill="none" stroke="#d946ef" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="130 ${perim - 130}" opacity="0.9"><animate attributeName="stroke-dashoffset" from="${-240 * c.i}" to="${-240 * c.i - perim}" dur="4.5s" repeatCount="indefinite"/></rect>`);
    lines.push(`    <g clip-path="url(#v3_t_${c.i})"><text x="18" y="27" fill="#e778f9" font-family="monospace" font-size="12" font-weight="bold" letter-spacing="0.8">${num} // ${esc(c.cat)}</text></g>`);
    lines.push(`    <g clip-path="url(#v3_c_${c.i})"><text x="370" y="27" text-anchor="end" fill="#b87fd6" font-family="monospace" font-size="10.5" letter-spacing="0.5">${count} MODULES</text></g>`);
    lines.push(`    <line x1="18" y1="38" x2="370" y2="38" stroke="#361854" stroke-width="1"/>`);
    const tb = (0.4 * c.i).toFixed(1);
    lines.push(`    <line x1="18" y1="38" x2="118" y2="38" stroke="#e778f9" stroke-width="1.5" stroke-linecap="round"><animate attributeName="x1" values="18;270;18" dur="3.8s" begin="${tb}s" repeatCount="indefinite"/><animate attributeName="x2" values="118;370;118" dur="3.8s" begin="${tb}s" repeatCount="indefinite"/></line>`);
    c.pills.forEach((p, j) => {
      const pid = `v3_p_${c.i}_${j}`;
      const n = p.label.length;
      clips.push(clipPath(pid, 22, 3, 18, 7 * n + 10, n, 0.35 + 0.12 * pillIdx + 0.25 * 0, 0.4));
      pillIdx += 1;
      lines.push(`    <g transform="translate(${p.x}, ${p.y})"><rect x="0" y="0" width="${p.w}" height="${PILL_H}" rx="5" fill="#161122" stroke="#382252" stroke-width="1"/><circle cx="13" cy="12" r="2.7" fill="#a020f0"/><g clip-path="url(#${pid})"><text x="23" y="15.8" fill="#f3e7ff" font-family="monospace" font-size="11" font-weight="bold" letter-spacing="0.6">${esc(p.label)}</text></g></g>`);
    });
    lines.push('  </g>');
    body.push(lines.join('\n'));
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 792 ${totalH}" width="792" height="${totalH}" role="img" aria-label="Stack Matrix - Cyber Border Tracer">
  <defs>
${clips.join('\n')}
  </defs>
${body.join('\n')}
</svg>
`;
}

export function renderStackMatrix(stack) {
  fs.mkdirSync('assets', { recursive: true });
  fs.writeFileSync('assets/stack-matrix.svg', buildStackMatrixSvg(stack), 'utf-8');
}
