import {
  engineer, fmt, isNum, nextE24,
  OHM_UNITS, CAP_UNITS, IND_UNITS, FREQ_UNITS, TIME_UNITS,
  POWER_UNITS, VOLT_UNITS, AMP_UNITS,
} from '../lib.js';

/* ---------------------------------------------------------------- units for inputs */

export const R_UNITS = [
  { id: 'ohm', label: 'Ω', factor: 1 },
  { id: 'kohm', label: 'kΩ', factor: 1e3 },
  { id: 'mohm', label: 'MΩ', factor: 1e6 },
];

export const C_UNITS = [
  { id: 'f', label: 'F', factor: 1 },
  { id: 'mf', label: 'mF', factor: 1e-3 },
  { id: 'uf', label: 'µF', factor: 1e-6 },
  { id: 'nf', label: 'nF', factor: 1e-9 },
  { id: 'pf', label: 'pF', factor: 1e-12 },
];

export const L_UNITS = [
  { id: 'h', label: 'H', factor: 1 },
  { id: 'mh', label: 'mH', factor: 1e-3 },
  { id: 'uh', label: 'µH', factor: 1e-6 },
  { id: 'nh', label: 'nH', factor: 1e-9 },
];

export const V_UNITS = [
  { id: 'v', label: 'V', factor: 1 },
  { id: 'mv', label: 'mV', factor: 1e-3 },
  { id: 'kv', label: 'kV', factor: 1e3 },
];

export const I_UNITS = [
  { id: 'a', label: 'A', factor: 1 },
  { id: 'ma', label: 'mA', factor: 1e-3 },
  { id: 'ua', label: 'µA', factor: 1e-6 },
];

export const P_UNITS = [
  { id: 'w', label: 'W', factor: 1 },
  { id: 'mw', label: 'mW', factor: 1e-3 },
  { id: 'kw', label: 'kW', factor: 1e3 },
];

export const FREQ_UNITS_F = [
  { id: 'hz', label: 'Hz', factor: 1 },
  { id: 'khz', label: 'kHz', factor: 1e3 },
  { id: 'mhz', label: 'MHz', factor: 1e6 },
  { id: 'ghz', label: 'GHz', factor: 1e9 },
];

export const TIME_UNITS_F = [
  { id: 's', label: 's', factor: 1 },
  { id: 'ms', label: 'ms', factor: 1e-3 },
  { id: 'us', label: 'µs', factor: 1e-6 },
  { id: 'ns', label: 'ns', factor: 1e-9 },
];

export const rField = (key, label, def = 1, defUnit = 'kohm', extra = {}) => ({
  key, label, type: 'unitNumber', units: R_UNITS, default: def, defaultUnit: defUnit, ...extra,
});

/* ---------------------------------------------------------------- 1. resistor networks */

const resistorNetwork = {
  id: 'parallel-series-resistor',
  title: '并联和串联电阻器计算器',
  category: 'calculator',
  hue: 238,
  badge: 'R∥',
  summary: '输入多个电阻值，实时求出串联或并联后的等效总电阻。',
  keywords: ['电阻', '串联', '并联', '等效电阻', '总电阻', 'resistor', 'series', 'parallel'],
  kind: 'calc',
  fields: [
    {
      key: 'mode', label: '连接方式', type: 'segmented', default: 'parallel',
      options: [{ value: 'parallel', label: '并联' }, { value: 'series', label: '串联' }],
    },
    {
      key: 'values', label: '电阻值', type: 'list', units: R_UNITS,
      default: [{ value: 1, unit: 'kohm' }, { value: 1, unit: 'kohm' }], min: 1, max: 10, addLabel: '添加电阻器',
    },
  ],
  compute(v) {
    const list = v.values.filter(isNum);
    if (!list.length) return { message: '请输入至少一个电阻值。' };
    if (list.some((x) => x <= 0)) return { error: '电阻值必须大于 0。' };
    const series = list.reduce((a, b) => a + b, 0);
    const parallel = 1 / list.reduce((a, b) => a + 1 / b, 0);
    const total = v.mode === 'series' ? series : parallel;
    return {
      results: [
        { label: total === series ? '串联总电阻' : '并联总电阻', value: engineer(total, OHM_UNITS), primary: true },
        { label: '串联总电阻', value: engineer(series, OHM_UNITS), hint: 'R₁ + R₂ + …' },
        { label: '并联等效电阻', value: engineer(parallel, OHM_UNITS), hint: '1/R = 1/R₁ + 1/R₂ + …' },
        { label: '电阻数量', value: String(list.length), unit: '个' },
      ],
    };
  },
  notes: `
    <p>串联时电流处处相同，总电阻等于各电阻之和；并联时各电阻两端电压相同，总电阻的倒数等于各电阻倒数之和。</p>
    <div class="formula">R<sub>串联</sub> = R<sub>1</sub> + R<sub>2</sub> + … + R<sub>n</sub></div>
    <div class="formula">1 / R<sub>并联</sub> = 1 / R<sub>1</sub> + 1 / R<sub>2</sub> + … + 1 / R<sub>n</sub></div>
    <p>两个电阻并联时也可以直接用「积除以和」：<code>R = R₁·R₂ / (R₁ + R₂)</code>。并联后的等效电阻一定小于其中最小的那个电阻。</p>
  `,
};

