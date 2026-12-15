import {
  engineer, fmt, isNum,
  OHM_UNITS, CAP_UNITS, IND_UNITS, FREQ_UNITS, TIME_UNITS,
  POWER_UNITS, VOLT_UNITS, AMP_UNITS, clamp,
} from '../lib.js';
import { R_UNITS, C_UNITS, L_UNITS, V_UNITS, I_UNITS, TIME_UNITS_F, FREQ_UNITS_F, rField } from './circuit-basic.js';

const S_UNITS = [
  { factor: 1e-6, label: 'µS' },
  { factor: 1e-3, label: 'mS' },
  { factor: 1, label: 'S' },
];
const VA_UNITS = [
  { factor: 1, label: 'VA' },
  { factor: 1e3, label: 'kVA' },
  { factor: 1e6, label: 'MVA' },
];
const VAR_UNITS = [
  { factor: 1, label: 'var' },
  { factor: 1e3, label: 'kvar' },
  { factor: 1e6, label: 'Mvar' },
];

/* ---------------------------------------------------------------- 9. capacitor safety discharge */

const capacitorDischarge = {
  id: 'capacitor-safety-discharge',
  title: '电容器安全放电计算器',
  category: 'calculator',
  hue: 190,
  badge: '放电',
  summary: '计算电容器通过电阻放电到安全电压所需的时间，或反算所需的放电电阻。',
  keywords: ['电容', '放电', '安全电压', '放电电阻', '时间常数', 'capacitor discharge', 'bleeder'],
  kind: 'calc',
  fields: [
    {
      key: 'mode', label: '求解目标', type: 'segmented', default: 'time',
      options: [{ value: 'time', label: '求放电时间' }, { value: 'resistance', label: '求放电电阻' }],
    },
    { key: 'c', label: '电容值', type: 'unitNumber', units: C_UNITS, default: 100, defaultUnit: 'uf' },
    { key: 'v0', label: '初始充电电压', type: 'number', unit: 'V', default: 24, min: 0, step: 'any' },
    { key: 'vt', label: '安全阈值电压', type: 'number', unit: 'V', default: 5, min: 0, step: 'any' },
    rField('r', '放电电阻', 1, 'kohm', { visible: (v) => v.mode === 'time' }),
    { key: 't', label: '达到安全电压的时间', type: 'unitNumber', units: TIME_UNITS_F, default: 1, defaultUnit: 's', visible: (v) => v.mode === 'resistance' },
  ],
  compute(v) {
    const { c, v0, vt } = v;
    if (!isNum(c) || !isNum(v0) || !isNum(vt)) return { message: '请输入电容值、初始电压和安全阈值电压。' };
    if (c <= 0) return { error: '电容值必须大于 0。' };
    if (!(v0 > vt && vt > 0)) return { error: '应满足：初始电压 > 安全阈值电压 > 0。' };
    const ratio = Math.log(v0 / vt);
    let R = v.r, t = v.t;
    if (v.mode === 'time') {
      if (!isNum(R)) return { message: '请输入放电电阻。' };
      if (R <= 0) return { error: '电阻必须大于 0。' };
      t = R * c * ratio;
    } else {
      if (!isNum(t)) return { message: '请输入达到安全电压的时间。' };
      if (t <= 0) return { error: '时间必须大于 0。' };
      R = t / (c * ratio);
    }
    const tau = R * c;
    const initialPower = (v0 * v0) / R;
    const totalEnergy = 0.5 * c * v0 * v0;
    const results = v.mode === 'time'
      ? [
          { label: '达到安全电压所需时间', value: engineer(t, TIME_UNITS), primary: true, hint: `t = R·C·ln(${fmt(v0, 4)} / ${fmt(vt, 4)})` },
          { label: '放电电阻', value: engineer(R, OHM_UNITS) },
          { label: '时间常数 τ = RC', value: engineer(tau, TIME_UNITS) },
          { label: '电阻上的初始功率', value: engineer(initialPower, POWER_UNITS), hint: 'P = V₀² / R，随电压下降迅速减小' },
          { label: '电压降到零释放的总能量', value: engineer(totalEnergy, [{ factor: 1e-3, label: 'mJ' }, { factor: 1, label: 'J' }]) },
        ]
      : [
          { label: '所需的放电电阻', value: engineer(R, OHM_UNITS), primary: true, hint: `R = t / (C·ln(${fmt(v0, 4)} / ${fmt(vt, 4)}))` },
          { label: '达到安全电压所需时间', value: engineer(t, TIME_UNITS) },
          { label: '时间常数 τ = RC', value: engineer(tau, TIME_UNITS) },
          { label: '电阻上的初始功率', value: engineer(initialPower, POWER_UNITS) },
          { label: '电压降到零释放的总能量', value: engineer(totalEnergy, [{ factor: 1e-3, label: 'mJ' }, { factor: 1, label: 'J' }]) },
        ];
    return { results };
  },
  notes: `
    <p>电容器通过电阻放电时，电压按指数规律下降：</p>
    <div class="formula">V(t) = V<sub>0</sub> · e<sup>−t/(RC)</sup>　　t = R·C·ln(V<sub>0</sub> / V<sub>t</sub>)</div>
    <p>时间常数 τ = RC，经过 5τ 后电压约降到初始值的 0.7%。电阻上的初始功率为 <code>V₀²/R</code>，总储能 <code>½CV₀²</code> 最终都会转化为热量。</p>
    <p class="note-muted">安全相关设计请以适用标准（如 UL、IEC）对残留电压与放电时间的要求为准，并考虑电阻的脉冲功率额定值。</p>
  `,
};

