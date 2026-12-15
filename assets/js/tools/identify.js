import { engineer, fmt, OHM_UNITS, CAP_UNITS } from '../lib.js';

/** Resistor colour-code tables. */
export const COLOR_BANDS = {
  digit: [
    { value: 'black', label: '黑', hex: '#1f2937', digit: 0 },
    { value: 'brown', label: '棕', hex: '#8b4a2b', digit: 1 },
    { value: 'red', label: '红', hex: '#dc2626', digit: 2 },
    { value: 'orange', label: '橙', hex: '#f97316', digit: 3 },
    { value: 'yellow', label: '黄', hex: '#facc15', digit: 4 },
    { value: 'green', label: '绿', hex: '#16a34a', digit: 5 },
    { value: 'blue', label: '蓝', hex: '#2563eb', digit: 6 },
    { value: 'violet', label: '紫', hex: '#7c3aed', digit: 7 },
    { value: 'gray', label: '灰', hex: '#6b7280', digit: 8 },
    { value: 'white', label: '白', hex: '#f8fafc', digit: 9 },
  ],
  multiplier: [
    { value: 'black', label: '黑（×1）', hex: '#1f2937', digit: 0 },
    { value: 'brown', label: '棕（×10）', hex: '#8b4a2b', digit: 1 },
    { value: 'red', label: '红（×100）', hex: '#dc2626', digit: 2 },
    { value: 'orange', label: '橙（×1k）', hex: '#f97316', digit: 3 },
    { value: 'yellow', label: '黄（×10k）', hex: '#facc15', digit: 4 },
    { value: 'green', label: '绿（×100k）', hex: '#16a34a', digit: 5 },
    { value: 'blue', label: '蓝（×1M）', hex: '#2563eb', digit: 6 },
    { value: 'violet', label: '紫（×10M）', hex: '#7c3aed', digit: 7 },
    { value: 'gray', label: '灰（×100M）', hex: '#6b7280', digit: 8 },
    { value: 'white', label: '白（×1G）', hex: '#f8fafc', digit: 9 },
    { value: 'gold', label: '金（×0.1）', hex: '#c9a227', digit: -1 },
    { value: 'silver', label: '银（×0.01）', hex: '#c0c0c0', digit: -2 },
  ],
  tolerance: [
    { value: 'brown', label: '棕 ±1%', hex: '#8b4a2b', tol: 1 },
    { value: 'red', label: '红 ±2%', hex: '#dc2626', tol: 2 },
    { value: 'green', label: '绿 ±0.5%', hex: '#16a34a', tol: 0.5 },
    { value: 'blue', label: '蓝 ±0.25%', hex: '#2563eb', tol: 0.25 },
    { value: 'violet', label: '紫 ±0.1%', hex: '#7c3aed', tol: 0.1 },
    { value: 'gray', label: '灰 ±0.05%', hex: '#6b7280', tol: 0.05 },
    { value: 'gold', label: '金 ±5%', hex: '#c9a227', tol: 5 },
    { value: 'silver', label: '银 ±10%', hex: '#c0c0c0', tol: 10 },
    { value: 'none', label: '无 ±20%', hex: 'transparent', tol: 20 },
  ],
  tempco: [
    { value: 'black', label: '黑 250 ppm/K', hex: '#1f2937', tc: 250 },
    { value: 'brown', label: '棕 100 ppm/K', hex: '#8b4a2b', tc: 100 },
    { value: 'red', label: '红 50 ppm/K', hex: '#dc2626', tc: 50 },
    { value: 'orange', label: '橙 15 ppm/K', hex: '#f97316', tc: 15 },
    { value: 'yellow', label: '黄 25 ppm/K', hex: '#facc15', tc: 25 },
    { value: 'green', label: '绿 20 ppm/K', hex: '#16a34a', tc: 20 },
    { value: 'blue', label: '蓝 10 ppm/K', hex: '#2563eb', tc: 10 },
    { value: 'violet', label: '紫 5 ppm/K', hex: '#7c3aed', tc: 5 },
    { value: 'gray', label: '灰 1 ppm/K', hex: '#6b7280', tc: 1 },
  ],
};

const MULT = Object.fromEntries(COLOR_BANDS.multiplier.map((c) => [c.value, c.digit]));
const TOL = Object.fromEntries(COLOR_BANDS.tolerance.map((c) => [c.value, c.tol]));
const TC = Object.fromEntries(COLOR_BANDS.tempco.map((c) => [c.value, c.tc]));
const DIGIT = Object.fromEntries(COLOR_BANDS.digit.map((c) => [c.value, c.digit]));