/* ---------------------------------------------------------------- 2. Ohm's law */

const ohmsLaw = {
  id: 'ohms-law',
  title: '欧姆定律计算器',
  category: 'calculator',
  hue: 246,
  badge: 'Ω',
  summary: '输入电压、电流、电阻、功率中的任意两个，求出其余两个。',
  keywords: ['欧姆定律', '电压', '电流', '电阻', '功率', 'V=IR', 'ohm', 'power'],
  kind: 'calc',
  fields: [
    { key: 'v', label: '电压 V', type: 'unitNumber', units: V_UNITS, default: 12, defaultUnit: 'v', placeholder: '输入电压…' },
    { key: 'i', label: '电流 I', type: 'unitNumber', units: I_UNITS, default: '', defaultUnit: 'a', placeholder: '输入电流…' },
    { key: 'r', label: '电阻 R', type: 'unitNumber', units: R_UNITS, default: 1, defaultUnit: 'kohm', placeholder: '输入电阻…' },
    { key: 'p', label: '功率 P', type: 'unitNumber', units: P_UNITS, default: '', defaultUnit: 'w', placeholder: '输入功率…' },
  ],
  compute(v) {
    const m = { v: v.v, i: v.i, r: v.r, p: v.p };
    const keys = ['v', 'i', 'r', 'p'];
    const provided = {};
    for (const k of keys) provided[k] = isNum(m[k]);
    const known = keys.filter((k) => provided[k]);
    if (known.some((k) => m[k] <= 0)) return { error: '请输入大于 0 的数值。' };
    if (known.length < 2) return { message: '至少输入两个已知量，例如电压和电阻。' };

    const input = { ...m };
    const basisPairs = [['v', 'i'], ['v', 'r'], ['i', 'r'], ['v', 'p'], ['i', 'p'], ['r', 'p']];
    const basis = basisPairs.find(([a, b]) => provided[a] && provided[b]);
    if (!basis) return { error: '输入的数据不足，无法求出所有量。' };
    const used = new Set(basis);
    if (basis[0] === 'v' && basis[1] === 'i') {
      m.r = m.v / m.i;
      m.p = m.v * m.i;
    } else if (basis[0] === 'v' && basis[1] === 'r') {
      m.i = m.v / m.r;
      m.p = (m.v * m.v) / m.r;
    } else if (basis[0] === 'i' && basis[1] === 'r') {
      m.v = m.i * m.r;
      m.p = m.i * m.i * m.r;
    } else if (basis[0] === 'v' && basis[1] === 'p') {
      m.i = m.p / m.v;
      m.r = (m.v * m.v) / m.p;
    } else if (basis[0] === 'i' && basis[1] === 'p') {
      m.r = m.p / (m.i * m.i);
      m.v = m.p / m.i;
    } else {
      m.i = Math.sqrt(m.p / m.r);
      m.v = Math.sqrt(m.p * m.r);
    }
    if (keys.some((k) => !isNum(m[k]))) return { error: '输入的数据不足，无法求出所有量。' };

    let message = '';
    let usedKeys;
    let ignoredKeys;
    const off = (a, b) => Math.abs(a - b) / Math.max(Math.abs(b), 1e-15) > 0.01;
    const changed = known.filter((k) => !used.has(k) && off(m[k], input[k]));
    if (known.length >= 3 && changed.length) {
      message = '提示：输入的已知量彼此不一致，结果按部分输入推算，请检查数据。';
      usedKeys = known.filter((k) => used.has(k));
      ignoredKeys = known.filter((k) => !used.has(k));
    }

    const order = ['r', 'i', 'v', 'p'];
    const primaryKey = order.find((k) => !provided[k]);
    const ignoredSet = new Set(ignoredKeys || []);
    const row = (k, label, value) => ({
      label,
      value,
      hint: provided[k] && !ignoredSet.has(k) ? '已知' : '计算值',
      primary: k === primaryKey,
    });
    return {
      results: [
        row('v', '电压 V', engineer(m.v, VOLT_UNITS)),
        row('i', '电流 I', engineer(m.i, AMP_UNITS)),
        row('r', '电阻 R', engineer(m.r, OHM_UNITS)),
        row('p', '功率 P', engineer(m.p, POWER_UNITS)),
      ],
      message,
      ...(usedKeys ? { usedKeys, ignoredKeys } : {}),
    };
  },
  notes: `
    <p>欧姆定律描述电压、电流和电阻之间的关系；结合电功率公式，可以在已知任意两个量的情况下求出其余量。</p>
    <div class="formula">V = I · R　　P = V · I = I²·R = V² / R</div>
    <p>填写四个输入框中的任意两个（其余留空）即可。例如输入 12 V 和 1 kΩ，会得到 12 mA 与 144 mW。</p>
    <p>该工具只处理正值；若三个以上的数值互相矛盾，会给出提示，但仍按其中一组输入计算，参与本次计算的参数会高亮为绿色，未采用的参数会高亮为红色。</p>
  `,
};