/* ---------------------------------------------------------------- 10. current divider */

const currentDivider = {
  id: 'current-divider',
  title: '分流器计算器',
  category: 'calculator',
  hue: 216,
  badge: 'I∥',
  summary: '已知总电流和多个并联电阻，计算每条支路的电流。',
  keywords: ['分流', '分流器', '并联', '电流', '支路电流', 'current divider'],
  kind: 'calc',
  fields: [
    { key: 'current', label: '电流源', type: 'unitNumber', units: I_UNITS, default: 1, defaultUnit: 'a' },
    {
      key: 'values', label: '并联电阻', type: 'list', units: R_UNITS,
      default: [{ value: 1, unit: 'kohm' }, { value: 1, unit: 'kohm' }], min: 1, max: 10, addLabel: '添加电阻器',
    },
  ],
  compute(v) {
    const list = v.values.filter(isNum);
    if (!isNum(v.current)) return { message: '请输入电流源电流。' };
    if (!list.length) return { message: '请至少输入一个电阻值。' };
    if (v.current <= 0) return { error: '电流必须大于 0。' };
    if (list.some((r) => r <= 0)) return { error: '电阻值必须大于 0。' };
    const conductance = list.reduce((a, r) => a + 1 / r, 0);
    const totalR = 1 / conductance;
    const voltage = v.current * totalR;
    const rows = list.map((r, i) => {
      const ir = voltage / r;
      return [`支路 ${i + 1}`, engineer(r, OHM_UNITS), engineer(ir, AMP_UNITS), `${fmt((ir / v.current) * 100, 4)} %`];
    });
    return {
      results: [
        { label: '等效并联电阻 R总', value: engineer(totalR, OHM_UNITS), primary: true, hint: '1/R总 = Σ(1/Rᵢ)' },
        { label: '电流源两端电压', value: engineer(voltage, VOLT_UNITS) },
        { label: '电流源总电流', value: engineer(v.current, AMP_UNITS) },
      ],
      table: {
        head: ['支路', '电阻', '支路电流', '分流比'],
        rows,
        caption: '各支路电流（Iᵢ = V / Rᵢ，V 为并联节点电压）',
      },
    };
  },
  notes: `
    <p>并联电阻两端的电压相同，因此电流会按电阻的倒数分配：</p>
    <div class="formula">R<sub>总</sub> = 1 / (1/R<sub>1</sub> + 1/R<sub>2</sub> + … + 1/R<sub>n</sub>)</div>
    <div class="formula">V = I<sub>总</sub> · R<sub>总</sub>　　I<sub>i</sub> = V / R<sub>i</sub></div>
    <p>也就是说，电阻越小，分到的电流越大。两个电阻时常用：<code>I₁ = I总 · R₂/(R₁+R₂)</code>。</p>
  `,
};

/* ---------------------------------------------------------------- 11. PCB trace width (IPC-2221) */

const PCB_CM_LEN = [
  { id: 'mm', label: 'mm', factor: 0.1 },
  { id: 'mil', label: 'mil', factor: 0.00254 },
  { id: 'in', label: 'in', factor: 2.54 },
  { id: 'um', label: 'µm', factor: 1e-4 },
];
const PCB_THICK_UNITS = [
  { id: 'oz', label: 'oz/ft²', factor: 0.0035 },
  { id: 'mil', label: 'mil', factor: 0.00254 },
  { id: 'mm', label: 'mm', factor: 0.1 },
  { id: 'um', label: 'µm', factor: 1e-4 },
];

