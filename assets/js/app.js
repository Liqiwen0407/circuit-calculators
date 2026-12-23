import { getCalculator } from './registry.js';
import {
  fmt, engineer, parseNumber, VOLT_UNITS, AMP_UNITS, OHM_UNITS, POWER_UNITS, CAP_UNITS, IND_UNITS, FREQ_UNITS, TIME_UNITS,
} from './lib.js';

/* ---------------------------------------------------------------- tiny DOM helpers */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function h(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function stripUnit(raw, unit) {
  let s = String(raw ?? '').trim();
  if (!unit) return s;
  const unitText = String(unit);
  const candidates = [unitText, unitText.replace(/µ/g, 'u'), unitText.replace(/\s+/g, '')];
  for (const c of candidates) {
    if (c && s.endsWith(c)) { s = s.slice(0, -c.length).trim(); break; }
  }
  return s;
}

function valueText(row) {
  const unit = row.unit ? ` ${row.unit}` : '';
  if (typeof row.value === 'number') {
    if (Number.isNaN(row.value)) return '—';
    if (!Number.isFinite(row.value)) return row.value > 0 ? '∞' : '—';
    return `${fmt(row.value, 7)}${unit}`;
  }
  return `${row.value ?? '—'}${unit}`;
}

/* ---------------------------------------------------------------- primary result units */

const SUPERSCRIPT_DIGITS = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-',
};

const PRIMARY_UNIT_FAMILIES = {
  voltage: { units: VOLT_UNITS, digits: 6 },
  current: { units: AMP_UNITS, digits: 6 },
  resistance: { units: OHM_UNITS, digits: 6 },
  power: { units: POWER_UNITS, digits: 6 },
  apparentPower: {
    units: [{ factor: 1, label: 'VA' }, { factor: 1e3, label: 'kVA' }, { factor: 1e6, label: 'MVA' }],
    digits: 6,
  },
  capacitance: { units: CAP_UNITS, digits: 6 },
  frequency: { units: FREQ_UNITS, digits: 6 },
  time: { units: TIME_UNITS, digits: 6 },
  pcbLength: {
    units: [{ factor: 1, label: 'mm' }, { factor: 0.0254, label: 'mil' }, { factor: 0.001, label: 'µm' }, { factor: 25.4, label: 'in' }],
    digits: 4,
  },
  wireLength: {
    units: [{ factor: 0.001, label: 'µm' }, { factor: 0.0254, label: 'mil' }, { factor: 1, label: 'mm' }, { factor: 25.4, label: 'in' }],
    digits: 4,
  },
  wavelength: {
    units: [{ factor: 1e-6, label: 'µm' }, { factor: 0.001, label: 'mm' }, { factor: 0.01, label: 'cm' }, { factor: 1, label: 'm' }, { factor: 1000, label: 'km' }],
    digits: 6,
  },
  batteryTime: {
    units: [{ factor: 1, label: '小时' }, { factor: 24, label: '天' }, { factor: 168, label: '周' }, { factor: 720, label: '月' }, { factor: 8760, label: '年' }],
    digits: 5,
  },
};

const PRIMARY_UNIT_RULES = [
  [/^预计电池续航时间$/, 'batteryTime'],
  [/^电压 V$/, 'voltage'],
  [/Vout$/, 'voltage'],
  [/^电流 I$/, 'current'],
  [/^电阻 R$/, 'resistance'],
  [/^功率 P$/, 'power'],
  [/^有功功率 P$/, 'power'],
  [/^视在功率 S$/, 'apparentPower'],
  [/总电阻/, 'resistance'],
  [/总电容/, 'capacitance'],
  [/^电阻值$/, 'resistance'],
  [/^电容值$/, 'capacitance'],
  [/^所需串联电阻$/, 'resistance'],
  [/^截止频率/, 'frequency'],
  [/^输出脉冲宽度/, 'time'],
  [/^输出频率/, 'frequency'],
  [/^时间常数/, 'time'],
  [/^外层所需走线宽度$/, 'pcbLength'],
  [/^所需走线宽度 w$/, 'pcbLength'],
  [/^特性阻抗 Z0$/, 'resistance'],
  [/^所需的放电电阻$/, 'resistance'],
  [/^达到安全电压所需时间$/, 'time'],
  [/^等效并联电阻/, 'resistance'],
  [/^容抗/, 'resistance'],
  [/^感抗/, 'resistance'],
  [/^R1$/, 'resistance'],
  [/^波长 λ$/, 'wavelength'],
  [/^频率 f$/, 'frequency'],
  [/^直径$/, 'wireLength'],
];

const primaryUnitSelections = new Map();

function primaryUnitFamily(label) {
  for (const [pattern, familyId] of PRIMARY_UNIT_RULES) {
    if (pattern.test(label)) return { id: familyId, ...PRIMARY_UNIT_FAMILIES[familyId] };
  }
  return null;
}