/** E96 series (used by the EIA-96 "01A" style marking on SMD resistors). */
export const E96 = [
  100, 102, 105, 107, 110, 113, 115, 118, 121, 124, 127, 130, 133, 137, 140, 143,
  147, 150, 154, 158, 162, 165, 169, 174, 178, 182, 187, 191, 196, 200, 205, 210,
  215, 221, 226, 232, 237, 243, 249, 255, 261, 267, 274, 280, 287, 294, 301, 309,
  316, 324, 332, 340, 348, 357, 365, 374, 383, 392, 402, 412, 422, 432, 442, 453,
  464, 475, 487, 499, 511, 523, 536, 549, 562, 576, 590, 604, 619, 634, 649, 665,
  681, 698, 715, 732, 750, 768, 787, 806, 825, 845, 866, 887, 909, 931, 953, 976,
];

export const EIA96_MULTIPLIERS = {
  Z: 0.001, Y: 0.01, X: 0.1, A: 1, B: 10, C: 100, D: 1000, E: 10000, F: 100000,
};

const bandField = (key, label, options, def) => ({
  key, label, type: 'color', options, default: def,
});

const colorCodeTool = {
  id: 'resistor-color-code',
  title: '电阻器色码计算器',
  category: 'identification',
  hue: 32,
  badge: '色环',
  summary: '按 4 / 5 / 6 色环方案选择每一环的颜色，实时解出轴向电阻的阻值与公差。',
  keywords: ['色环', '色码', '电阻', '4色环', '5色环', '6色环', '公差', '电阻识别', 'resistor color code'],
  kind: 'calc',
  fields: [
    {
      key: 'bands', label: '色环数', type: 'segmented', default: '4',
      options: [
        { value: '4', label: '4 色环' },
        { value: '5', label: '5 色环' },
        { value: '6', label: '6 色环' },
      ],
    },
    bandField('b1', '第 1 位（有效数字）', COLOR_BANDS.digit, 'brown'),
    bandField('b2', '第 2 位（有效数字）', COLOR_BANDS.digit, 'black'),
    { ...bandField('b3', '第 3 位（有效数字）', COLOR_BANDS.digit, 'black'), visible: (v) => v.bands === '5' || v.bands === '6' },
    bandField('mult', '倍率环', COLOR_BANDS.multiplier, 'red'),
    bandField('tol', '公差环', COLOR_BANDS.tolerance, 'gold'),
    { ...bandField('tc', '温度系数环', COLOR_BANDS.tempco, 'brown'), visible: (v) => v.bands === '6' },
  ],
  compute(v) {
    const bands = Number(v.bands);
    const digits = [DIGIT[v.b1], DIGIT[v.b2]];
    if (bands >= 5) digits.push(DIGIT[v.b3]);
    if (digits.some((d) => d === undefined)) return { message: '请选择每一环的颜色。' };
    const mult = MULT[v.mult];
    if (mult === undefined) return { message: '请选择倍率环颜色。' };
    const tolerance = TOL[v.tol] ?? 20;
    const value = digits.reduce((a, d) => a * 10 + d, 0) * 10 ** mult;
    const results = [
      { label: '电阻值', value: engineer(value, OHM_UNITS), primary: true },
      { label: '公差', value: `±${tolerance}%` },
    ];
    if (value > 0) {
      results.push({ label: '最小阻值', value: engineer(value * (1 - tolerance / 100), OHM_UNITS) });
      results.push({ label: '最大阻值', value: engineer(value * (1 + tolerance / 100), OHM_UNITS) });
    }
    if (bands === 6) {
      results.push({ label: '温度系数', value: `${TC[v.tc] ?? '—'} ppm/K` });
    }
    return { results };
  },
  notes: `
    <p>色环电阻从靠近端头的那一环开始读。最后两环（或三环）是倍率与公差；五色环、六色环方案在前面多一位有效数字，六色环最后一环是温度系数。</p>
    <table class="data-table">
      <thead><tr><th>颜色</th><th>数字</th><th>倍率</th><th>公差</th></tr></thead>
      <tbody>
        <tr><td>黑</td><td>0</td><td>×1</td><td>—</td></tr>
        <tr><td>棕</td><td>1</td><td>×10</td><td>±1%</td></tr>
        <tr><td>红</td><td>2</td><td>×100</td><td>±2%</td></tr>
        <tr><td>橙</td><td>3</td><td>×1k</td><td>—</td></tr>
        <tr><td>黄</td><td>4</td><td>×10k</td><td>—</td></tr>
        <tr><td>绿</td><td>5</td><td>×100k</td><td>±0.5%</td></tr>
        <tr><td>蓝</td><td>6</td><td>×1M</td><td>±0.25%</td></tr>
        <tr><td>紫</td><td>7</td><td>×10M</td><td>±0.1%</td></tr>
        <tr><td>灰</td><td>8</td><td>×100M</td><td>±0.05%</td></tr>
        <tr><td>白</td><td>9</td><td>×1G</td><td>—</td></tr>
        <tr><td>金</td><td>—</td><td>×0.1</td><td>±5%</td></tr>
        <tr><td>银</td><td>—</td><td>×0.01</td><td>±10%</td></tr>
      </tbody>
    </table>
    <p>例如「棕 黑 红 金」= 10 × 100 Ω = 1 kΩ，公差 ±5%。贴片电阻的丝印请用 <a href="smd-resistor-code.html">SMD 电阻代码计算器</a>。</p>
  `,
};