const pcbTraceWidth = {
  id: 'pcb-trace-width',
  title: 'PCB 印制线宽度计算器',
  category: 'calculator',
  hue: 176,
  badge: 'PCB',
  summary: '按 IPC-2221 估算承载给定电流所需的走线宽度，并给出电阻、压降与功率损耗。',
  keywords: ['PCB', '走线', '印制线', '线宽', '载流', 'IPC-2221', '温升', 'trace width'],
  kind: 'calc',
  fields: [
    { key: 'current', label: '电流 I', type: 'number', unit: 'A', default: 3, min: 0, step: 'any' },
    { key: 'thickness', label: '铜厚', type: 'unitNumber', units: PCB_THICK_UNITS, default: 1, defaultUnit: 'oz' },
    { key: 'rise', label: '允许温升', type: 'number', unit: '°C', default: 10, min: 0, step: 'any' },
    { key: 'ambient', label: '环境温度', type: 'number', unit: '°C', default: 25, step: 'any' },
    { key: 'length', label: '走线长度（可选）', type: 'unitNumber', units: PCB_CM_LEN, default: 10, defaultUnit: 'mm', placeholder: '用于计算电阻、压降与损耗' },
  ],
  compute(v) {
    const { current, thickness, rise } = v;
    if (!isNum(current) || !isNum(thickness) || !isNum(rise)) return { message: '请输入电流、铜厚与允许温升。' };
    if (current <= 0 || thickness <= 0 || rise <= 0) return { error: '电流、铜厚与温升必须大于 0。' };
    const areaIntMils = Math.pow(current / (0.024 * Math.pow(rise, 0.44)), 1 / 0.725);
    const areaExtMils = Math.pow(current / (0.048 * Math.pow(rise, 0.44)), 1 / 0.725);
    const toCm2 = (mil2) => mil2 * 2.54 * 2.54 / 1e6;
    const areaInt = toCm2(areaIntMils);
    const areaExt = toCm2(areaExtMils);
    const widthIntCm = areaInt / thickness;
    const widthExtCm = areaExt / thickness;
    const ambient = isNum(v.ambient) ? v.ambient : 25;
    const temp = ambient + rise;
    const factor = 1 + 0.0039 * (temp - 25);
    const rho = 1.7e-6; // Ω·cm
    const length = isNum(v.length) ? v.length : NaN;
    const resOf = (area) => (isNum(length) ? rho * length / area * factor : NaN);
    const intR = resOf(areaInt);
    const extR = resOf(areaExt);
    const toMm = (cm) => cm * 10;
    const toMil = (cm) => cm / 0.00254;
    const rows = [
      ['所需走线宽度', `${fmt(toMm(widthExtCm), 4)} mm`, `${fmt(toMm(widthIntCm), 4)} mm`],
      ['所需走线宽度（mil）', `${fmt(toMil(widthExtCm), 4)} mil`, `${fmt(toMil(widthIntCm), 4)} mil`],
      ['走线电阻', engineer(extR, OHM_UNITS), engineer(intR, OHM_UNITS)],
      ['电压降', engineer(extR * current, VOLT_UNITS), engineer(intR * current, VOLT_UNITS)],
      ['功率损耗', engineer(current * current * extR, POWER_UNITS), engineer(current * current * intR, POWER_UNITS)],
    ];
    if (!isNum(length)) {
      rows[2][1] = rows[2][2] = '—';
      rows[3][1] = rows[3][2] = '—';
      rows[4][1] = rows[4][2] = '—';
    }
    return {
      results: [
        { label: '外层所需走线宽度', value: `${fmt(toMm(widthExtCm), 4)} mm`, primary: true, hint: `外层 k = 0.048，温升 ΔT = ${fmt(rise, 4)} °C` },
        { label: '内层所需走线宽度', value: `${fmt(toMm(widthIntCm), 4)} mm`, hint: '内层散热更差，所需宽度更大' },
        { label: '导体温度', value: `${fmt(temp, 4)} °C`, hint: '环境温度 + 温升' },
        { label: '铜厚', value: `${fmt(thickness * 10, 4)} mm`, hint: `截面积 ${fmt(areaExt * 100, 4)} mm²（外层）` },
      ],
      table: {
        head: ['参数', '外层', '内层'],
        rows,
        caption: '按 IPC-2221 曲线拟合公式计算；结果仅为初始估算',
      },
    };
  },
  notes: `
    <p>本工具使用 IPC-2221 的曲线拟合公式，根据电流与允许温升求出所需铜截面积，再除以铜厚得到走线宽度：</p>
    <div class="formula">A(mil²) = ( I / (k · ΔT<sup>0.44</sup>) )<sup>1/0.725</sup>　　k<sub>外层</sub> = 0.048，k<sub>内层</sub> = 0.024</div>
    <p>已知走线长度时，电阻按铜电阻率与温度系数计算：</p>
    <div class="formula">R = ρ · L / A · (1 + 0.0039 · (T − 25))　　ρ = 1.7×10⁻⁸ Ω·m</div>
    <p class="note-muted">IPC-2221 是偏保守的经典方法；新设计可参考 IPC-2152。实际载流能力还受铜箔粗糙度、邻近走线、过孔、强制风冷等因素影响。</p>
  `,
};

/* ---------------------------------------------------------------- 12. reactance */