/* ---------------------------------------------------------------- 3. voltage divider */

const voltageDivider = {
  id: 'voltage-divider',
  title: '分压计算器',
  category: 'calculator',
  hue: 228,
  badge: 'V↓',
  summary: '计算电阻分压器的输出电压；也可以加上负载电阻，查看带载后的输出与效率。',
  keywords: ['分压', '分压器', '电阻', '电压', '负载', 'voltage divider'],
  kind: 'calc',
  fields: [
    { key: 'v1', label: '输入电压 V1', type: 'unitNumber', units: V_UNITS, default: 12, defaultUnit: 'v' },
    rField('r1', '电阻 R1', 1, 'kohm'),
    rField('r2', '电阻 R2', 1, 'kohm'),
    rField('r3', '负载电阻 R3（可选）', '', 'kohm', { placeholder: '留空表示空载' }),
  ],
  compute(v) {
    const { v1, r1, r2, r3 } = v;
    if (!isNum(v1) || !isNum(r1) || !isNum(r2)) return { message: '请输入输入电压、R1 和 R2。' };
    if (r1 <= 0 || r2 <= 0) return { error: '电阻必须大于 0。' };
    const loaded = isNum(r3) && r3 > 0;
    const r2eq = loaded ? (r2 * r3) / (r2 + r3) : r2;
    const vout = v1 * r2eq / (r1 + r2eq);
    const voutOpen = v1 * r2 / (r1 + r2);
    const current = v1 / (r1 + r2eq);
    const pTotal = v1 * current;
    const pOut = loaded ? (vout * vout) / r3 : (vout * vout) / r2;
    const pR1 = current * current * r1;
    let message = '';
    if (loaded && r3 <= 0) message = '';
    const results = [
      { label: loaded ? '带载输出电压 Vout' : '输出电压 Vout', value: engineer(vout, VOLT_UNITS), primary: true },
      { label: '分压比', value: `${fmt((r2eq / (r1 + r2eq)) * 100, 4)} %` },
      { label: '总电流', value: engineer(current, AMP_UNITS) },
      { label: '总功率', value: engineer(pTotal, POWER_UNITS) },
      { label: 'R1 功耗', value: engineer(pR1, POWER_UNITS) },
    ];
    if (loaded) {
      results.push({ label: '空载输出电压', value: engineer(voutOpen, VOLT_UNITS), hint: '去掉负载时的输出' });
      results.push({ label: '负载功率', value: engineer(pOut, POWER_UNITS) });
      results.push({ label: '效率 η', value: `${fmt((pOut / pTotal) * 100, 4)} %` });
    } else {
      results.push({ label: 'R2 功耗', value: engineer((vout * vout) / r2, POWER_UNITS) });
    }
    return { results, message };
  },
  notes: `
    <p>空载时，输出电压由 R1 与 R2 的分压比决定：</p>
    <div class="formula">V<sub>out</sub> = V<sub>in</sub> · R<sub>2</sub> / (R<sub>1</sub> + R<sub>2</sub>)</div>
    <p>接入负载 R3 后，R2 与 R3 先并联，再与 R1 分压：</p>
    <div class="formula">R<sub>2′</sub> = R<sub>2</sub> ∥ R<sub>3</sub>　　V<sub>out</sub> = V<sub>in</sub> · R<sub>2′</sub> / (R<sub>1</sub> + R<sub>2′</sub>)</div>
    <p>若希望输出更稳定，应让负载电阻远大于 R2，或者降低分压器的等效输出阻抗。</p>
  `,
};