function parseDisplayNumber(text) {
  const s = String(text ?? '').trim().replace(/,/g, '');
  if (!s) return NaN;
  const sci = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+))×10([⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+)$/.exec(s);
  if (sci) {
    const exponent = sci[2].split('').map((ch) => SUPERSCRIPT_DIGITS[ch] ?? '').join('');
    const mantissa = Number(sci[1]);
    return exponent === '' ? NaN : mantissa * 10 ** Number(exponent);
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

function parseDisplayValue(text, units) {
  const s = String(text ?? '').trim();
  if (!s || s === '—' || s === '∞') return null;
  const sorted = [...units].sort((a, b) => b.label.length - a.label.length);
  for (const unit of sorted) {
    if (!s.endsWith(unit.label)) continue;
    const numText = s.slice(0, -unit.label.length).trim();
    const value = parseDisplayNumber(numText);
    if (Number.isFinite(value)) return { value, numText, unit };
  }
  return null;
}

function primaryDisplayFor(primary, toolId) {
  const family = primaryUnitFamily(primary.label);
  if (!family) return null;
  const parsed = parseDisplayValue(primary.value, family.units);
  if (!parsed) return null;
  const key = `${toolId || ''}|${family.id}`;
  const storedLabel = primaryUnitSelections.get(key);
  const selectedUnit = family.units.find((u) => u.label === storedLabel) || parsed.unit;
  let numberText;
  if (selectedUnit.label === parsed.unit.label) {
    numberText = parsed.numText;
  } else {
    const converted = (parsed.value * parsed.unit.factor) / selectedUnit.factor;
    numberText = fmt(converted, family.digits);
  }
  return { family, parsed, selectedUnit, numberText, key };
}

function formatConverted(value) {
  if (typeof value !== 'number') return String(value ?? '—');
  if (Number.isNaN(value)) return '—';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '—';
  return fmt(value, 7);
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fall through */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

function makeCopyButton(getText) {
  const btn = h('button', 'copy-btn', '复制');
  btn.type = 'button';
  btn.setAttribute('aria-label', '复制计算结果');
  btn.addEventListener('click', async () => {
    const ok = await copyText(getText());
    btn.textContent = ok ? '已复制' : '复制失败';
    btn.classList.toggle('is-copied', ok);
    window.setTimeout(() => {
      btn.textContent = '复制';
      btn.classList.remove('is-copied');
    }, 1600);
  });
  return btn;
}

function resultHead(getCopyText) {
  if (!getCopyText) return null;
  const head = h('div', 'result-head');
  head.append(makeCopyButton(getCopyText));
  return head;
}

/* ---------------------------------------------------------------- theme */

function initTheme() {
  const btn = $('#theme-toggle');
  if (!btn) return;
  btn.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('calc-theme', next); } catch { /* ignore */ }
  });
}

/* ---------------------------------------------------------------- home / catalog */

function initHome() {
  const grid = $('#tool-grid');
  if (!grid) return;
  const cards = $$('.tool-card', grid);
  const sections = $$('.tool-section', grid);
  const chips = $$('.chip');
  const search = $('#search');
  const searchBox = search ? search.closest('.search-box') : null;
  const countEl = $('#result-count');
  const empty = $('#empty-state');
  const reset = $('#empty-reset');
  const validFilters = new Set(chips.map((c) => c.dataset.filter));
  const params = new URLSearchParams(window.location.search);
  const state = { cat: params.get('cat') || 'all', q: params.get('q') || '' };
  if (!validFilters.has(state.cat)) state.cat = 'all';
  if (search) search.value = state.q;
  if (searchBox) searchBox.classList.toggle('has-value', Boolean(state.q.trim()));

  function normalizeSearch(value) {
    return String(value ?? '')
      .toLowerCase()
      .replace(/[，。；：、/\\|+_\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchesSearch(card, query) {
    if (!query) return true;
    const terms = normalizeSearch(query).split(' ').filter(Boolean);
    const haystack = normalizeSearch(card.dataset.search || '');
    const compact = haystack.replace(/\s/g, '');
    return terms.every((term) => haystack.includes(term) || compact.includes(term.replace(/\s/g, '')));
  }

  function updateUrl() {
    const p = new URLSearchParams();
    if (state.cat !== 'all') p.set('cat', state.cat);
    if (state.q.trim()) p.set('q', state.q.trim());
    const qs = p.toString();
    const url = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
    try { window.history.replaceState(null, '', url); } catch { /* ignore */ }
  }

  function apply() {
    const q = state.q.trim();
    let shown = 0;
    for (const card of cards) {
      const cat = card.dataset.cat;
      const featured = card.dataset.featured === '1';
      const catOk = state.cat === 'all' || (state.cat === 'featured' ? featured : cat === state.cat);
      const textOk = matchesSearch(card, q);
      const show = catOk && textOk;
      card.hidden = !show;
      if (show) shown += 1;
    }
    for (const section of sections) {
      section.hidden = !$$('.tool-card:not([hidden])', section).length;
    }
    for (const chip of chips) {
      const active = chip.dataset.filter === state.cat;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-pressed', String(active));
    }
    if (countEl) countEl.textContent = q ? `找到 ${shown} 个工具` : `${shown} 个工具`;
    if (empty) empty.hidden = shown !== 0;
    updateUrl();
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.cat = chip.dataset.filter;
      apply();
    });
  });

  if (search) {
    search.addEventListener('input', () => {
      state.q = search.value;
      if (searchBox) searchBox.classList.toggle('has-value', Boolean(state.q.trim()));
      apply();
    });
    search.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        state.q = '';
        search.value = '';
          if (searchBox) searchBox.classList.remove('has-value');
        apply();
      }
    });
  }

  if (reset) {
    reset.addEventListener('click', () => {
      state.cat = 'all';
      state.q = '';
      if (search) search.value = '';
        if (searchBox) searchBox.classList.remove('has-value');
      apply();
      if (search) search.focus();
    });
  }

  document.addEventListener('keydown', (ev) => {
    const target = ev.target;
    const typing = target instanceof HTMLElement && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
    if (ev.key === '/' && !typing && search) {
      ev.preventDefault();
      search.focus();
      search.select();
    }
  });

  apply();
}

/* ---------------------------------------------------------------- calculator pages */

function initCalcPage() {
  const id = document.body.dataset.id;
  const tool = getCalculator(id);
  const inputRoot = $('#tool-input');
  const resultRoot = $('#tool-result');
  if (!tool || !inputRoot || !resultRoot) return;
  if (tool.kind === 'convert') {
    initConverter(tool, inputRoot, resultRoot);
  } else {
    initCalculator(tool, inputRoot, resultRoot, $('#tool-diagram'));
  }
}