const reactanceTool = {
  id: 'reactance',
  title: '电抗计算器',
  category: 'calculator',
  hue: 300,
  badge: 'Xc',
  summary: '计算指定频率下电感或电容的电抗（感抗 / 容抗）与导纳。',
  keywords: ['电抗', '感抗', '容抗', '导纳', '电感', '电容', '频率', 'reactance', 'admittance'],
  kind: 'calc',
  fields: [
    {
      key: 'kind', label: '元件类型', type: 'segmented', default: 'capacitor',
      options: [{ value: 'capacitor', label: '电容 C' }, { value: 'inductor', label: '电感 L' }],
    },
    { key: 'f', label: '频率 f', type: 'unitNumber', units: FREQ_UNITS_F, default: 1, defaultUnit: 'khz' },
    { key: 'c', label: '电容 C', type: 'unitNumber', units: C_UNITS, default: 100, defaultUnit: 'nf', visible: (v) => v.kind === 'capacitor' },
    { key: 'l', label: '电感 L', type: 'unitNumber', units: L_UNITS, default: 10, defaultUnit: 'mh', visible: (v) => v.kind === 'inductor' },
  ],
  compute(v) {
    const f = v.f;
    if (!isNum(f)) return { message: '请输入频率。' };
    if (f <= 0) return { error: '频率必须大于 0。' };
    const omega = 2 * Math.PI * f;
    if (v.kind === 'capacitor') {
      if (!isNum(v.c)) return { message: '请输入电容值。' };
      if (v.c <= 0) return { error: '电容必须大于 0。' };
      const Xc = 1 / (omega * v.c);
      return {
        results: [
          { label: '容抗 |Xc|', value: engineer(Xc, OHM_UNITS), primary: true, hint: 'Xc = 1 / (2πfC)' },
          { label: '容性导纳 |Bc|', value: engineer(1 / Xc, S_UNITS), hint: 'Bc = 2πfC' },
          { label: '角频率 ω', value: `${fmt(omega, 5)} rad/s` },
        ],
      };
    }
    if (!isNum(v.l)) return { message: '请输入电感值。' };
    if (v.l <= 0) return { error: '电感必须大于 0。' };
    const XL = omega * v.l;
    return {
      results: [
        { label: '感抗 |XL|', value: engineer(XL, OHM_UNITS), primary: true, hint: 'XL = 2πfL' },
        { label: '感性导纳 |BL|', value: engineer(1 / XL, S_UNITS), hint: 'BL = 1 / (2πfL)' },
        { label: '角频率 ω', value: `${fmt(omega, 5)} rad/s` },
      ],
    };
  },
  notes: `
    <p>电抗是电感和电容对交变电流的阻碍作用，大小与频率有关：</p>
    <div class="formula">X<sub>L</sub> = 2πfL　　X<sub>C</sub> = 1 / (2πfC)</div>
    <p>导纳是阻抗的倒数，大小为 <code>B = 1 / X</code>。电感电流滞后电压 90°，电容电流超前电压 90°。</p>
    <p class="note-muted">这里计算的是理想元件的电抗绝对值；实际元件还有寄生电阻、寄生电感/电容与自谐振频率等限制。</p>
  `,
};

/* ---------------------------------------------------------------- 13. capacitor networks */

const capacitorNetwork = {
  id: 'series-parallel-capacitor',
  title: '串联和并联电容器计算器',
  category: 'calculator',
  hue: 156,
  badge: 'C∥',
  summary: '输入多个电容值，计算串联或并联后的总电容。',
  keywords: ['电容', '串联', '并联', '总电容', '等效电容', 'capacitor'],
  kind: 'calc',
  fields: [
    {
      key: 'mode', label: '连接方式', type: 'segmented', default: 'parallel',
      options: [{ value: 'parallel', label: '并联' }, { value: 'series', label: '串联' }],
    },
    {
      key: 'values', label: '电容值', type: 'list', units: C_UNITS,
      default: [{ value: 100, unit: 'nf' }, { value: 100, unit: 'nf' }], min: 1, max: 10, addLabel: '添加电容器',
    },
  ],
  compute(v) {
    const list = v.values.filter(isNum);
    if (!list.length) return { message: '请至少输入一个电容值。' };
    if (list.some((c) => c <= 0)) return { error: '电容值必须大于 0。' };
    const parallel = list.reduce((a, b) => a + b, 0);
    const series = 1 / list.reduce((a, b) => a + 1 / b, 0);
    const total = v.mode === 'series' ? series : parallel;
    return {
      results: [
        { label: total === series ? '串联总电容' : '并联总电容', value: engineer(total, CAP_UNITS), primary: true },
        { label: '串联总电容', value: engineer(series, CAP_UNITS), hint: '1/C = 1/C₁ + 1/C₂ + …' },
        { label: '并联总电容', value: engineer(parallel, CAP_UNITS), hint: 'C = C₁ + C₂ + …' },
        { label: '电容数量', value: String(list.length), unit: '个' },
      ],
    };
  },
  notes: `
    <p>电容的串并联规律与电阻相反。并联相当于增加了极板面积，电容相加；串联相当于增大了极板间距，总电容的倒数相加。</p>
    <div class="formula">C<sub>并联</sub> = C<sub>1</sub> + C<sub>2</sub> + … + C<sub>n</sub></div>
    <div class="formula">1 / C<sub>串联</sub> = 1 / C<sub>1</sub> + 1 / C<sub>2</sub> + … + 1 / C<sub>n</sub></div>
    <p class="note-muted">串联后每个电容承受的电压按容值反比分配；耐压再高也可能因容差导致电压分配不均，必要时需并联均压电阻。</p>
  `,
};

/* ---------------------------------------------------------------- 14. three-phase power */