/* ---------------------------------------------------------------- 4. RC / RL / LC filter */

const filterTool = {
  id: 'low-high-pass-filter',
  title: '低通/高通滤波器计算器',
  category: 'calculator',
  hue: 214,
  badge: 'RC',
  summary: '计算 RC、RL、LC 滤波器的 -3 dB 截止频率，也可以由目标频率反算元件值。',
  keywords: ['滤波', '低通', '高通', '截止频率', 'RC', 'RL', 'LC', 'fc', 'filter'],
  kind: 'calc',
  fields: [
    {
      key: 'pass', label: '滤波器类型', type: 'segmented', default: 'low',
      options: [{ value: 'low', label: '低通' }, { value: 'high', label: '高通' }],
    },
    {
      key: 'circuit', label: '电路结构', type: 'segmented', default: 'RC',
      options: [{ value: 'RC', label: 'RC' }, { value: 'RL', label: 'RL' }, { value: 'LC', label: 'LC' }],
    },
    rField('r', '电阻 R', 1, 'kohm'),
    { key: 'c', label: '电容 C', type: 'unitNumber', units: C_UNITS, default: 100, defaultUnit: 'nf', visible: (v) => v.circuit === 'RC' || v.circuit === 'LC' },
    { key: 'l', label: '电感 L', type: 'unitNumber', units: L_UNITS, default: 10, defaultUnit: 'mh', visible: (v) => v.circuit === 'RL' || v.circuit === 'LC' },
    { key: 'f', label: '截止频率（可选）', type: 'unitNumber', units: FREQ_UNITS_F, default: '', defaultUnit: 'khz', placeholder: '留空则自动计算', hint: '填入目标频率可反算缺少的元件值' },
  ],
  compute(v) {
    const { circuit, pass } = v;
    let R = v.r, C = v.c, L = v.l, f = v.f;
    for (const [name, val] of [['R', R], ['C', C], ['L', L], ['f', f]]) {
      if (isNum(val) && val <= 0) return { error: `${name} 必须大于 0。` };
    }
    const use = (x) => isNum(x) && x > 0;
    const warn = [];
    let usedKeys = [];
    let ignoredKeys = [];
    let solved = '';
    let effectiveF = f;

    if (circuit === 'RC') {
      if (use(R) && use(C)) {
        const fc = 1 / (2 * Math.PI * R * C);
        if (use(f) && Math.abs(f - fc) / fc > 0.01) {
          warn.push('输入的截止频率与 R、C 计算值不一致，已按元件参数计算。');
          usedKeys = ['r', 'c'];
          ignoredKeys = ['f'];
        }
        f = fc; solved = 'f';
      } else if (use(R) && use(f)) { C = 1 / (2 * Math.PI * f * R); solved = 'C'; }
      else if (use(C) && use(f)) { R = 1 / (2 * Math.PI * f * C); solved = 'R'; }
      else return { message: '请输入电阻和电容；或输入截止频率与其中一个元件值。' };
    } else if (circuit === 'RL') {
      if (use(R) && use(L)) {
        const fc = R / (2 * Math.PI * L);
        if (use(f) && Math.abs(f - fc) / fc > 0.01) {
          warn.push('输入的截止频率与 R、L 计算值不一致，已按元件参数计算。');
          usedKeys = ['r', 'l'];
          ignoredKeys = ['f'];
        }
        f = fc; solved = 'f';
      } else if (use(R) && use(f)) { L = R / (2 * Math.PI * f); solved = 'L'; }
      else if (use(L) && use(f)) { R = 2 * Math.PI * f * L; solved = 'R'; }
      else return { message: '请输入电阻和电感；或输入截止频率与其中一个元件值。' };
    } else {
      if (use(L) && use(C)) {
        const fc = 1 / (2 * Math.PI * Math.sqrt(L * C));
        if (use(f) && Math.abs(f - fc) / fc > 0.01) {
          warn.push('输入的截止频率与 L、C 计算值不一致，已按元件参数计算。');
          usedKeys = ['l', 'c'];
          ignoredKeys = ['f'];
        }
        f = fc; solved = 'f';
      } else if (use(L) && use(f)) { C = 1 / (Math.pow(2 * Math.PI * f, 2) * L); solved = 'C'; }
      else if (use(C) && use(f)) { L = 1 / (Math.pow(2 * Math.PI * f, 2) * C); solved = 'L'; }
      else return { message: '请输入电感和电容；或输入截止频率与其中一个元件值。' };
    }

    const results = [
      { label: '截止频率 f_c（-3 dB）', value: engineer(f, FREQ_UNITS), primary: true, hint: solved === 'f' ? '由元件参数计算' : '由输入的目标频率' },
      { label: '电阻 R', value: engineer(R, OHM_UNITS) },
    ];
    if (circuit === 'RC') results.push({ label: '电容 C', value: engineer(C, CAP_UNITS) });
    if (circuit === 'RL') results.push({ label: '电感 L', value: engineer(L, IND_UNITS) });
    if (circuit === 'LC') {
      results.push({ label: '电感 L', value: engineer(L, IND_UNITS) });
      results.push({ label: '电容 C', value: engineer(C, CAP_UNITS) });
      results.push({ label: '特征阻抗 √(L/C)', value: engineer(Math.sqrt(L / C), OHM_UNITS) });
    }
    if (circuit === 'RC') results.push({ label: '时间常数 τ = RC', value: engineer(R * C, TIME_UNITS) });
    if (circuit === 'RL') results.push({ label: '时间常数 τ = L/R', value: engineer(L / R, TIME_UNITS) });
    results.push({ label: '通带', value: pass === 'low' ? '低于 f_c 的频率' : '高于 f_c 的频率' });
    if (isNum(v.f) && solved !== 'f') results.push({ label: '目标截止频率', value: engineer(v.f, FREQ_UNITS), hint: '用于反算元件' });
    return { results, message: warn.join(' '), ...(usedKeys.length ? { usedKeys, ignoredKeys } : {}) };
  },
  notes: `
    <p>一阶无源滤波器的截止频率（幅度下降 3 dB，约为原来的 70.7%）由元件值决定：</p>
    <div class="formula">RC：f<sub>c</sub> = 1 / (2πRC)　　RL：f<sub>c</sub> = R / (2πL)　　LC：f<sub>c</sub> = 1 / (2π√(LC))</div>
    <p>低通滤波器允许低于 f_c 的信号通过；高通滤波器允许高于 f_c 的信号通过。输入其中两个量，第三个量会自动求出。</p>
    <p class="note-muted">这里的 LC 结果按理想无损元件、2 阶低通/高通拓扑估算；实际响应还要考虑元件寄生参数与负载效应。</p>
  `,
};