function svgText(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resistorValueText(value) {
  return Number.isFinite(value) ? engineer(value, OHM_UNITS) : '—';
}

function resistorVerticalSvg(x, index, value) {
  const label = `R${index + 1}`;
  return `<g class="schematic-component">
    <line class="schematic-wire" x1="${x}" y1="44" x2="${x}" y2="64" />
    <path class="schematic-resistor" d="M ${x} 64 l -9 11 18 11 -18 11 18 11 -18 11 9 11" />
    <line class="schematic-wire" x1="${x}" y1="130" x2="${x}" y2="184" />
    <circle class="schematic-node" cx="${x}" cy="44" r="4" />
    <circle class="schematic-node" cx="${x}" cy="184" r="4" />
    <text class="schematic-label" x="${x}" y="27">${svgText(label)}</text>
    <text class="schematic-value" x="${x}" y="211">${svgText(resistorValueText(value))}</text>
  </g>`;
}

function resistorHorizontalSvg(x, index, value) {
  const label = `R${index + 1}`;
  return `<g class="schematic-component">
    <line class="schematic-wire" x1="${x}" y1="86" x2="${x + 22}" y2="86" />
    <path class="schematic-resistor" d="M ${x + 22} 86 l 10 -9 10 18 10 -18 10 18 10 -18 10 9" />
    <line class="schematic-wire" x1="${x + 82}" y1="86" x2="${x + 104}" y2="86" />
    <text class="schematic-label" x="${x + 52}" y="47">${svgText(label)}</text>
    <text class="schematic-value" x="${x + 52}" y="124">${svgText(resistorValueText(value))}</text>
  </g>`;
}

function capacitorVerticalSvg(x, index, value) {
  const label = `C${index + 1}`;
  return `<g class="schematic-component">
    <line class="schematic-wire" x1="${x}" y1="44" x2="${x}" y2="92" />
    <line class="schematic-capacitor" x1="${x - 16}" y1="92" x2="${x + 16}" y2="92" />
    <line class="schematic-capacitor" x1="${x - 16}" y1="106" x2="${x + 16}" y2="106" />
    <line class="schematic-wire" x1="${x}" y1="106" x2="${x}" y2="184" />
    <circle class="schematic-node" cx="${x}" cy="44" r="4" />
    <circle class="schematic-node" cx="${x}" cy="184" r="4" />
    <text class="schematic-label" x="${x}" y="27">${svgText(label)}</text>
    <text class="schematic-value" x="${x}" y="211">${svgText(Number.isFinite(value) ? engineer(value, CAP_UNITS) : '—')}</text>
  </g>`;
}

function renderSchematic(root, title, description, width, height, markup) {
  if (!root) return;
  root.innerHTML = `<div class="schematic-scroll"><svg class="schematic" role="img" aria-labelledby="schematic-title schematic-desc" viewBox="0 0 ${width} ${height}" style="min-width:${Math.min(width, 920)}px">
    <title id="schematic-title">${svgText(title)}</title>
    <desc id="schematic-desc">${svgText(description)}</desc>
    ${markup}
  </svg></div>`;
}

function renderResistorDiagram(root, mode, resistorValues) {
  if (!root) return;
  const values = Array.isArray(resistorValues) ? resistorValues : [];
  if (!values.length) {
    root.innerHTML = '<div class="diagram-empty">添加电阻后显示电路图。</div>';
    return;
  }

  const count = values.length;
  const isParallel = mode !== 'series';
  const parallelGap = 88;
  const seriesGap = 128;
  const width = isParallel ? Math.max(360, 120 + count * parallelGap) : Math.max(360, 80 + count * seriesGap);
  const height = isParallel ? 236 : 154;
  const title = isParallel ? '并联电阻电路图' : '串联电阻电路图';
  const parallelX = (index) => 40 + ((width - 80) / (count + 1)) * (index + 1);
  const seriesStart = count > 1 ? 40 : (width - 104) / 2;
  const seriesStep = count > 1 ? (width - 80 - 104) / (count - 1) : 0;
  const seriesX = (index) => seriesStart + seriesStep * index;
  const components = isParallel
    ? values.map((value, index) => resistorVerticalSvg(parallelX(index), index, value)).join('')
    : values.map((value, index) => resistorHorizontalSvg(seriesX(index), index, value)).join('');
  const wires = isParallel
    ? `<line class="schematic-wire schematic-rail" x1="28" y1="44" x2="${width - 28}" y2="44" />
       <line class="schematic-wire schematic-rail" x1="28" y1="184" x2="${width - 28}" y2="184" />
       <circle class="schematic-terminal" cx="28" cy="44" r="6" />
       <circle class="schematic-terminal" cx="28" cy="184" r="6" />
       <circle class="schematic-terminal" cx="${width - 28}" cy="44" r="6" />
       <circle class="schematic-terminal" cx="${width - 28}" cy="184" r="6" />`
    : `<line class="schematic-wire" x1="28" y1="86" x2="${seriesX(0)}" y2="86" />
       ${values.slice(0, -1).map((_, index) => `<line class="schematic-wire" x1="${seriesX(index) + 104}" y1="86" x2="${seriesX(index + 1)}" y2="86" />`).join('')}
       <line class="schematic-wire" x1="${seriesX(count - 1) + 104}" y1="86" x2="${width - 28}" y2="86" />
       <circle class="schematic-terminal" cx="28" cy="86" r="6" />
       <circle class="schematic-terminal" cx="${width - 28}" cy="86" r="6" />`;
  renderSchematic(root, title, `${count} 个电阻，${isParallel ? '并联' : '串联'}连接。`, width, height, `${wires}${components}`);
}

function renderCapacitorDiagram(root, mode, capacitorValues) {
  const values = Array.isArray(capacitorValues) ? capacitorValues : [];
  if (!values.length) {
    root.innerHTML = '<div class="diagram-empty">添加电容后显示电路图。</div>';
    return;
  }
  const count = values.length;
  const isParallel = mode !== 'series';
  const gap = 88;
  const width = Math.max(360, 120 + count * gap);
  const components = isParallel
    ? values.map((value, index) => capacitorVerticalSvg(40 + ((width - 80) / (count + 1)) * (index + 1), index, value)).join('')
    : values.map((value, index) => {
        const x = 40 + index * 128;
        return `<g class="schematic-component">
          <line class="schematic-wire" x1="${x}" y1="86" x2="${x + 42}" y2="86" />
          <line class="schematic-capacitor" x1="${x + 42}" y1="68" x2="${x + 42}" y2="104" />
          <line class="schematic-capacitor" x1="${x + 56}" y1="68" x2="${x + 56}" y2="104" />
          <line class="schematic-wire" x1="${x + 56}" y1="86" x2="${x + 104}" y2="86" />
          <text class="schematic-label" x="${x + 49}" y="47">${svgText(`C${index + 1}`)}</text>
          <text class="schematic-value" x="${x + 49}" y="124">${svgText(Number.isFinite(value) ? engineer(value, CAP_UNITS) : '—')}</text>
        </g>`;
      }).join('');
  let wires;
  if (isParallel) {
    wires = `<line class="schematic-wire schematic-rail" x1="28" y1="44" x2="${width - 28}" y2="44" />
      <line class="schematic-wire schematic-rail" x1="28" y1="184" x2="${width - 28}" y2="184" />
      <circle class="schematic-terminal" cx="28" cy="44" r="6" /><circle class="schematic-terminal" cx="${width - 28}" cy="44" r="6" />
      <circle class="schematic-terminal" cx="28" cy="184" r="6" /><circle class="schematic-terminal" cx="${width - 28}" cy="184" r="6" />`;
  } else {
    const seriesWidth = Math.max(360, 80 + count * 128);
    const start = 40;
    const step = count > 1 ? (seriesWidth - 80 - 104) / (count - 1) : 0;
    const xs = values.map((_, index) => start + step * index);
    const seriesComponents = values.map((value, index) => {
      const x = xs[index];
      return `<g class="schematic-component">
        <line class="schematic-wire" x1="${x}" y1="86" x2="${x + 42}" y2="86" />
        <line class="schematic-capacitor" x1="${x + 42}" y1="68" x2="${x + 42}" y2="104" />
        <line class="schematic-capacitor" x1="${x + 56}" y1="68" x2="${x + 56}" y2="104" />
        <line class="schematic-wire" x1="${x + 56}" y1="86" x2="${x + 104}" y2="86" />
        <text class="schematic-label" x="${x + 49}" y="47">${svgText(`C${index + 1}`)}</text>
        <text class="schematic-value" x="${x + 49}" y="124">${svgText(Number.isFinite(value) ? engineer(value, CAP_UNITS) : '—')}</text>
      </g>`;
    }).join('');
    const seriesWires = [`<line class="schematic-wire" x1="28" y1="86" x2="${xs[0]}" y2="86" />`];
    for (let index = 0; index < xs.length - 1; index += 1) {
      seriesWires.push(`<line class="schematic-wire" x1="${xs[index] + 104}" y1="86" x2="${xs[index + 1]}" y2="86" />`);
    }
    seriesWires.push(`<line class="schematic-wire" x1="${xs[xs.length - 1] + 104}" y1="86" x2="${seriesWidth - 28}" y2="86" />`);
    renderSchematic(root, '串联电容电路图', `${count} 个电容，串联连接。`, seriesWidth, 154, `${seriesWires.join('')}<circle class="schematic-terminal" cx="28" cy="86" r="6" /><circle class="schematic-terminal" cx="${seriesWidth - 28}" cy="86" r="6" />${seriesComponents}`);
    return;
  }
  renderSchematic(root, '并联电容电路图', `${count} 个电容，并联连接。`, width, 236, `${wires}${components}`);
}

function renderVoltageDividerDiagram(root, values) {
  const r3 = Number.isFinite(values.r3) && values.r3 > 0;
  const source = Number.isFinite(values.v1) ? engineer(values.v1, VOLT_UNITS) : 'Vin';
  const base = `<line class="schematic-wire" x1="66" y1="72" x2="214" y2="72" />
    <line class="schematic-wire" x1="66" y1="72" x2="66" y2="104" /><line class="schematic-wire" x1="66" y1="176" x2="66" y2="208" />
    <line class="schematic-wire schematic-rail" x1="66" y1="208" x2="390" y2="208" />
    <line class="schematic-wire" x1="214" y1="132" x2="360" y2="132" />
    <circle class="schematic-terminal" cx="66" cy="72" r="6" /><circle class="schematic-terminal" cx="66" cy="208" r="6" />
    <circle class="schematic-node" cx="214" cy="132" r="5" />
    <path class="schematic-source" d="M66 104v72M58 120h16M58 160h16" />
    <text class="schematic-label" x="66" y="94">${svgText(source)}</text>
    <text class="schematic-label" x="365" y="124">Vout</text>
    <text class="schematic-value" x="365" y="148">分压节点</text>
    <path class="schematic-ground" d="M214 208v12M200 220h28M204 226h20M209 232h14" />`;
  const r1 = `<g class="schematic-component"><line class="schematic-wire" x1="214" y1="72" x2="214" y2="86" /><path class="schematic-resistor" d="M214 86l-9 8 18 8-18 8 18 8-9 8" /><line class="schematic-wire" x1="214" y1="126" x2="214" y2="132" /><text class="schematic-label" x="245" y="94">R1</text><text class="schematic-value" x="245" y="111">${svgText(resistorValueText(values.r1))}</text></g>`;
  const r2 = `<g class="schematic-component"><line class="schematic-wire" x1="214" y1="132" x2="214" y2="146" /><path class="schematic-resistor" d="M214 146l-9 8 18 8-18 8 18 8-9 8" /><line class="schematic-wire" x1="214" y1="186" x2="214" y2="208" /><text class="schematic-label" x="245" y="154">R2</text><text class="schematic-value" x="245" y="171">${svgText(resistorValueText(values.r2))}</text></g>`;
  const load = r3 ? `<g class="schematic-component"><line class="schematic-wire" x1="310" y1="132" x2="310" y2="146" /><path class="schematic-resistor" d="M310 146l-9 8 18 8-18 8 18 8-9 8" /><line class="schematic-wire" x1="310" y1="186" x2="310" y2="208" /><text class="schematic-label" x="340" y="154">R3</text><text class="schematic-value" x="340" y="171">${svgText(resistorValueText(values.r3))}</text></g>` : '<text class="schematic-optional" x="310" y="169">可选负载 R3</text>';
  renderSchematic(root, '分压器电路图', r3 ? 'R1 与 R2、R3 组成带载分压器。' : 'R1 与 R2 组成基础分压器，可添加负载 R3。', 430, 250, `${base}${r1}${r2}${load}`);
}

function renderCurrentDividerDiagram(root, values) {
  const resistors = Array.isArray(values.values) ? values.values : [];
  const count = Math.max(1, resistors.length);
  const width = Math.max(360, 150 + count * 88);
  const xs = resistors.map((_, index) => 100 + ((width - 150) / (count + 1)) * (index + 1));
  const source = `<circle class="schematic-source-circle" cx="42" cy="114" r="24" /><path class="schematic-source-arrow" d="M42 128v-28M34 108l8-8 8 8" /><text class="schematic-label" x="42" y="157">I总</text>
    <line class="schematic-wire" x1="42" y1="44" x2="42" y2="90" /><line class="schematic-wire" x1="42" y1="138" x2="42" y2="184" />`;
  const branches = resistors.map((value, index) => resistorVerticalSvg(xs[index], index, value)).join('');
  const rails = `<line class="schematic-wire schematic-rail" x1="42" y1="44" x2="${width - 28}" y2="44" /><line class="schematic-wire schematic-rail" x1="42" y1="184" x2="${width - 28}" y2="184" /><circle class="schematic-terminal" cx="${width - 28}" cy="44" r="6" /><circle class="schematic-terminal" cx="${width - 28}" cy="184" r="6" />`;
  renderSchematic(root, '分流器电路图', `${resistors.length} 条并联支路，电流会按电阻值分配。`, width, 236, `${rails}${source}${branches}`);
}

function renderFilterDiagram(root, values) {
  const circuit = values.circuit || 'RC';
  const pass = values.pass || 'low';
  const lowPass = pass === 'low';
  const pair = {
    RC: lowPass ? ['R', 'C'] : ['C', 'R'],
    RL: lowPass ? ['R', 'L'] : ['L', 'R'],
    LC: lowPass ? ['L', 'C'] : ['C', 'L'],
  }[circuit] || ['R', 'C'];
  const units = { R: OHM_UNITS, C: CAP_UNITS, L: IND_UNITS };
  const valueFor = (type) => engineer(values[type.toLowerCase()], units[type]);
  const seriesType = pair[0];
  const shuntType = pair[1];
  const seriesValue = valueFor(seriesType);
  const shuntValue = valueFor(shuntType);
  const seriesMarkup = seriesType === 'R'
    ? '<line class="schematic-wire" x1="132" y1="96" x2="154" y2="96" /><path class="schematic-resistor" d="M154 96l10-9 10 18 10-18 10 18 10-18 10 9" /><line class="schematic-wire" x1="214" y1="96" x2="232" y2="96" />'
    : seriesType === 'C'
      ? '<line class="schematic-wire" x1="132" y1="96" x2="169" y2="96" /><line class="schematic-capacitor" x1="169" y1="78" x2="169" y2="114" /><line class="schematic-capacitor" x1="183" y1="78" x2="183" y2="114" /><line class="schematic-wire" x1="183" y1="96" x2="232" y2="96" />'
      : '<line class="schematic-wire" x1="132" y1="96" x2="154" y2="96" /><path class="schematic-inductor" d="M154 96c0-18 14-18 14 0s14 18 14 0 14-18 14 0 14 18 14 0" /><line class="schematic-wire" x1="210" y1="96" x2="232" y2="96" />';
  const shuntMarkup = shuntType === 'R'
    ? '<line class="schematic-wire" x1="232" y1="96" x2="232" y2="116" /><path class="schematic-resistor" d="M232 116l-9 8 18 8-18 8 18 8-18 8 9 8" /><line class="schematic-wire" x1="232" y1="164" x2="232" y2="176" />'
    : shuntType === 'C'
      ? '<line class="schematic-wire" x1="232" y1="96" x2="232" y2="126" /><line class="schematic-capacitor" x1="216" y1="126" x2="248" y2="126" /><line class="schematic-capacitor" x1="216" y1="140" x2="248" y2="140" /><line class="schematic-wire" x1="232" y1="140" x2="232" y2="176" />'
      : '<line class="schematic-wire" x1="232" y1="96" x2="232" y2="116" /><path class="schematic-inductor" d="M232 116c-18 0-18 10 0 10s18 10 0 10-18 10 0 10 18 10 0 10" /><line class="schematic-wire" x1="232" y1="156" x2="232" y2="176" />';
  const labelMarkup = `<text class="schematic-label" x="184" y="54">${seriesType}</text><text class="schematic-value" x="184" y="70">${svgText(seriesValue)}</text><text class="schematic-label" x="278" y="130">${shuntType}</text><text class="schematic-value" x="278" y="146">${svgText(shuntValue)}</text>`;
  const topology = `<line class="schematic-wire" x1="36" y1="96" x2="132" y2="96" /><line class="schematic-wire" x1="232" y1="96" x2="390" y2="96" /><path class="schematic-ground" d="M232 176v10M218 186h28M222 192h20M227 198h10" />`;
  renderSchematic(root, `${lowPass ? '低通' : '高通'} ${circuit} 滤波器`, `${lowPass ? '低通' : '高通'} ${circuit} 滤波器拓扑图。`, 430, 220, `<circle class="schematic-terminal" cx="36" cy="96" r="6" /><circle class="schematic-terminal" cx="390" cy="96" r="6" /><text class="schematic-label" x="36" y="76">Vin</text><text class="schematic-label" x="390" y="76">Vout</text>${topology}${seriesMarkup}${shuntMarkup}${labelMarkup}`);
}

function renderLedDiagram(root, values) {
  const count = Number.isFinite(Number(values.count)) ? Math.max(1, Math.round(Number(values.count))) : 1;
  const width = Math.max(420, 150 + count * 92);
  const ledMarkup = Array.from({ length: count }, (_, index) => {
    const x = 96 + index * 92;
    return `<g class="schematic-component"><path class="schematic-led" d="M${x} 95h18l12-14v28L114 95h-18Z" /><line class="schematic-led" x1="${x + 40}" y1="78" x2="${x + 49}" y2="69" /><line class="schematic-led" x1="${x + 48}" y1="84" x2="${x + 57}" y2="75" /><text class="schematic-label" x="${x + 26}" y="57">LED${index + 1}</text></g>`;
  }).join('');
  const resistorX = 96 + count * 92;
  const markup = `<circle class="schematic-source-circle" cx="38" cy="95" r="22" /><path class="schematic-source-arrow" d="M38 108V82M31 89l7-7 7 7" /><text class="schematic-label" x="38" y="135">${svgText(Number.isFinite(values.vs) ? `${fmt(values.vs, 3)} V` : 'Vin')}</text>
    <line class="schematic-wire" x1="60" y1="95" x2="96" y2="95" />${ledMarkup}
    <line class="schematic-wire" x1="${resistorX - 20}" y1="95" x2="${resistorX}" y2="95" /><path class="schematic-resistor" d="M${resistorX} 95l10-9 10 18 10-18 10 18 10-18 10 9" /><line class="schematic-wire" x1="${resistorX + 60}" y1="95" x2="${width - 38}" y2="95" /><path class="schematic-ground" d="M${width - 38} 95v42M${width - 52} 137h28M${width - 47} 143h18M${width - 42} 149h8" />
    <text class="schematic-label" x="${resistorX + 30}" y="57">R</text><text class="schematic-value" x="${resistorX + 30}" y="73">串联限流</text>`;
  renderSchematic(root, 'LED 串联限流电路图', `${count} 个 LED 与限流电阻串联。`, width, 190, markup);
}

function renderDischargeDiagram(root, values) {
  const cValue = Number.isFinite(values.c) ? engineer(values.c, CAP_UNITS) : 'C';
  const rValue = Number.isFinite(values.r) ? resistorValueText(values.r) : 'R';
  const markup = `<path class="schematic-wire" d="M90 65h80M90 145h80M90 65v80M170 65v80" /><line class="schematic-capacitor" x1="80" y1="93" x2="100" y2="93" /><line class="schematic-capacitor" x1="80" y1="107" x2="100" y2="107" /><path class="schematic-resistor" d="M170 82l10-9 10 18 10-18 10 18 10-18 10 9" /><line class="schematic-wire" x1="170" y1="65" x2="170" y2="82" /><line class="schematic-wire" x1="170" y1="100" x2="170" y2="145" /><path class="schematic-arrow" d="M122 65h28M143 59l7 6-7 6" /><text class="schematic-label" x="90" y="50">C</text><text class="schematic-value" x="90" y="166">${svgText(cValue)}</text><text class="schematic-label" x="205" y="58">R</text><text class="schematic-value" x="205" y="166">${svgText(rValue)}</text>`;
  renderSchematic(root, '电容安全放电电路图', '电容通过放电电阻逐渐降到安全电压。', 330, 190, markup);
}

function renderToolDiagram(tool, root, values) {
  if (!root) return;
  if (tool.id === 'parallel-series-resistor') renderResistorDiagram(root, values.mode, values.values);
  else if (tool.id === 'voltage-divider') renderVoltageDividerDiagram(root, values);
  else if (tool.id === 'current-divider') renderCurrentDividerDiagram(root, values);
  else if (tool.id === 'series-parallel-capacitor') renderCapacitorDiagram(root, values.mode, values.values);
  else if (tool.id === 'low-high-pass-filter') renderFilterDiagram(root, values);
  else if (tool.id === 'led-series-resistor') renderLedDiagram(root, values);
  else if (tool.id === 'capacitor-safety-discharge') renderDischargeDiagram(root, values);
}

function initCalculator(tool, inputRoot, resultRoot, diagramRoot) {
  const state = {};
  const fieldMap = new Map(tool.fields.map((f) => [f.key, f]));
  const wrappers = new Map();
  const controls = new Map();

  function initFieldState(field) {
    if (field.type === 'unitNumber') {
      return {
        value: field.default === '' || field.default === undefined ? '' : String(field.default),
        unit: field.defaultUnit || field.units[0].id,
      };
    }
    if (field.type === 'list') {
      return (field.default || []).map((item) => ({
        value: String(item.value ?? ''),
        unit: item.unit || field.units[0].id,
      }));
    }
    if (field.type === 'number' || field.type === 'text') {
      return field.default === undefined || field.default === null ? '' : String(field.default);
    }
    return field.default;
  }

  function readValues() {
    const values = {};
    for (const field of tool.fields) {
      const raw = state[field.key];
      switch (field.type) {
        case 'number':
          values[field.key] = parseNumber(stripUnit(raw, field.unit));
          break;
        case 'unitNumber': {
          const unit = field.units.find((u) => u.id === raw.unit) || field.units[0];
          values[field.key] = parseNumber(stripUnit(raw.value, unit.label)) * unit.factor;
          break;
        }
        case 'list':
          values[field.key] = raw.map((item) => {
            const unit = field.units.find((u) => u.id === item.unit) || field.units[0];
            return parseNumber(stripUnit(item.value, unit.label)) * unit.factor;
          });
          break;
        case 'text':
          values[field.key] = raw;
          break;
        default:
          values[field.key] = raw;
      }
    }
    return values;
  }

  function clearField(key) {
    const field = fieldMap.get(key);
    if (!field) return;
    if (field.type === 'number' || field.type === 'text') {
      state[key] = '';
      const ctrl = controls.get(key);
      if (ctrl && ctrl.input) ctrl.input.value = '';
    } else if (field.type === 'unitNumber') {
      state[key].value = '';
      const ctrl = controls.get(key);
      if (ctrl && ctrl.input) ctrl.input.value = '';
    } else if (field.type === 'list') {
      state[key] = [];
      const ctrl = controls.get(key);
      if (ctrl && ctrl.rebuild) ctrl.rebuild();
    }
  }

  function onFieldChange(field) {
    if (field.clears) for (const key of field.clears) clearField(key);
    refresh();
  }

  function applyFieldStates(result) {
    const used = new Set(Array.isArray(result?.usedKeys) ? result.usedKeys : []);
    const ignored = new Set(Array.isArray(result?.ignoredKeys) ? result.ignoredKeys : []);
    for (const [key, wrap] of wrappers) {
      const isUsed = used.has(key);
      const isIgnored = ignored.has(key) && !isUsed;
      wrap.classList.toggle('is-used', isUsed);
      wrap.classList.toggle('is-ignored', isIgnored);
    }
  }

  function refresh() {
    const values = readValues();
    for (const field of tool.fields) {
      const wrap = wrappers.get(field.key);
      if (!wrap) continue;
      let visible = true;
      if (typeof field.visible === 'function') {
        try { visible = !!field.visible(values); } catch { visible = true; }
      }
      wrap.hidden = !visible;
    }
    let result;
    try {
      result = tool.compute(values);
    } catch (err) {
      console.error('[calc] compute failed for', tool.id, err);
      result = { error: '计算出错，请检查输入数值。' };
    }
    renderCalcResult(resultRoot, result || { message: '请输入参数。' }, {
      toolId: tool.id, onUnitChange: refresh,
    });
    renderToolDiagram(tool, diagramRoot, values);
    applyFieldStates(result);
  }

  function buildField(field) {
    const wrap = h('div', 'field');
    wrap.dataset.key = field.key;
    const isChoice = field.type === 'segmented' || field.type === 'list';
    const label = h(isChoice ? 'div' : 'label', 'field-label', field.label);
    if (!isChoice) label.htmlFor = `f-${field.key}`;
    wrap.append(label);

    if (field.type === 'number' || field.type === 'text') {
      const inputWrap = h('div', 'input-wrap');
      const input = h('input', 'control');
      input.id = `f-${field.key}`;
      input.type = 'text';
      input.inputMode = field.inputMode || (field.type === 'number' ? 'decimal' : 'text');
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = state[field.key] ?? '';
      inputWrap.append(input);
      if (field.unit) {
        inputWrap.append(h('span', 'unit-chip', field.unit));
        inputWrap.classList.add('has-unit');
      }
      wrap.append(inputWrap);
      input.addEventListener('input', () => {
        state[field.key] = input.value;
        onFieldChange(field);
      });
      controls.set(field.key, { input });
    } else if (field.type === 'unitNumber') {
      const row = h('div', 'unit-input');
      const input = h('input', 'control');
      input.id = `f-${field.key}`;
      input.type = 'text';
      input.inputMode = 'decimal';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.value = state[field.key].value;
      const select = h('select', 'control unit-select');
      select.setAttribute('aria-label', `${field.label}单位`);
      for (const unit of field.units) {
        const opt = document.createElement('option');
        opt.value = unit.id;
        opt.textContent = unit.label;
        select.append(opt);
      }
      select.value = state[field.key].unit;
      row.append(input, select);
      wrap.append(row);
      input.addEventListener('input', () => {
        state[field.key].value = input.value;
        onFieldChange(field);
      });
      select.addEventListener('change', () => {
        state[field.key].unit = select.value;
        onFieldChange(field);
      });
      controls.set(field.key, { input, select });
    } else if (field.type === 'segmented') {
      const group = h('div', 'segmented');
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', field.label);
      const segments = [];
      for (const option of field.options) {
        const seg = h('label', 'segment');
        const radio = h('input');
        radio.type = 'radio';
        radio.name = `g-${field.key}`;
        radio.value = option.value;
        radio.checked = String(state[field.key]) === String(option.value);
        seg.append(radio, h('span', '', option.label));
        seg.classList.toggle('is-active', radio.checked);
        radio.addEventListener('change', () => {
          if (!radio.checked) return;
          state[field.key] = option.value;
          for (const s of segments) s.label.classList.toggle('is-active', s.radio.checked);
          onFieldChange(field);
        });
        group.append(seg);
        segments.push({ radio, label: seg });
      }
      wrap.append(group);
    } else if (field.type === 'select') {
      const select = h('select', 'control');
      select.id = `f-${field.key}`;
      for (const option of field.options) {
        const opt = document.createElement('option');
        opt.value = option.value;
        opt.textContent = option.label;
        select.append(opt);
      }
      select.value = state[field.key];
      wrap.append(select);
      select.addEventListener('change', () => {
        state[field.key] = select.value;
        onFieldChange(field);
      });
    } else if (field.type === 'color') {
      const row = h('div', 'color-input');
      const dot = h('span', 'color-dot');
      const select = h('select', 'control');
      select.id = `f-${field.key}`;
      for (const option of field.options) {
        const opt = document.createElement('option');
        opt.value = option.value;
        opt.textContent = option.label;
        select.append(opt);
      }
      select.value = state[field.key];
      const paintDot = () => {
        const selected = field.options.find((o) => o.value === state[field.key]);
        dot.style.background = selected ? selected.hex : 'transparent';
      };
      paintDot();
      row.append(dot, select);
      wrap.append(row);
      select.addEventListener('change', () => {
        state[field.key] = select.value;
        paintDot();
        onFieldChange(field);
      });
    } else if (field.type === 'list') {
      const listRoot = h('div', 'list-input');
      wrap.append(listRoot);
      const renderRows = () => {
        listRoot.replaceChildren();
        state[field.key].forEach((item, index) => {
          const row = h('div', 'list-row');
          const input = h('input', 'control');
          input.type = 'text';
          input.inputMode = 'decimal';
          input.autocomplete = 'off';
          input.spellcheck = false;
          input.value = item.value ?? '';
          input.setAttribute('aria-label', `${field.itemLabel || field.label} 第 ${index + 1} 项`);
          const select = h('select', 'control unit-select');
          select.setAttribute('aria-label', `${field.itemLabel || field.label} 第 ${index + 1} 项单位`);
          for (const unit of field.units) {
            const opt = document.createElement('option');
            opt.value = unit.id;
            opt.textContent = unit.label;
            select.append(opt);
          }
          select.value = item.unit;
          const remove = h('button', 'icon-btn', '×');
          remove.type = 'button';
          remove.setAttribute('aria-label', `移除第 ${index + 1} 项`);
          input.addEventListener('input', () => {
            item.value = input.value;
            onFieldChange(field);
          });
          select.addEventListener('change', () => {
            item.unit = select.value;
            onFieldChange(field);
          });
          remove.addEventListener('click', () => {
            state[field.key].splice(index, 1);
            renderRows();
            refresh();
          });
          row.append(input, select, remove);
          listRoot.append(row);
        });
        const max = field.max ?? 10;
        const add = h('button', 'add-btn', `＋ ${field.addLabel || '添加'}`);
        add.type = 'button';
        add.disabled = state[field.key].length >= max;
        add.addEventListener('click', () => {
          if (state[field.key].length >= max) return;
          const last = state[field.key][state[field.key].length - 1];
          state[field.key].push({ value: '', unit: last ? last.unit : field.units[0].id });
          renderRows();
          refresh();
        });
        listRoot.append(add);
      };
      renderRows();
      controls.set(field.key, { rebuild: renderRows });
    }

    return wrap;
  }

  for (const field of tool.fields) {
    state[field.key] = initFieldState(field);
    const wrap = buildField(field);
    wrappers.set(field.key, wrap);
    inputRoot.append(wrap);
  }

  refresh();
}

function renderCalcResult(root, data, options = {}) {
  root.replaceChildren();
  const results = Array.isArray(data.results) ? data.results.filter((r) => r && r.label !== undefined) : [];
  const primary = results.find((r) => r.primary) || results[0] || null;
  const primaryDisplay = primary ? primaryDisplayFor(primary, options.toolId) : null;
  const copyBody = results.length
    ? results.map((r) => {
        if (r === primary && primaryDisplay) {
          return `${r.label}: ${primaryDisplay.numberText} ${primaryDisplay.selectedUnit.label}`;
        }
        return `${r.label}: ${valueText(r)}`;
      }).join('\n')
    : null;
  const head = resultHead(copyBody ? () => copyBody : null);
  if (head) root.append(head);

  if (data.error) {
    root.append(h('div', 'result-alert', data.error));
    return;
  }
  if (!results.length) {
    if (data.message) root.append(h('div', 'result-empty', data.message));
    return;
  }
  if (data.message) root.append(h('div', 'result-note', data.message));

  const others = results.filter((r) => r !== primary);
  const primaryEl = h('div', 'result-primary');
  primaryEl.append(h('div', 'result-primary-label', primary.label));
  const primaryValueEl = h('div', primaryDisplay ? 'result-primary-value has-unit-select' : 'result-primary-value');
  if (primaryDisplay) {
    primaryValueEl.append(h('span', 'result-primary-number', primaryDisplay.numberText));
    const select = h('select', 'primary-unit-select');
    select.setAttribute('aria-label', `${primary.label}单位`);
    for (const unit of primaryDisplay.family.units) {
      const opt = document.createElement('option');
      opt.value = unit.label;
      opt.textContent = unit.label;
      select.append(opt);
    }
    select.value = primaryDisplay.selectedUnit.label;
    select.addEventListener('change', () => {
      primaryUnitSelections.set(primaryDisplay.key, select.value);
      if (typeof options.onUnitChange === 'function') options.onUnitChange();
      const next = root.querySelector('.primary-unit-select');
      if (next) next.focus({ preventScroll: true });
    });
    primaryValueEl.append(select);
  } else {
    primaryValueEl.textContent = valueText(primary);
  }
  primaryEl.append(primaryValueEl);
  root.append(primaryEl);

  if (others.length) {
    const list = h('div', 'result-rows');
    for (const row of others) {
      const rowEl = h('div', 'result-row');
      const labelEl = h('div', 'result-row-label');
      labelEl.append(h('span', '', row.label));
      rowEl.append(labelEl, h('div', 'result-row-value', valueText(row)));
      list.append(rowEl);
    }
    root.append(list);
  }

  if (data.table && Array.isArray(data.table.rows)) {
    const table = document.createElement('table');
    table.className = 'result-table';
    if (Array.isArray(data.table.head)) {
      const thead = document.createElement('thead');
      const tr = document.createElement('tr');
      for (const cell of data.table.head) {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = cell;
        tr.append(th);
      }
      thead.append(tr);
      table.append(thead);
    }
    const tbody = document.createElement('tbody');
    for (const row of data.table.rows) {
      const tr = document.createElement('tr');
      row.forEach((cell, index) => {
        const el = document.createElement(index === 0 ? 'th' : 'td');
        if (index === 0) el.scope = 'row';
        el.textContent = cell;
        tr.append(el);
      });
      tbody.append(tr);
    }
    table.append(tbody);
    root.append(table);
  }
}

/* ---------------------------------------------------------------- unit converters */

function initConverter(tool, inputRoot, resultRoot) {
  const state = { value: String(tool.defaultValue ?? ''), unit: tool.defaultUnit };
  const wrap = h('div', 'field');
  const label = h('label', 'field-label', '数值');
  label.htmlFor = 'conv-value';
  wrap.append(label);
  const row = h('div', 'unit-input');
  const input = h('input', 'control');
  input.id = 'conv-value';
  input.type = 'text';
  input.inputMode = 'decimal';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.value = state.value;
  const select = h('select', 'control unit-select');
  select.id = 'conv-unit';
  select.setAttribute('aria-label', '输入单位');
  for (const unit of tool.units) {
    const opt = document.createElement('option');
    opt.value = unit.id;
    opt.textContent = unit.label;
    select.append(opt);
  }
  select.value = state.unit;
  row.append(input, select);
  wrap.append(row);
  inputRoot.append(wrap);

  function update() {
    resultRoot.replaceChildren();
    const unit = tool.units.find((u) => u.id === state.unit) || tool.units[0];
    const raw = parseNumber(stripUnit(state.value, unit.label));
    if (!Number.isFinite(raw)) {
      resultRoot.append(h('div', 'result-empty', '请输入一个有效的数值。'));
      return;
    }
    let base;
    try {
      base = unit.toBase ? unit.toBase(raw) : raw * unit.factor;
    } catch {
      base = NaN;
    }
    const rows = tool.units.map((u) => {
      let value;
      try {
        value = u.fromBase ? u.fromBase(base) : base / u.factor;
      } catch {
        value = NaN;
      }
      return { unit: u, value, source: u.id === unit.id };
    });
    const copyBody = rows.map((r) => `${r.unit.label}: ${formatConverted(r.value)}`).join('\n');
    resultRoot.append(resultHead(() => copyBody));

    const list = h('div', 'result-rows');
    for (const r of rows) {
      const rowEl = h('div', r.source ? 'result-row is-source' : 'result-row');
      const labelEl = h('div', 'result-row-label');
      labelEl.append(h('span', '', r.unit.label));
      rowEl.append(labelEl, h('div', 'result-row-value', formatConverted(r.value)));
      list.append(rowEl);
    }
    resultRoot.append(list);
  }

  input.addEventListener('input', () => {
    state.value = input.value;
    update();
  });
  select.addEventListener('change', () => {
    state.unit = select.value;
    update();
  });

  update();
}

/* ---------------------------------------------------------------- boot */

initTheme();
const page = document.body.dataset.page;
if (page === 'home') initHome();
else if (page === 'calc') initCalcPage();