const smdResistorTool = {
  id: 'smd-resistor-code',
  title: 'SMD 电阻代码计算器',
  category: 'identification',
  hue: 40,
  badge: 'SMD',
  summary: '输入贴片电阻上的三位、四位或 EIA-96 代码，解出实际阻值。',
  keywords: ['SMD', '贴片', '电阻', '代码', '丝印', 'EIA-96', '三位', '四位', 'smd resistor code'],
  kind: 'calc',
  fields: [
    {
      key: 'format', label: '代码格式', type: 'segmented', default: '3',
      options: [
        { value: '3', label: '三位 EIA' },
        { value: '4', label: '四位 EIA' },
        { value: 'e96', label: 'EIA-96' },
      ],
    },
    {
      key: 'code', label: '代码', type: 'text', default: '103',
      placeholder: '如 103 / 4R7 / 01C', hint: '字母 R 表示小数点，例如 4R7 = 4.7 Ω。',
    },
  ],
  compute(v) {
    const raw = String(v.code ?? '').trim().toUpperCase().replace(/\s+/g, '');
    if (!raw) return { message: '请输入电阻表面的丝印代码。' };
    let value;
    let note = '';
    if (v.format === 'e96') {
      const m = /^(\d{2})([A-Z])$/.exec(raw);
      if (!m) return { error: 'EIA-96 代码应为「两位数字 + 一个字母」，例如 01C。' };
      const idx = Number(m[1]);
      const mul = EIA96_MULTIPLIERS[m[2]];
      if (idx < 1 || idx > 96) return { error: 'EIA-96 的数字部分必须在 01–96 之间。' };
      if (mul === undefined) return { error: `无法识别乘数代码「${m[2]}」，可用字母为 Z、Y、X、A–F。` };
      value = E96[idx - 1] * mul;
      note = 'EIA-96 通常配合 ±1% 公差。';
    } else if (/R/.test(raw)) {
      const parts = raw.split('R');
      if (parts.length !== 2 || !/^\d*$/.test(parts[0]) || !/^\d*$/.test(parts[1]) || (!parts[0] && !parts[1])) {
        return { error: '包含 R 的代码格式不正确，例如 4R7 或 0R10。' };
      }
      value = Number(`${parts[0] || '0'}.${parts[1] || '0'}`);
    } else if (/^\d+$/.test(raw)) {
      const expected = v.format === '3' ? 3 : 4;
      if (raw.length !== expected) {
        return { error: `${expected === 3 ? '三位' : '四位'} EIA 代码需要恰好 ${expected} 位数字（例如 ${expected === 3 ? '103' : '1001'}）。` };
      }
      const significant = raw.slice(0, -1);
      const multiplier = Number(raw.slice(-1));
      value = Number(significant) * 10 ** multiplier;
      note = expected === 3 ? '三位 EIA 常见公差为 ±5%。' : '四位 EIA 常见公差为 ±1%。';
    } else {
      return { error: '无法识别该代码，请检查格式与字符。' };
    }
    if (!Number.isFinite(value)) return { error: '无法解码该代码。' };
    return {
      results: [
        { label: '电阻值', value: engineer(value, OHM_UNITS), primary: true },
        { label: '代码含义', value: `${raw} → ${engineer(value, OHM_UNITS)}`, hint: note },
      ],
    };
  },
  notes: `
    <p>贴片电阻常见三种丝印规则：</p>
    <ul>
      <li><strong>三位 EIA</strong>：前两位是有效数字，第三位是 10 的幂。例如 103 = 10×10³ Ω = 10 kΩ。</li>
      <li><strong>四位 EIA</strong>：前三位是有效数字，第四位是 10 的幂。例如 1001 = 100×10 Ω = 1 kΩ。</li>
      <li><strong>EIA-96</strong>：两位数字对应 E96 系列（01 = 100，96 = 976），字母表示乘数：Z=0.001、Y=0.01、X=0.1、A=1、B=10、C=100、D=1k、E=10k、F=100k。</li>
    </ul>
    <p>当阻值小于 100 Ω 时，丝印常用 <code>R</code> 代替小数点，例如 <code>4R7</code> 表示 4.7 Ω，<code>R47</code> 表示 0.47 Ω。</p>
    <p>有些四位代码的最后一位是公差字母而非乘数，此时可用 <a href="resistor-color-code.html">电阻器色码计算器</a> 核对色环方案。</p>
  `,
};