const threePhase = {
  id: 'three-phase',
  title: '三相计算器',
  category: 'calculator',
  hue: 222,
  badge: '3~',
  summary: '估算三角/星形接法三相系统的线电压、线电流、相电压、相电流及有功、无功、视在功率。',
  keywords: ['三相', '功率', '线电压', '相电压', '星形', '三角', '有功功率', '无功功率', '三相电'],
  kind: 'calc',
  fields: [
    {
      key: 'connection', label: '接法', type: 'segmented', default: 'delta',
      options: [{ value: 'delta', label: '三角 Δ' }, { value: 'star', label: '星形 Y' }],
    },
    { key: 'vline', label: '线电压 V_line', type: 'unitNumber', units: V_UNITS, default: 400, defaultUnit: 'v' },
    { key: 'iline', label: '线电流 I_line', type: 'unitNumber', units: I_UNITS, default: 10, defaultUnit: 'a' },
    { key: 's', label: '视在功率 S（可选）', type: 'unitNumber', units: [{ id: 'va', label: 'VA', factor: 1 }, { id: 'kva', label: 'kVA', factor: 1e3 }], default: '', defaultUnit: 'kva' },
    { key: 'p', label: '有功功率 P（可选）', type: 'unitNumber', units: [{ id: 'w', label: 'W', factor: 1 }, { id: 'kw', label: 'kW', factor: 1e3 }], default: 6, defaultUnit: 'kw' },
    { key: 'q', label: '无功功率 Q（可选）', type: 'unitNumber', units: [{ id: 'var', label: 'var', factor: 1 }, { id: 'kvar', label: 'kvar', factor: 1e3 }], default: '', defaultUnit: 'kvar' },
  ],
  compute(v) {
    let V = v.vline, I = v.iline, S = v.s, P = v.p, Q = v.q;
    const providedP = isNum(P);
    for (const [name, val] of [['线电压', V], ['线电流', I], ['视在功率', S], ['有功功率', P], ['无功功率', Q]]) {
      if (isNum(val) && val <= 0) return { error: `${name}必须大于 0。` };
    }
    const rt3 = Math.sqrt(3);
    const msgs = [];
    if (!isNum(S) && isNum(V) && isNum(I)) S = rt3 * V * I;
    if (!isNum(S) && isNum(P) && isNum(Q)) S = Math.hypot(P, Q);
    if (isNum(S) && isNum(P) && isNum(Q)) {
      if (Math.abs(S - Math.hypot(P, Q)) / S > 0.01) msgs.push('S、P、Q 三者不满足 S² = P² + Q²，请检查输入。');
    }
    if (isNum(S) && isNum(P) && !isNum(Q)) {
      if (P > S * 1.0001) return { error: '有功功率 P 不能大于视在功率 S。' };
      Q = Math.sqrt(Math.max(0, S * S - P * P));
    }
    if (isNum(S) && isNum(Q) && !isNum(P)) {
      if (Q > S * 1.0001) return { error: '无功功率 Q 不能大于视在功率 S。' };
      P = Math.sqrt(Math.max(0, S * S - Q * Q));
    }
    if (isNum(S) && !isNum(V) && isNum(I)) V = S / (rt3 * I);
    if (isNum(S) && isNum(V) && !isNum(I)) I = S / (rt3 * V);
    if (!isNum(P) && !isNum(Q) && isNum(S)) msgs.push('再输入有功功率 P 或无功功率 Q，即可计算功率因数与相位角。');
    const star = v.connection === 'star';
    const Vph = isNum(V) ? (star ? V / rt3 : V) : NaN;
    const Iph = isNum(I) ? (star ? I : I / rt3) : NaN;
    const pf = isNum(S) && isNum(P) ? clamp(P / S, -1, 1) : NaN;
    const angle = isNum(pf) ? Math.acos(pf) * 180 / Math.PI : NaN;
    const results = [];
    const primaryP = isNum(P) && !providedP;
    const primaryS = !primaryP && isNum(S) && !isNum(v.s);
    const push = (label, value, hint, primary = false) => results.push({ label, value, hint, primary });
    if (isNum(P)) push('有功功率 P', engineer(P, POWER_UNITS), providedP ? '已知' : '已由其余量求出', primaryP);
    if (isNum(S)) push('视在功率 S', engineer(S, VA_UNITS), isNum(v.s) ? '已知' : '已由其余量求出', primaryS);
    if (isNum(Q)) push('无功功率 Q', engineer(Q, VAR_UNITS), isNum(v.q) ? '已知' : '已由其余量求出');
    if (isNum(Vph)) push('相电压 V_ph', engineer(Vph, VOLT_UNITS), star ? 'Y 接：V_ph = V_line / √3' : 'Δ 接：V_ph = V_line');
    if (isNum(Iph)) push('相电流 I_ph', engineer(Iph, AMP_UNITS), star ? 'Y 接：I_ph = I_line' : 'Δ 接：I_ph = I_line / √3');
    if (isNum(pf)) push('功率因数 cosφ', fmt(pf, 5), 'cosφ = P / S');
    if (isNum(angle)) push('相位角', `${fmt(angle, 5)}°`, 'φ = arccos(P / S)');
    if (isNum(V)) push('线电压 V_line', engineer(V, VOLT_UNITS));
    if (isNum(I)) push('线电流 I_line', engineer(I, AMP_UNITS));
    if (!results.length) return { message: '请输入线电压与线电流，或视在功率与其中一项。' };
    return { results, message: msgs.join(' ') };
  },
  notes: `
    <p>对称三相系统中，视在功率与线电压、线电流的关系为 <code>S = √3·V_line·I_line</code>。相电压、相电流与接法有关：</p>
    <div class="formula">星形 (Y)：V<sub>ph</sub> = V<sub>line</sub>/√3，I<sub>ph</sub> = I<sub>line</sub></div>
    <div class="formula">三角形 (Δ)：V<sub>ph</sub> = V<sub>line</sub>，I<sub>ph</sub> = I<sub>line</sub>/√3</div>
    <p>有功、无功与视在功率构成功率三角形：<code>S² = P² + Q²</code>，功率因数 <code>cosφ = P/S</code>。本工具支持输入其中若干量并自动补全其余量。</p>
  `,
};