/* ---------------------------------------------------------------- 5. 555 timer */

const timer555 = {
  id: '555-timer',
  title: '555 定时器计算器',
  category: 'calculator',
  hue: 204,
  badge: '555',
  summary: '根据 R、C 值计算 555 定时器在单稳态与无稳态模式下的脉宽、频率与占空比。',
  keywords: ['555', '定时器', '单稳态', '无稳态', '占空比', '脉宽', '频率', 'timer'],
  kind: 'calc',
  fields: [
    {
      key: 'mode', label: '工作模式', type: 'segmented', default: 'astable',
      options: [{ value: 'monostable', label: '单稳态' }, { value: 'astable', label: '无稳态' }],
    },
    rField('r1', '电阻 R1', 10, 'kohm'),
    rField('r2', '电阻 R2', 10, 'kohm', { visible: (v) => v.mode === 'astable' }),
    { key: 'c', label: '电容 C1', type: 'unitNumber', units: C_UNITS, default: 10, defaultUnit: 'nf' },
  ],
  compute(v) {
    const { r1, r2, c } = v;
    if (!isNum(r1) || !isNum(c)) return { message: '请输入电阻 R1 和电容 C1。' };
    if (r1 <= 0 || c <= 0) return { error: '电阻和电容必须大于 0。' };
    if (v.mode === 'monostable') {
      const t = 1.1 * r1 * c;
      return {
        results: [
          { label: '输出脉冲宽度 T', value: engineer(t, TIME_UNITS), primary: true, hint: 'T = 1.1 × R1 × C1' },
          { label: 'R1 × C1 时间常数', value: engineer(r1 * c, TIME_UNITS) },
          { label: '说明', value: '触发后输出一个高电平脉冲' },
        ],
      };
    }
    if (!isNum(r2)) return { message: '无稳态模式需要 R1、R2 和 C1。' };
    if (r2 <= 0) return { error: '电阻必须大于 0。' };
    const tHigh = 0.693 * (r1 + r2) * c;
    const tLow = 0.693 * r2 * c;
    const period = tHigh + tLow;
    const freq = 1 / period;
    const duty = (tHigh / period) * 100;
    return {
      results: [
        { label: '输出频率 f', value: engineer(freq, FREQ_UNITS), primary: true, hint: 'f = 1.44 / ((R1 + 2R2) × C1)' },
        { label: '高电平时间', value: engineer(tHigh, TIME_UNITS) },
        { label: '低电平时间', value: engineer(tLow, TIME_UNITS) },
        { label: '占空比', value: `${fmt(duty, 4)} %`, hint: '(R1 + R2) / (R1 + 2R2)' },
        { label: '周期', value: engineer(period, TIME_UNITS) },
      ],
    };
  },
  notes: `
    <p><strong>单稳态</strong>：每次触发产生一个固定宽度的高电平脉冲。</p>
    <div class="formula">T = 1.1 × R × C</div>
    <p><strong>无稳态</strong>：输出持续方波，由 R1、R2、C1 决定高、低电平时间。</p>
    <div class="formula">t<sub>H</sub> = 0.693 (R<sub>1</sub> + R<sub>2</sub>) C　　t<sub>L</sub> = 0.693 R<sub>2</sub> C</div>
    <div class="formula">f = 1.44 / ((R<sub>1</sub> + 2R<sub>2</sub>) C)　　占空比 = (R<sub>1</sub> + R<sub>2</sub>) / (R<sub>1</sub> + 2R<sub>2</sub>)</div>
    <p class="note-muted">以上为理想估算；实际频率还受 555 芯片阈值偏差、电容容差与温度影响。</p>
  `,
};

