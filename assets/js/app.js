import { getCalculator } from './registry.js';
import {
  fmt, parseNumber, VOLT_UNITS, AMP_UNITS, OHM_UNITS, POWER_UNITS, CAP_UNITS, FREQ_UNITS, TIME_UNITS,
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
    units: [{ factor: 1, label: 'mm' }, { factor: 25.4, label: 'in' }],
    digits: 4,
  },
  wavelength: {
    units: [{ factor: 0.001, label: 'mm' }, { factor: 0.01, label: 'cm' }, { factor: 1, label: 'm' }, { factor: 1000, label: 'km' }],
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
  const head = h('div', 'result-head');
  const title = h('span', 'result-head-title');
  title.append(h('span', 'live-dot'), document.createTextNode('实时结果'));
  head.append(title);
  if (getCopyText) head.append(makeCopyButton(getCopyText));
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
  const chips = $$('.chip');
  const search = $('#search');
  const countEl = $('#result-count');
  const empty = $('#empty-state');
  const reset = $('#empty-reset');
  const validFilters = new Set(chips.map((c) => c.dataset.filter));
  const params = new URLSearchParams(window.location.search);
  const state = { cat: params.get('cat') || 'all', q: params.get('q') || '' };
  if (!validFilters.has(state.cat)) state.cat = 'all';
  if (search) search.value = state.q;

  function updateUrl() {
    const p = new URLSearchParams();
    if (state.cat !== 'all') p.set('cat', state.cat);
    if (state.q.trim()) p.set('q', state.q.trim());
    const qs = p.toString();
    const url = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
    try { window.history.replaceState(null, '', url); } catch { /* ignore */ }
  }

  function apply() {
    const q = state.q.trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const cat = card.dataset.cat;
      const featured = card.dataset.featured === '1';
      const catOk = state.cat === 'all' || (state.cat === 'featured' ? featured : cat === state.cat);
      const textOk = !q || (card.dataset.search || '').includes(q);
      const show = catOk && textOk;
      card.hidden = !show;
      if (show) shown += 1;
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
      apply();
    });
    search.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        state.q = '';
        search.value = '';
        apply();
      }
    });
  }

  if (reset) {
    reset.addEventListener('click', () => {
      state.cat = 'all';
      state.q = '';
      if (search) search.value = '';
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
    initCalculator(tool, inputRoot, resultRoot);
  }
}

function initCalculator(tool, inputRoot, resultRoot) {
  const state = {};
  const fieldMap = new Map(tool.fields.map((f) => [f.key, f]));
  const wrappers = new Map();
  const controls = new Map();
  const fieldLabels = Object.fromEntries(tool.fields.map((f) => [f.key, f.label]));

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
      if (isUsed) wrap.title = '该参数参与了本次计算';
      else if (isIgnored) wrap.title = '该参数与本次计算所用参数不一致，未参与计算';
      else wrap.removeAttribute('title');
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
      toolId: tool.id, fieldLabels, onUnitChange: refresh,
    });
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
      if (field.placeholder) input.placeholder = field.placeholder;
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
      if (field.placeholder) input.placeholder = field.placeholder;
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
          input.placeholder = field.placeholder || `输入${field.itemLabel || '数值'}…`;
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
          remove.title = '移除';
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

    if (field.hint) wrap.append(h('div', 'field-hint', field.hint));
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
  root.append(head);

  if (data.error) {
    root.append(h('div', 'result-alert', data.error));
    return;
  }
  if (!results.length) {
    root.append(h('div', 'result-empty', data.message || '输入参数后，结果会显示在这里。'));
    return;
  }
  if (data.message) root.append(h('div', 'result-note', data.message));

  const usedKeys = Array.isArray(data.usedKeys) ? data.usedKeys : [];
  const ignoredKeys = Array.isArray(data.ignoredKeys) ? data.ignoredKeys : [];
  if (usedKeys.length || ignoredKeys.length) {
    const usage = h('div', 'result-usage');
    const addGroup = (caption, keys, className) => {
      if (!keys.length) return;
      const group = h('span', 'usage-group');
      group.append(h('span', 'usage-caption', caption));
      for (const key of keys) {
        group.append(h('span', `usage-chip ${className}`, options.fieldLabels?.[key] ?? key));
      }
      usage.append(group);
    };
    addGroup('已使用：', usedKeys, 'is-used');
    addGroup('未使用：', ignoredKeys, 'is-ignored');
    root.append(usage);
  }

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
  if (primary.hint) primaryEl.append(h('div', 'result-primary-hint', primary.hint));
  root.append(primaryEl);

  if (others.length) {
    const list = h('div', 'result-rows');
    for (const row of others) {
      const rowEl = h('div', 'result-row');
      const labelEl = h('div', 'result-row-label');
      labelEl.append(h('span', '', row.label));
      if (row.hint) labelEl.append(h('small', '', row.hint));
      rowEl.append(labelEl, h('div', 'result-row-value', valueText(row)));
      list.append(rowEl);
    }
    root.append(list);
  }

  if (data.table && Array.isArray(data.table.rows)) {
    const table = document.createElement('table');
    table.className = 'result-table';
    if (data.table.caption) {
      const cap = document.createElement('caption');
      cap.textContent = data.table.caption;
      table.append(cap);
    }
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
  input.placeholder = '输入数值…';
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
  wrap.append(h('div', 'field-hint', '输入数值后，下方会同时显示所有单位的换算结果。'));
  inputRoot.append(wrap);

  function update() {
    resultRoot.replaceChildren();
    const unit = tool.units.find((u) => u.id === state.unit) || tool.units[0];
    const raw = parseNumber(stripUnit(state.value, unit.label));
    if (!Number.isFinite(raw)) {
      const head = resultHead(null);
      resultRoot.append(head, h('div', 'result-empty', '请输入一个有效的数值。'));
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
      if (r.source) labelEl.append(h('small', '', '输入单位'));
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