/* ---------------------------------------------------------------- 15. RC time constant */

const timeConstant = {
  id: 'time-constant',
  title: '时间常数计算器',
  category: 'calculator',
  hue: 132,
  badge: 'τ',
  summary: '计算 RC 电路的时间常数，以及电容充电到指定电压时储存的能量。',
  keywords: ['时间常数', 'RC', 'τ', '电容', '电阻', '充电', '能量', 'time constant'],
  kind: 'calc',
  fields: [
    { key: 'v', label: '电压', type: 'number', unit: 'V', default: 5, min: 0, step: 'any' },
    { key: 'c', label: '电容', type: 'unitNumber', units: C_UNITS, default: 100, defaultUnit: 'uf' },
    { key: 'r', label: '负载电阻', type: 'unitNumber', units: R_UNITS, default: 10, defaultUnit: 'kohm' },
  ],
  compute(v) {
    const { c, r } = v;
    if (!isNum(c) || !isNum(r)) return { message: '请输入电容和负载电阻。' };
    if (c <= 0 || r <= 0) return { error: '电容和电阻必须大于 0。' };
    const tau = r * c;
    const results = [
      { label: '时间常数 τ = R·C', value: engineer(tau, TIME_UNITS), primary: true, hint: '电容电压达到最终值约 63.2% 所需的时间' },
      { label: '5τ（约充电完成）', value: engineer(5 * tau, TIME_UNITS), hint: '此时电压约为最终值的 99.3%' },
    ];
    if (isNum(v.v)) {
      if (v.v < 0) return { error: '电压不能为负数。' };
      results.push({ label: '电容储能 ½CV²', value: engineer(0.5 * c * v.v * v.v, [{ factor: 1e-6, label: 'µJ' }, { factor: 1e-3, label: 'mJ' }, { factor: 1, label: 'J' }]) });
      results.push({ label: 't = τ 时的电容电压', value: `${fmt(0.63212 * v.v, 5)} V`, hint: 'V(τ) ≈ 0.632 × V' });
    }
    return { results };
  },
  notes: `
    <p>RC 电路的时间常数是电阻与电容的乘积，它决定了电容充放电的快慢：</p>
    <div class="formula">τ = R × C　　V(t) = V<sub>∞</sub> · (1 − e<sup>−t/τ</sup>)</div>
    <p>经过 1τ 电压达到约 63.2%，3τ 约 95%，5τ 约 99.3%。电容储存的能量为：</p>
    <div class="formula">E = ½ · C · V²</div>
  `,
};

/* ---------------------------------------------------------------- 16. PCB trace impedance (IPC-2141) */

const PCB_MM = [
  { id: 'mm', label: 'mm', factor: 1 },
  { id: 'mil', label: 'mil', factor: 0.0254 },
  { id: 'um', label: 'µm', factor: 0.001 },
  { id: 'in', label: 'in', factor: 25.4 },
];

const WIDTH_TYPES = ['microstrip', 'edge-microstrip', 'stripline', 'edge-stripline'];
const supportsWidth = (type) => WIDTH_TYPES.includes(type);

const zOf = (type, g) => {
  switch (type) {
    case 'microstrip':
    case 'edge-microstrip': {
      const { t, h, w, er } = g;
      return (87 / Math.sqrt(er + 1.41)) * Math.log((5.98 * h) / (0.8 * w + t));
    }
    case 'embedded-microstrip': {
      const { t, h, hp, w, er } = g;
      const eff = er * (1 - Math.exp(-1.55 * h / hp));
      return (60 / Math.sqrt(eff)) * Math.log((5.98 * hp) / (0.8 * w + t));
    }
    case 'stripline':
    case 'edge-stripline': {
      const { t, h, w, er } = g;
      return (60 / Math.sqrt(er)) * Math.log((1.9 * (2 * h + t)) / (0.8 * w + t));
    }
    case 'asym-stripline': {
      const { t, ha, hb, w, er } = g;
      const h = Math.min(ha, hb), h1 = Math.max(ha, hb);
      return (80 / Math.sqrt(er)) * Math.log((1.9 * (2 * h + t)) / (0.8 * w + t)) * (1 - h / (4 * h1));
    }
    case 'broadside-stripline': {
      const { t, hp, ht, w, er } = g;
      return (80 / Math.sqrt(er)) * Math.log((1.9 * (2 * hp + t)) / (0.8 * w + t)) * (1 - hp / (4 * (hp + ht + t)));
    }
    default:
      return NaN;
  }
};

const zdOf = (type, g) => {
  const zo = zOf(type, g);
  if (type === 'edge-microstrip') return 2 * zo * (1 - 0.48 / Math.exp(0.96 * g.s / g.h));
  if (type === 'edge-stripline') return 2 * zo * (1 - 0.347 / Math.exp(2.9 * g.s / (2 * g.h + g.t)));
  return NaN;
};

