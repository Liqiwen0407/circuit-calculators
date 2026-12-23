import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculators, relatedCalculators, CATEGORIES } from '../assets/js/registry.js';
import { VISUAL_META } from '../assets/js/visuals.js';
import { escapeHtml } from '../assets/js/lib.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_NAME = '电路计算器';
const REPO_URL = 'https://github.com/Liqiwen0407/circuit-calculators';
const REPO_LABEL = 'Liqiwen0407/circuit-calculators';
const YEAR = new Date().getFullYear();

const esc = escapeHtml;

const counts = {
  all: calculators.length,
  featured: calculators.filter((t) => t.featured).length,
};
for (const cat of CATEGORIES) counts[cat.id] = calculators.filter((t) => t.category === cat.id).length;

const SEARCH_ICON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>`;
const SUN_ICON = `<svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>`;
const MOON_ICON = `<svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>`;
const EMPTY_ICON = `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="27" cy="27" r="15"/><path d="M38.5 38.5L52 52"/><path d="M21 27h12M27 21v12" opacity=".55"/></svg>`;
const GITHUB_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/></svg>`;

/* Original line icons for the catalogue. They are intentionally simple and
   geometric so the site has its own visual language instead of borrowing a
   vendor's artwork. */
const ICON_SHAPES = {
  ohm: '<circle cx="12" cy="12" r="8"/><path d="M8 15c1.2-3.5 2.5-5.3 4-5.3s2.8 1.8 4 5.3"/>',
  divider: '<path d="M4 5v14M20 5v14M6 8h4l2 4 2-4h4M6 16h12"/>',
  resistor: '<path d="M3 12h4l2-4 3 8 3-8 2 4h4"/>',
  'resistor-network': '<path d="M3 7h4l2 3 3-6 3 6 2-3h4M3 17h4l2-3 3 6 3-6 2 3h4"/>',
  'color-code': '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 5v14M11 5v14M14 5v14M17 5v14"/>',
  led: '<path d="M5 12h5l3-5 3 10 3-5h1"/><path d="M8 5l-2-2M12 4V1M16 5l2-2"/>',
  filter: '<path d="M3 12h3l2-5 3 10 3-7 2 2h5"/>',
  timer: '<rect x="6" y="4" width="12" height="16" rx="2"/><path d="M10 8h4M10 12h4M10 16h4"/>',
  capacitor: '<path d="M8 4v16M16 4v16M3 12h5M16 12h5"/>',
  time: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  pcb: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 16V8h8M8 12h8M12 8v8"/>',
  'pcb-impedance': '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M7 12h3l2-4 2 8 2-4h1"/>',
  'capacitor-network': '<path d="M3 8h5M3 16h5M8 5v6M8 13v6M16 5v6M16 13v6M16 8h5M16 16h5"/>',
  smd: '<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M8 10h8M8 14h5"/>',
  'smd-capacitor': '<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M9 7v10M15 7v10"/>',
  battery: '<rect x="5" y="7" width="14" height="10" rx="2"/><path d="M19 10h2v4h-2M9 10v4M12 9v6M15 11v2"/>',
  discharge: '<path d="M12 3v12M8 11l4 4 4-4M5 20h14"/>',
  current: '<path d="M4 12h12M12 7l5 5-5 5M4 7v10"/>',
  'three-phase': '<path d="M4 17V7M10 17V7M16 17V7M7 9h10M7 15h10"/>',
  reactance: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>',
  attenuator: '<path d="M3 7h5l4 5 4-5h5M3 17h5l4-5 4 5h5"/>',
  inductor: '<path d="M3 12c0-5 3-5 3 0s3 5 3 0 3-5 3 0 3 5 3 0 3-5 3 0"/>',
  wave: '<path d="M3 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/><path d="M12 4v16"/>',
  power: '<path d="M13 3 6 13h5l-1 8 7-10h-5l1-8Z"/>',
  number: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M8 9h8M8 13h4M8 16h8"/>',
  wire: '<path d="M5 5v14M9 5v14M13 5v14M17 5v14"/><path d="M3 8h16M3 16h16"/>',
  temperature: '<path d="M12 5a2 2 0 0 0-2 2v6.2a4 4 0 1 0 4 0V7a2 2 0 0 0-2-2Z"/><path d="M12 9v7"/>',
  length: '<path d="M4 7h16M4 12h16M4 17h16M7 4v16M12 4v16M17 4v16"/>',
  weight: '<path d="M7 8h10l2 11H5L7 8Z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  volume: '<path d="M6 5h12l-1 14H7L6 5Z"/><path d="M5 5h14M9 9h6"/>',
  pressure: '<circle cx="12" cy="13" r="7"/><path d="M12 13l4-3M12 6v2"/>',
  energy: '<path d="M13 3 6 13h5l-1 8 7-10h-5l1-8Z"/>',
  force: '<path d="M4 12h13M13 7l5 5-5 5M7 5v14"/>',
  fraction: '<path d="M5 7h5M14 17h5M4 20 20 4"/><path d="M7 4v6M17 14v6"/>',
  default: '<circle cx="12" cy="12" r="8"/><path d="M8 12h8M12 8v8"/>',
};