/* ---------------------------------------------------------------- 6. attenuator pads */

const attenuatorTool = {
  id: 'attenuator',
  title: '衰减器计算器',
  category: 'calculator',
  hue: 268,
  badge: 'dB',
  summary: '输入衰减量与系统阻抗，计算 π 型、桥接 T 型、反射式和 T 型衰减器的电阻值。',
  keywords: ['衰减器', '衰减', 'dB', 'pi', 'π 型', 'T 型', '桥接 T', '反射式', '射频', 'attenuator'],
  kind: 'calc',
  fields: [
    {
      key: 'type', label: '衰减器类型', type: 'segmented', default: 'pi',
      options: [
        { value: 'pi', label: 'π 型' },
        { value: 'bridged', label: '桥接 T 型' },
        { value: 'reflection', label: '反射式' },
        { value: 'tee', label: 'T 型' },
      ],
    },
    { key: 'db', label: '衰减量', type: 'number', unit: 'dB', default: 6, min: 0, step: 'any' },
    rField('z', '系统阻抗 Z₀', 50, 'ohm'),
  ],
  compute(v) {
    const A = v.db, Z = v.z;
    if (!isNum(A) || !isNum(Z)) return { message: '请输入衰减量和系统阻抗。' };
    if (A <= 0) return { error: '衰减量必须大于 0 dB。' };
    if (Z <= 0) return { error: '阻抗必须大于 0 Ω。' };
    const K = Math.pow(10, A / 20);
    if (!Number.isFinite(K) || K === 1) return { error: '衰减量超出可计算范围。' };
    let r1, r2, roles;
    if (v.type === 'pi') {
      r1 = Z * (K + 1) / (K - 1);
      r2 = Z * (K - 1 / K) / 2;
      roles = ['并联分流电阻 R1（输入、输出各一只）', '串联电阻 R2'];
    } else if (v.type === 'bridged') {
      r1 = Z * (K - 1);
      r2 = Z / (K - 1);
      roles = ['电阻 R1', '电阻 R2'];
    } else if (v.type === 'reflection') {
      r1 = Z * (K + 1) / (K - 1);
      r2 = Z * (K - 1) / (K + 1);
      roles = ['电阻 R1（大于 Z₀ 的解）', '电阻 R2（小于 Z₀ 的解）'];
    } else {
      r1 = Z * (K - 1) / (K + 1);
      r2 = 2 * Z * K / (K * K - 1);
      roles = ['串联电阻 R1（输入、输出各一只）', '并联电阻 R2'];
    }
    const results = [
      { label: 'R1', value: engineer(r1, OHM_UNITS), primary: true, hint: roles[0] },
      { label: 'R2', value: engineer(r2, OHM_UNITS), hint: roles[1] },
      { label: '衰减量', value: `${fmt(A, 4)} dB`, hint: `K = ${fmt(K, 5)}（电压比）` },
      { label: '系统阻抗', value: engineer(Z, OHM_UNITS) },
    ];
    if (v.type === 'reflection') {
      results.push({ label: '说明', value: '两个解分别对应阻值高于/低于 Z₀，按实际选取' });
    }
    return { results };
  },
  notes: `
    <p>衰减器在匹配系统中按固定比例衰减信号。令 K 为电压衰减比的倒数：</p>
    <div class="formula">K = 10<sup>dB/20</sup></div>
    <table class="data-table">
      <thead><tr><th>类型</th><th>R1</th><th>R2</th></tr></thead>
      <tbody>
        <tr><td>π 型</td><td>Z₀·(K+1)/(K−1)</td><td>Z₀·(K−1/K)/2</td></tr>
        <tr><td>桥接 T 型</td><td>Z₀·(K−1)</td><td>Z₀/(K−1)</td></tr>
        <tr><td>反射式</td><td>Z₀·(K+1)/(K−1)</td><td>Z₀·(K−1)/(K+1)</td></tr>
        <tr><td>T 型</td><td>Z₀·(K−1)/(K+1)</td><td>2Z₀K/(K²−1)</td></tr>
      </tbody>
    </table>
    <p>反射式衰减器由两个相等、接地并接在同一节点的电阻组成，因此会得到大于和小于系统阻抗的两个解。</p>
  `,
};

