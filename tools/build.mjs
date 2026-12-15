import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculators, relatedCalculators, CATEGORIES } from '../assets/js/registry.js';
import { escapeHtml } from '../assets/js/lib.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SITE_NAME = '电路计算器';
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

const themeInitScript = `<script>(function(){try{var t=localStorage.getItem('calc-theme');if(t!=='dark'&&t!=='light'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}})();</script>`;

function head({ title, description, prefix }) {
  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#4f46e5">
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
      <span class="brand-text">
        <span class="brand-name">${SITE_NAME}</span>
        <span class="brand-tag">电子计算工具箱</span>
      </span>
    </a>
    <nav class="site-nav" aria-label="主导航">
      <a href="${prefix}index.html">全部工具</a>
      <a href="${prefix}index.html?cat=calculator">电路计算</a>
      <a href="${prefix}index.html?cat=conversion">单位换算</a>
      <a href="${prefix}index.html?cat=identification">器件识别</a>
    </nav>
    <button class="theme-toggle" id="theme-toggle" type="button" aria-label="切换深色 / 浅色主题" title="切换主题">
      ${SUN_ICON}
      ${MOON_ICON}
    </button>
  </div>
</header>`;
}

function footer(prefix) {
  return `<footer class="site-footer">
  <div class="container footer-inner">
    <div class="footer-brand">
      <span class="brand-mark brand-mark--sm" aria-hidden="true">Ω</span>
      <span>${SITE_NAME}</span>
    </div>
    <p class="footer-copy">独立实现的纯前端工具集：33 个电子计算与单位换算工具都在浏览器本地运行，输入的数据不会离开你的设备。</p>
    <p class="footer-meta">© ${YEAR} ${SITE_NAME} · 无需登录 · 无追踪</p>
  </div>
</footer>`;
}

function card(tool, index) {
  const search = [tool.title, tool.summary, ...(tool.keywords || []), tool.categoryLabel, tool.id].join(' ').toLowerCase();
  return `      <a class="tool-card" href="${tool.href}" data-cat="${tool.category}" data-featured="${tool.featured ? '1' : '0'}" data-search="${esc(search)}" style="--hue:${tool.hue};--i:${index}">
        <span class="tool-icon" aria-hidden="true">${esc(tool.badge)}</span>
        <span class="tool-card-content">
          <span class="tool-card-title">${esc(tool.title)}</span>
          <span class="tool-card-desc">${esc(tool.summary)}</span>
        </span>
        <span class="tool-card-footer">
          <span class="tool-card-tag">${esc(tool.categoryLabel)}</span>
          <span class="tool-card-arrow" aria-hidden="true">→</span>
        </span>
      </a>`;
}

function chips() {
  const defs = [
    ['all', '全部', counts.all],
    ['featured', '常用', counts.featured],
    ...CATEGORIES.map((c) => [c.id, c.label, counts[c.id]]),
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
    '免费、纯前端的电子计算工具箱：欧姆定律、分压、色环电阻、SMD 代码、滤波器、555 定时器、PCB 走线与阻抗、单位换算等 33 个实时计算器，输入即得结果。';
  return `${head({ title, description, prefix: '' })}
<body data-page="home">
${header('')}
<main id="main">
  <section class="hero">
    <div class="container">
      <div class="hero-inner">
        <span class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>33 个工具 · 3 个分类 · 实时计算</span>
        <h1>电路计算，<br><span class="grad">一眼看懂。</span></h1>
        <p class="hero-copy">从欧姆定律、电阻分压到色环识别、PCB 走线与单位换算，把工程师常用的计算集中在一个页面。输入即得结果，无需安装，也无需登录。</p>
        <div class="search-box">
          ${SEARCH_ICON}
          <input type="search" id="search" placeholder="搜索分压、色环、滤波器…" aria-label="搜索工具" autocomplete="off" spellcheck="false">
          <kbd>/</kbd>
        </div>
        <p class="hero-meta">
          <span>纯前端运行</span>
          <span>数据不出浏览器</span>
          <span>支持深色模式</span>
        </p>
      </div>
    </div>
  </section>

  <section class="catalog" id="catalog" aria-labelledby="catalog-title">
    <div class="container">
      <div class="catalog-head">
        <div>
          <h2 id="catalog-title">全部工具</h2>
          <p class="catalog-sub">选择分类或直接搜索，点击卡片开始计算。</p>
        </div>
        <span class="catalog-count" id="result-count" aria-live="polite">${counts.all} 个工具</span>
      </div>
      <div class="chips" role="group" aria-label="按分类筛选">
${chips()}
      </div>
      <div class="tool-grid" id="tool-grid">
${calculators.map(card).join('\n')}
      </div>
      <div class="empty-state" id="empty-state" hidden>
        ${EMPTY_ICON}
        <h3>没有找到匹配的工具</h3>
        <p>换一个关键词，或者清除筛选后再看看。</p>
        <button class="btn" id="empty-reset" type="button">清除筛选</button>
      </div>
    </div>
  </section>
</main>
${footer('')}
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

function toolPage(tool) {
  const title = `${tool.title} | ${SITE_NAME}`;
  const prefix = '../';
  const related = relatedCalculators(tool, 3)
    .map(
      (r) => `        <li>
          <a href="${r.id}.html">
            <span class="related-icon" style="--hue:${r.hue}" aria-hidden="true">${esc(r.badge)}</span>
            <span class="related-title">${esc(r.title)}</span>
            <span class="related-arrow" aria-hidden="true">→</span>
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
    <div class="tool-head-icon" style="--hue:${tool.hue}" aria-hidden="true">${esc(tool.badge)}</div>
    <div class="tool-head-text">
      <h1>${esc(tool.title)}</h1>
      <p>${esc(tool.summary)}</p>
      <div class="tool-head-meta">
        <span class="tag">${esc(tool.categoryLabel)}</span>
        <span class="tag tag-ghost">${tool.kind === 'convert' ? '实时换算' : '实时计算'}</span>
        <span class="tag tag-ghost">纯前端</span>
      </div>
    </div>
  </header>

  <div class="tool-layout">
    <div class="tool-main">
      <section class="panel input-panel" aria-label="输入">
        <h2 class="panel-title">${tool.kind === 'convert' ? '输入数值' : '输入参数'}</h2>
        <div id="tool-input" class="tool-input"></div>
        <noscript><p class="noscript">此计算器需要启用 JavaScript 才能运行。</p></noscript>
      </section>
      <section class="panel notes-panel" aria-label="计算原理与说明">
        <h2 class="panel-title">计算原理与说明</h2>
        <div class="prose">
          ${wrapTables(tool.notes)}
        </div>
      </section>
    </div>
    <aside class="tool-aside">
      <section class="panel result-panel" aria-label="计算结果">
        <div id="tool-result" class="tool-result" aria-live="polite">
          <div class="result-empty">启用 JavaScript 后显示实时结果。</div>
        </div>
      </section>
      <section class="panel related-panel" aria-label="相关工具">
        <h2 class="panel-title">相关工具</h2>
        <ul class="related-list">
${related}
        </ul>
      </section>
    </aside>
  </div>
</main>
${footer(prefix)}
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
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6366f1"/>
      <stop offset="1" stop-color="#06b6d4"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="url(#g)"/>
  <text x="32" y="45" font-family="Arial, Helvetica, sans-serif" font-size="38" font-weight="700" fill="#ffffff" text-anchor="middle">Ω</text>
</svg>
`
);

write('robots.txt', `User-agent: *\nAllow: /\n`);

console.log(`Built index.html + ${calculators.length} calculator pages (${calculators.length + 1} HTML files).`);
console.log(`Categories: ${CATEGORIES.map((c) => `${c.label} ${counts[c.id]}`).join(', ')}, 常用 ${counts.featured}`);