/* ---------------------------------------------------------------- SMD capacitor markings */

const EIA198_VALUES = {
  A: 1, B: 1.1, C: 1.2, D: 1.3, E: 1.5, F: 1.6, G: 1.8, H: 2, J: 2.2, K: 2.4,
  L: 2.7, M: 3, N: 3.3, P: 3.6, Q: 3.9, R: 4.3, S: 4.7, T: 5.1, U: 5.6, V: 6.2,
  W: 6.8, X: 7.5, Y: 8.2, Z: 9.1,
  a: 2.6, b: 3.5, d: 4, e: 4.5, f: 5, m: 6, n: 7, t: 8, y: 9,
};
const EIA198_MULT = { 0: 1, 1: 10, 2: 100, 3: 1000, 4: 10000, 5: 100000, 6: 1000000, 7: 10000000, 8: 100000000, 9: 0.1 };
const CAP_TOLERANCE = {
  B: { text: '±0.1 pF', pF: 0.1, percent: null },
  C: { text: '±0.25 pF', pF: 0.25, percent: null },
  D: { text: '±0.5 pF', pF: 0.5, percent: null },
  F: { text: '±1%', pF: null, percent: 1 },
  G: { text: '±2%', pF: null, percent: 2 },
  J: { text: '±5%', pF: null, percent: 5 },
  K: { text: '±10%', pF: null, percent: 10 },
  M: { text: '±20%', pF: null, percent: 20 },
  Z: { text: '+80% / −20%', pF: null, percent: null, asymmetric: true },
};