/* ---------------------------------------------------------------- 7. battery life */

const batteryLife = {
  id: 'battery-life',
  title: '电池续航时间计算器',
  category: 'calculator',
  hue: 148,
  badge: 'mAh',
  summary: '根据电池容量与平均负载电流，估算电池能持续多长时间。',
  keywords: ['电池', '续航', '电池寿命', 'mAh', '容量', '电池寿命计算', 'battery'],
  kind: 'calc',
  fields: [
    { key: 'cap', label: '电池容量', type: 'unitNumber', units: [{ id: 'ah', label: 'Ah', factor: 1 }, { id: 'mah', label: 'mAh', factor: 1e-3 }], default: 2000, defaultUnit: 'mah' },
    { key: 'cur', label: '平均放电电流', type: 'unitNumber', units: [{ id: 'a', label: 'A', factor: 1 }, { id: 'ma', label: 'mA', factor: 1e-3 }, { id: 'ua', label: 'µA', factor: 1e-6 }], default: 20, defaultUnit: 'ma' },
  ],
  compute(v) {
    const { cap, cur } = v;
    if (!isNum(cap) || !isNum(cur)) return { message: '请输入电池容量和负载电流。' };
    if (cap <= 0 || cur <= 0) return { error: '容量和电流必须大于 0。' };
    const hours = cap / cur;
    return {
      results: [
        { label: '预计电池续航时间', value: `${fmt(hours, 5)} 小时`, primary: true, hint: `${fmt(cap * 1000, 5)} mAh ÷ ${fmt(cur * 1000, 5)} mA` },
        { label: '约合小时', value: `${fmt(hours, 5)} 小时` },
        { label: '约合天', value: `${fmt(hours / 24, 5)} 天` },
        { label: '约合年', value: `${fmt(hours / (24 * 365), 4)} 年` },
        { label: '电池能量', value: engineer(cap * 3.7, [{ factor: 1, label: 'Wh' }, { factor: 1e3, label: 'kWh' }]) + '（按 3.7 V 估算）', hint: '仅作参考，实际取决于电池化学体系' },
      ],
    };
  },
  notes: `
    <p>续航时间由容量除以平均电流得到：</p>
    <div class="formula">t = 容量 (mAh) / 平均电流 (mA)</div>
    <p>换算关系：1 天 = 24 小时，1 周 = 168 小时，1 月按 30 天计，1 年按 365 天计。</p>
    <p class="note-muted">实际续航还受电池自放电、温度、放电倍率、DC-DC 转换效率以及电流峰值影响。若电池数据以 Wh 给出，可先用 Wh ÷ 标称电压换算为 Ah。</p>
  `,
};