const traceImpedance = {
  id: 'pcb-trace-impedance',
  title: '走线阻抗计算器',
  category: 'calculator',
  hue: 186,
  badge: 'Z₀',
  summary: '按 IPC-2141 计算微带线、带状线及耦合结构的特性阻抗，也可由目标阻抗反算线宽。',
  keywords: ['走线阻抗', '特性阻抗', '微带线', '带状线', '差分阻抗', 'IPC-2141', 'PCB', 'impedance'],
  kind: 'calc',
  fields: [
    {
      key: 'type', label: '结构类型', type: 'select', default: 'microstrip',
      options: [
        { value: 'microstrip', label: '微带线' },
        { value: 'embedded-microstrip', label: '嵌入式微带线' },
        { value: 'edge-microstrip', label: '边缘耦合微带线' },
        { value: 'stripline', label: '带状线' },
        { value: 'asym-stripline', label: '非对称带状线' },
        { value: 'broadside-stripline', label: '宽边耦合带状线' },
        { value: 'edge-stripline', label: '边缘耦合带状线' },
      ],
    },
    {
      key: 'mode', label: '求解目标', type: 'segmented', default: 'z',
      options: [{ value: 'z', label: '由几何求阻抗' }, { value: 'w', label: '按目标阻抗求线宽' }],
      visible: (v) => supportsWidth(v.type),
    },
    { key: 't', label: '走线厚度 t', type: 'unitNumber', units: PCB_MM, default: 0.035, defaultUnit: 'mm' },
    { key: 'w', label: '走线宽度 w', type: 'unitNumber', units: PCB_MM, default: 0.25, defaultUnit: 'mm', visible: (v) => !(v.mode === 'w' && supportsWidth(v.type)) },
    { key: 'h', label: '高度 h', type: 'unitNumber', units: PCB_MM, default: 0.2, defaultUnit: 'mm', hint: '微带线：介质厚度；带状线：到参考平面的距离；嵌入式：基底高度', visible: (v) => ['microstrip', 'embedded-microstrip', 'edge-microstrip', 'stripline', 'edge-stripline'].includes(v.type) },
    { key: 'hp', label: '高度 hp', type: 'unitNumber', units: PCB_MM, default: 0.1, defaultUnit: 'mm', hint: '嵌入式微带线：走线距参考平面的高度；宽边耦合：距平面高度', visible: (v) => ['embedded-microstrip', 'broadside-stripline'].includes(v.type) },
    { key: 'ha', label: '走线上高度 ha', type: 'unitNumber', units: PCB_MM, default: 0.2, defaultUnit: 'mm', visible: (v) => v.type === 'asym-stripline' },
    { key: 'hb', label: '走线下高度 hb', type: 'unitNumber', units: PCB_MM, default: 0.4, defaultUnit: 'mm', visible: (v) => v.type === 'asym-stripline' },
    { key: 'ht', label: '走线间高度 ht', type: 'unitNumber', units: PCB_MM, default: 0.2, defaultUnit: 'mm', visible: (v) => v.type === 'broadside-stripline' },
    { key: 's', label: '走线间距 s', type: 'unitNumber', units: PCB_MM, default: 0.2, defaultUnit: 'mm', visible: (v) => v.type === 'edge-microstrip' || v.type === 'edge-stripline' },
    { key: 'er', label: '介电常数 εr', type: 'number', default: 4.4, min: 0, step: 'any' },
    { key: 'zTarget', label: '目标阻抗 Z₀（耦合结构为 Zd）', type: 'number', unit: 'Ω', default: 50, min: 0, step: 'any', visible: (v) => v.mode === 'w' && supportsWidth(v.type) },
  ],
  compute(v) {
    const type = v.type;
    const mode = supportsWidth(type) ? v.mode : 'z';
    const g = { t: v.t, h: v.h, hp: v.hp, ha: v.ha, hb: v.hb, ht: v.ht, s: v.s, w: v.w, er: v.er };
    const require = {
      microstrip: ['t', 'h', 'w', 'er'], 'embedded-microstrip': ['t', 'h', 'hp', 'w', 'er'],
      'edge-microstrip': ['t', 'h', 'w', 's', 'er'], stripline: ['t', 'h', 'w', 'er'],
      'asym-stripline': ['t', 'ha', 'hb', 'w', 'er'], 'broadside-stripline': ['t', 'hp', 'ht', 'w', 'er'],
      'edge-stripline': ['t', 'h', 'w', 's', 'er'],
    }[type] || [];
    const needed = mode === 'w' ? require.filter((k) => k !== 'w') : require;
    for (const k of needed) if (!isNum(g[k])) return { message: '请填写完整的几何参数。' };
    if (!isNum(g.er) || g.er < 1) return { error: '介电常数应不小于 1。' };
    for (const k of requiredPositive(type, g)) if (isNum(g[k]) && g[k] <= 0) return { error: '几何尺寸必须大于 0。' };
    const coupled = type === 'edge-microstrip' || type === 'edge-stripline';
    const warns = [];
    const checkGeometry = (gg) => {
      const w = gg.w, h = gg.h;
      if (type === 'microstrip' || type === 'edge-microstrip') {
        if (w / h < 0.1 || w / h > 2) warns.push('w/h 超出 IPC-2141 的 0.1–2.0 有效范围，结果仅供参考。');
      }
      if (type === 'stripline' || type === 'edge-stripline') {
        if (gg.t / h > 0.25) warns.push('t/h 超出 0.25 的有效范围，结果仅供参考。');
        if (w / h < 0.1 || w / h > 2) warns.push('w/h 超出 0.1–2.0 的有效范围，结果仅供参考。');
      }
      if (type === 'embedded-microstrip' && gg.h / gg.hp <= 1.2) warns.push('h/hp 需大于 1.2 才符合嵌入式微带线的适用范围。');
      if (type === 'asym-stripline' && gg.t / Math.min(gg.ha, gg.hb) > 0.25) warns.push('t/h 超出 0.25 的有效范围，结果仅供参考。');
      if (type === 'broadside-stripline' && gg.t / gg.hp > 0.25) warns.push('t/hp 超出 0.25 的有效范围，结果仅供参考。');
    };
    const ro = mode === 'w' ? v.zTarget : null;
    let z0, zd, widthResult = null;
    if (mode === 'w') {
      if (!isNum(ro) || ro <= 0) return { message: '请输入目标阻抗。' };
      const objective = (w) => {
        const gg = { ...g, w };
        return coupled ? zdOf(type, gg) : zOf(type, gg);
      };
      const lo = 1e-4, hi = 200;
      const flo = objective(lo), fhi = objective(hi);
      if (!(flo > ro && fhi < ro)) return { error: '目标阻抗超出当前结构的可实现范围，请调整介电常数、高度或间距。' };
      let a = lo, b = hi;
      for (let i = 0; i < 80; i++) {
        const m = (a + b) / 2;
        if (objective(m) > ro) a = m; else b = m;
      }
      widthResult = (a + b) / 2;
      g.w = widthResult;
      z0 = zOf(type, g);
      zd = zdOf(type, g);
      checkGeometry(g);
    } else {
      z0 = zOf(type, g);
      zd = zdOf(type, g);
      checkGeometry(g);
    }
    const results = [];
    if (mode === 'w') {
      results.push({ label: '所需走线宽度 w', value: `${fmt(widthResult, 4)} mm`, primary: true, hint: `按目标 ${coupled ? '差分阻抗 Zd' : '特性阻抗 Z0'} = ${fmt(ro, 4)} Ω 反算` });
      results.push({ label: '实际特性阻抗 Z0', value: engineer(z0, OHM_UNITS) });
      if (coupled) results.push({ label: '实际差分阻抗 Zd', value: engineer(zd, OHM_UNITS) });
    } else {
      results.push({ label: '特性阻抗 Z0', value: engineer(z0, OHM_UNITS), primary: true });
      if (coupled) results.push({ label: '差分阻抗 Zd', value: engineer(zd, OHM_UNITS) });
      results.push({ label: 'w / h', value: fmt(g.w / g.h, 4) });
    }
    results.push({ label: '结构', value: structureLabel(type) });
    return { results, message: warns.join(' ') };
  },
  notes: `
    <p>本工具采用 IPC-2141 的经验公式估算传输线特性阻抗。最常用的两个式子为：</p>
    <div class="formula">微带线：Z<sub>0</sub> = 87/√(ε<sub>r</sub>+1.41) · ln(5.98h / (0.8w + t))</div>
    <div class="formula">带状线：Z<sub>0</sub> = 60/√ε<sub>r</sub> · ln(1.9(2h + t) / (0.8w + t))</div>
    <p>边缘耦合结构还会给出差分阻抗 Zd，它由单端阻抗与线间距 s 决定。嵌入式、非对称、宽边耦合等变体按 IPC-2141 的修正公式计算。</p>
    <p class="note-muted">以上是经验估算，未包含阻焊层、铜箔粗糙度、色散与过孔等因素。关键设计请使用场求解器或板厂提供的阻抗模型复核。</p>
  `,
};