function iconMarkup(tool) {
  const shape = ICON_SHAPES[tool.icon] || ICON_SHAPES.default;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shape}</svg>`;
}

const themeInitScript = `<script>(function(){try{var t=localStorage.getItem('calc-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})();</script>`;

function head({ title, description, prefix }) {
  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#09090b">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="website">
<link rel="icon" href="${prefix}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${prefix}assets/css/style.css">
${themeInitScript}
</head>`;
}

function header(prefix) {
  return `<a class="skip-link" href="#main">跳到主要内容</a>
<header class="site-header">
  <div class="container header-inner">
    <a class="brand" href="${prefix}index.html" aria-label="${SITE_NAME} 首页">
      <span class="brand-mark" aria-hidden="true">Ω</span>
      <span class="brand-name">${SITE_NAME}</span>
    </a>
    <nav class="site-nav" aria-label="主导航">
      <a href="${prefix}index.html">工具目录</a>
      <a href="${prefix}index.html?cat=calculator">计算</a>
      <a href="${prefix}index.html?cat=conversion">换算</a>
      <a href="${prefix}index.html?cat=identification">识别</a>
    </nav>
    <button class="theme-toggle" id="theme-toggle" type="button" aria-label="切换深色 / 浅色主题">
      ${SUN_ICON}
      ${MOON_ICON}
    </button>
  </div>
</header>`;
}

function footer() {
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <span>© ${YEAR} ${SITE_NAME}</span>
    <a class="footer-repo" href="${REPO_URL}" target="_blank" rel="noopener noreferrer" aria-label="GitHub 仓库 ${REPO_LABEL}">
      ${GITHUB_ICON}
      <span>${REPO_LABEL}</span>
    </a>
  </div>
</footer>`;
}

function card(tool, index) {
  const search = [tool.title, tool.shortTitle, tool.formula, tool.summary, ...(tool.aliases || []), ...(tool.keywords || []), tool.categoryLabel, tool.id].join(' ').toLowerCase();
  const formula = tool.formula ? `\n          <span class="tool-card-formula">${esc(tool.formula)}</span>` : '';
  return `      <a class="tool-card" href="${tool.href}" data-cat="${tool.category}" data-featured="${tool.featured ? '1' : '0'}" data-search="${esc(search)}" style="--hue:${tool.hue};--i:${index}">
        <span class="tool-icon" aria-hidden="true">${iconMarkup(tool)}</span>
        <span class="tool-card-body">
          <span class="tool-card-title">${esc(tool.shortTitle || tool.title)}</span>${formula}
        </span>
      </a>`;
}

function chips() {
  const homeCategories = [
    ...CATEGORIES.filter((c) => c.id === 'conversion'),
    ...CATEGORIES.filter((c) => c.id === 'calculator'),
    ...CATEGORIES.filter((c) => c.id === 'identification'),
  ];
  const defs = [
    ['all', '全部', counts.all],
    ['featured', '常用', counts.featured],
    ...homeCategories.map((c) => [c.id, c.short, counts[c.id]]),
  ];
  return defs
    .map(([id, label, count], i) => `      <button class="chip${i === 0 ? ' is-active' : ''}" type="button" data-filter="${id}" aria-pressed="${i === 0}">
        <span class="chip-label">${esc(label)}</span><span class="chip-count">${count}</span>
      </button>`)
    .join('\n');
}

function homePage() {
  const title = `${SITE_NAME} · 33 个电子计算与单位换算工具`;
  const description =
    '33 个电子计算与单位换算工具：欧姆定律、分压、色环电阻、SMD 代码、滤波器、555 定时器、PCB 走线与阻抗、单位换算等。';
  return `${head({ title, description, prefix: '' })}
<body data-page="home">
${header('')}
<main id="main">
  <section class="catalog" id="catalog" aria-labelledby="catalog-title">
    <div class="container">
      <div class="catalog-intro">
        <p class="catalog-kicker">ELECTRONICS WORKBENCH</p>
        <h1 id="catalog-title">全部工具</h1>
        <p class="catalog-lead">电路计算、单位换算与器件识别，输入参数实时联动可视化效果图。</p>
      </div>
      <div class="catalog-toolbar">
        <div class="catalog-head">
          <div class="catalog-head-title">工具目录 <span id="result-count" class="catalog-count" aria-live="polite">${counts.all} 个工具</span></div>
          <div class="search-box">
            ${SEARCH_ICON}
            <label class="sr-only" for="search">搜索工具名称、简称或用途</label>
            <span class="search-hint" aria-hidden="true">搜索名称、简称或用途</span>
            <input type="search" id="search" aria-label="搜索工具名称、简称或用途" aria-keyshortcuts="/" autocomplete="off" spellcheck="false">
          </div>
        </div>
        <div class="chips" role="group" aria-label="按分类筛选">
${chips()}
        </div>
      </div>
      <div class="tool-grid" id="tool-grid">
${[
  ['featured', '常用工具', calculators.filter((t) => t.featured)],
  ...CATEGORIES.map((c) => [c.id, c.label, calculators.filter((t) => !t.featured && t.category === c.id)]),
].map(([id, title, tools]) => `        <section class="tool-section" data-section="${id}" aria-labelledby="section-${id}">
          <div class="tool-section-head"><h2 id="section-${id}">${esc(title)}</h2><span class="tool-section-count">${tools.length}</span></div>
          <div class="tool-section-grid">
${tools.map((tool, index) => card(tool, index)).join('\n')}
          </div>
        </section>`).join('\n')}
      </div>
      <div class="empty-state" id="empty-state" hidden>
        ${EMPTY_ICON}
        <h3>没有找到匹配的工具</h3>
        <button class="btn" id="empty-reset" type="button">清除筛选</button>
      </div>
    </div>
  </section>
</main>
${footer()}
<script src="assets/js/bundle.js"></script>
</body>
</html>
`;
}

function wrapTables(html) {
  return html
    .replace(/<table\b/g, '<div class="table-scroll"><table')
    .replace(/<\/table>/g, '</table></div>');
}

function diagramPanel(tool) {
  const meta = VISUAL_META[tool.id] || { title: '实时可视化', badge: 'VISUAL' };
  return `      <section class="panel diagram-panel" aria-label="${esc(meta.title)}">
        <div class="diagram-head">
          <div>
            <h2 class="panel-title">${esc(meta.title)}</h2>
          </div>
          <span class="diagram-badge">${esc(meta.badge)}</span>
        </div>
        <div id="tool-diagram" class="tool-diagram" aria-live="polite"></div>
      </section>`;
}

function toolPage(tool) {
  const title = `${tool.title} | ${SITE_NAME}`;
  const prefix = '../';
  const related = relatedCalculators(tool, 3)
    .map(
      (r) => `        <li>
          <a href="${r.id}.html">
            <span class="related-icon" style="--hue:${r.hue}" aria-hidden="true">${iconMarkup(r)}</span>
            <span class="related-title">${esc(r.shortTitle || r.title)}</span>
          </a>
        </li>`
    )
    .join('\n');
  return `${head({ title, description: tool.summary, prefix })}
<body data-page="calc" data-id="${tool.id}">
${header(prefix)}
<main id="main" class="container page-main">
  <nav class="breadcrumb" aria-label="面包屑">
    <a href="../index.html">全部工具</a>
    <span class="sep" aria-hidden="true">/</span>
    <a href="../index.html?cat=${tool.category}">${esc(tool.categoryLabel)}</a>
    <span class="sep" aria-hidden="true">/</span>
    <span aria-current="page">${esc(tool.title)}</span>
  </nav>

  <header class="tool-head">
    <div class="tool-head-icon" style="--hue:${tool.hue}" aria-hidden="true">${iconMarkup(tool)}</div>
    <h1>${esc(tool.title)}</h1>
  </header>

  <div class="tool-layout">
    <div class="tool-sidebar">
      <section class="panel input-panel" aria-label="输入">
        <div id="tool-input" class="tool-input"></div>
        <noscript><p class="noscript">此计算器需要启用 JavaScript 才能运行。</p></noscript>
      </section>
      <section class="panel related-panel" aria-label="相关工具">
        <h2 class="panel-title">相关工具</h2>
        <ul class="related-list">
${related}
        </ul>
      </section>
    </div>
    <div class="tool-stage">
${diagramPanel(tool)}
      <section class="panel result-panel" aria-label="计算结果">
        <div id="tool-result" class="tool-result" aria-live="polite"></div>
      </section>
    </div>
    <section class="panel notes-panel" aria-label="计算原理与说明">
      <h2 class="panel-title">计算原理与说明</h2>
      <div class="prose">
        ${wrapTables(tool.notes)}
      </div>
    </section>
  </div>
</main>
${footer()}
<script src="${prefix}assets/js/bundle.js"></script>
</body>
</html>
`;
}

function write(rel, content) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content, 'utf8');
  return file;
}

// ---------------------------------------------------------------- build

write('index.html', homePage());
for (const tool of calculators) write(path.join('calculators', `${tool.id}.html`), toolPage(tool));

write(
  'assets/img/favicon.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#09090b"/>
  <rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#3b82f6" stroke-opacity="0.55" stroke-width="2"/>
  <text x="32" y="44" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="36" font-weight="700" fill="#fafafa" text-anchor="middle">Ω</text>
</svg>
`
);

write('robots.txt', `User-agent: *\nAllow: /\n`);

console.log(`Built index.html + ${calculators.length} calculator pages (${calculators.length + 1} HTML files).`);
console.log(`Categories: ${CATEGORIES.map((c) => `${c.label} ${counts[c.id]}`).join(', ')}, 常用 ${counts.featured}`);