/* ---------------------------------------------------------------- 8. LED series resistor */

const ledResistor = {
  id: 'led-series-resistor',
  title: 'LED 串联电阻计算器',
  category: 'calculator',
  hue: 52,
  badge: 'LED',
  summary: '根据电源电压、LED 正向电压和正向电流，计算限流电阻和电阻功耗。',
  keywords: ['LED', '串联电阻', '限流电阻', '正向电压', '正向电流', '电阻', 'led resistor'],
  kind: 'calc',
  fields: [
    { key: 'vs', label: '供电电压', type: 'number', unit: 'V', default: 5, min: 0, step: 'any' },
    { key: 'vf', label: 'LED 正向电压 Vf', type: 'number', unit: 'V', default: 2, min: 0, step: 'any' },
    { key: 'if', label: '正向电流 If', type: 'unitNumber', units: I_UNITS, default: 20, defaultUnit: 'ma' },
    { key: 'count', label: '串联 LED 数量', type: 'number', unit: '个', default: 1, min: 1, step: 1 },
  ],
  compute(v) {
    const { vs, vf } = v;
    const count = Number.isFinite(Number(v.count)) ? Math.max(1, Math.round(Number(v.count))) : 1;
    if (!isNum(vs) || !isNum(vf) || !isNum(v.if)) return { message: '请输入供电电压、正向电压和正向电流。' };
    if (v.if <= 0) return { error: '正向电流必须大于 0。' };
    const totalVf = vf * count;
    const drop = vs - totalVf;
    if (drop <= 0) return { error: `电源电压必须高于 ${count} 个串联 LED 的总正向压降 (${fmt(totalVf, 4)} V)。` };
    const R = drop / v.if;
    const P = drop * v.if;
    const R24 = nextE24(R);
    const actualI = drop / R24;
    return {
      results: [
        { label: '所需串联电阻', value: engineer(R, OHM_UNITS), primary: true, hint: `R = (${fmt(vs, 4)} V − ${fmt(totalVf, 4)} V) ÷ ${fmt(v.if * 1000, 4)} mA` },
        { label: '最接近的 E24 标准值', value: engineer(R24, OHM_UNITS), hint: '不小于计算值的最小 E24 电阻' },
        { label: '电阻功耗', value: engineer(P, POWER_UNITS), hint: '建议选择额定功率为计算值 2–10 倍的电阻' },
        { label: '使用标准值时的实际电流', value: engineer(actualI, AMP_UNITS) },
        { label: 'LED 总正向压降', value: `${fmt(totalVf, 4)} V` },
        { label: '电源余量', value: `${fmt(drop, 4)} V` },
      ],
    };
  },
  notes: `
    <p>串联电阻用来限制流过 LED 的电流：</p>
    <div class="formula">R = (V<sub>电源</sub> − n · V<sub>f</sub>) / I<sub>f</sub></div>
    <p>电阻消耗的功率为 <code>P = (V电源 − n·Vf) × If</code>。为避免电阻发热过大，所选电阻的额定功率应留出充分余量（通常取计算功率的 2 至 10 倍）。</p>
    <p class="note-muted">Vf 会随温度和电流变化，设计时应查阅 LED 数据手册；多个 LED 串联时，总正向压降为 n × Vf。</p>
  `,
};

export const circuitBasicTools = [
  resistorNetwork, ohmsLaw, voltageDivider, filterTool, timer555, attenuatorTool, batteryLife, ledResistor,
];