const smdCapacitorTool = {
  id: 'smd-capacitor-code',
  title: 'SMD 电容器代码计算器',
  category: 'identification',
  hue: 26,
  badge: 'C码',
  summary: '解码贴片电容上的三位、四位 EIA 代码或 EIA-198 字母标记，得到电容值与公差。',
  keywords: ['SMD', '贴片', '电容', '代码', '丝印', 'EIA-198', '三位', '四位', 'smd capacitor code'],
  kind: 'calc',
  fields: [
    {
      key: 'format', label: '代码格式', type: 'segmented', default: '3',
      options: [
        { value: '3', label: '三位 EIA' },
        { value: '4', label: '四位 EIA' },
        { value: 'e198', label: 'EIA-198' },
      ],
    },
    {
      key: 'code', label: '标记', type: 'text', default: '104',
      placeholder: '如 104、4R7、104K、A1',
      hint: '三位/四位格式中以 R 表示小数点；末尾可带公差字母',
    },
  ],
  compute(v) {
    let raw = String(v.code ?? '').trim().replace(/\s+/g, '');
    if (!raw) return { message: '请输入电容表面的标记代码。' };
    const format = v.format;
    let valuePf = NaN;
    let tol = null;
    let detail = '';

    if (format === 'e198') {
      let marking = raw;
      let tolLetter = '';
      if (marking.length === 3 && CAP_TOLERANCE[marking.slice(-1)]) {
        tolLetter = marking.slice(-1);
        marking = marking.slice(0, -1);
      }
      const m = /^([A-Za-z])(\d)$/.exec(marking) || /^(\d)([A-Za-z])$/.exec(marking);
      if (!m) return { error: 'EIA-198 标记应为「一个字母 + 一个数字」，例如 A1；字母代表数值，数字代表乘数。' };
      const letter = /[A-Za-z]/.test(m[1]) ? m[1] : m[2];
      const digit = /[A-Za-z]/.test(m[1]) ? m[2] : m[1];
      const lv = EIA198_VALUES[letter];
      if (lv === undefined) return { error: `无法识别字母「${letter}」。` };
      valuePf = lv * EIA198_MULT[Number(digit)];
      detail = `${letter} = ${lv} pF，${digit} = ×${EIA198_MULT[Number(digit)]}`;
      if (tolLetter) tol = CAP_TOLERANCE[tolLetter];
    } else {
      if (raw.length >= 2 && CAP_TOLERANCE[raw.slice(-1)] && /[A-Za-z]/.test(raw.slice(-1))) {
        const last = raw.slice(-1);
        if (/^[0-9R.]+$/i.test(raw.slice(0, -1))) { tol = CAP_TOLERANCE[last]; raw = raw.slice(0, -1); }
      }
      raw = raw.toUpperCase();
      if (raw.includes('R')) {
        if ((raw.match(/R/g) || []).length > 1 || !/^\d*R\d*$/.test(raw)) {
          return { error: '包含 R 的代码格式不正确，例如 4R7 或 0R47。' };
        }
        valuePf = Number(raw.replace('R', '.'));
        detail = 'R 表示小数点';
      } else {
        if (!/^\d+$/.test(raw)) return { error: '代码只能包含数字（或一个表示小数点的 R）。' };
        const expected = format === '3' ? 3 : 4;
        if (raw.length !== expected) return { error: `${expected === 3 ? '三位' : '四位'} EIA 代码需要恰好 ${expected} 位数字（例如 ${expected === 3 ? '104' : '1001'}）。` };
        const digits = raw.slice(0, -1);
        const mult = Number(raw.slice(-1));
        valuePf = Number(digits) * Math.pow(10, mult);
        detail = `${digits} × 10^${mult} pF`;
      }
    }
    if (!Number.isFinite(valuePf)) return { error: '无法解码该标记。' };
    const valueF = valuePf * 1e-12;
    const results = [
      { label: '电容值', value: engineer(valueF, CAP_UNITS), primary: true, hint: `${fmt(valuePf, 6)} pF` },
      { label: '解码过程', value: detail },
    ];
    if (tol) {
      results.push({ label: '公差', value: tol.text });
      if (tol.percent != null) {
        results.push({ label: '最小值', value: engineer(valueF * (1 - tol.percent / 100), CAP_UNITS) });
        results.push({ label: '最大值', value: engineer(valueF * (1 + tol.percent / 100), CAP_UNITS) });
      } else if (tol.asymmetric) {
        results.push({ label: '最小值', value: engineer(valueF * 0.8, CAP_UNITS) });
        results.push({ label: '最大值', value: engineer(valueF * 1.8, CAP_UNITS) });
      } else if (tol.pF != null) {
        results.push({ label: '最小值', value: engineer(Math.max(0, valueF - tol.pF * 1e-12), CAP_UNITS) });
        results.push({ label: '最大值', value: engineer(valueF + tol.pF * 1e-12, CAP_UNITS) });
      }
    }
    return { results };
  },
  notes: `
    <p><strong>三位 EIA</strong>：前两位为有效数字，第三位为倍率（10 的幂），单位为 pF。例如 104 = 10×10⁴ pF = 100 nF。</p>
    <p><strong>四位 EIA</strong>：前三位为有效数字，第四位为倍率，精度更高。例如 1001 = 100×10 pF = 1 nF。</p>
    <p><strong>EIA-198</strong>：两个字符，一个字母代表数值（pF），一个数字代表乘数。字母取值例如 A=1、B=1.1、C=1.2、F=1.6、J=2.2、N=3.3、R=4.3、S=4.7、Z=9.1，数字 0–8 表示 ×10ⁿ，9 表示 ×0.1。</p>
    <p>公差字母：B=±0.1 pF、C=±0.25 pF、D=±0.5 pF、F=±1%、G=±2%、J=±5%、K=±10%、M=±20%、Z=+80/−20%。</p>
    <p>代码中含 <code>R</code> 时表示小数点，例如 <code>4R7</code> = 4.7 pF。若需在单位间换算大量数值，可使用 <a href="capacitance.html">电容换算</a>。</p>
  `,
};

export const identifyTools = [colorCodeTool, smdResistorTool, smdCapacitorTool];