function requiredPositive(type, g) {
  const keys = {
    microstrip: ['t', 'h', 'w'], 'embedded-microstrip': ['t', 'h', 'hp', 'w'],
    'edge-microstrip': ['t', 'h', 'w', 's'], stripline: ['t', 'h', 'w'],
    'asym-stripline': ['t', 'ha', 'hb', 'w'], 'broadside-stripline': ['t', 'hp', 'ht', 'w'],
    'edge-stripline': ['t', 'h', 'w', 's'],
  };
  return keys[type] || [];
}

function structureLabel(type) {
  return {
    microstrip: '微带线（Microstrip）', 'embedded-microstrip': '嵌入式微带线（Embedded microstrip）',
    'edge-microstrip': '边缘耦合微带线（Edge-coupled microstrip）', stripline: '带状线（Stripline）',
    'asym-stripline': '非对称带状线（Asymmetric stripline）', 'broadside-stripline': '宽边耦合带状线（Broadside-coupled stripline）',
    'edge-stripline': '边缘耦合带状线（Edge-coupled stripline）',
  }[type] || type;
}

export const circuitPowerTools = [
  capacitorDischarge, currentDivider, pcbTraceWidth, reactanceTool, capacitorNetwork,
  threePhase, timeConstant, traceImpedance,
];
