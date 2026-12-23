import { convertTools } from './tools/convert.js';
import { circuitBasicTools } from './tools/circuit-basic.js';
import { circuitPowerTools } from './tools/circuit-power.js';
import { identifyTools } from './tools/identify.js';
import { miscTools } from './tools/misc.js';

/** Categories shown as filter chips on the home page. */
export const CATEGORIES = [
  { id: 'calculator', label: '电路计算', short: '计算', description: '常用电路参数与器件参数计算' },
  { id: 'conversion', label: '单位换算', short: '换算', description: '电学与物理量单位互换' },
  { id: 'identification', label: '器件识别', short: '识别', description: '色环与丝印代码解码' },
];

/** Curated display order (popular tools first, then grouped by topic). */
const ORDER = [
  'ohms-law',
  'voltage-divider',
  'parallel-series-resistor',
  'resistor-color-code',
  'led-series-resistor',
  'low-high-pass-filter',
  '555-timer',
  'capacitance',
  'time-constant',
  'pcb-trace-width',
  'pcb-trace-impedance',
  'series-parallel-capacitor',
  'smd-resistor-code',
  'smd-capacitor-code',
  'battery-life',
  'capacitor-safety-discharge',
  'current-divider',
  'three-phase',
  'reactance',
  'attenuator',
  'inductance',
  'frequency-wavelength',
  'dbm-watts',
  'number-conversion',
  'wire-size',
  'temperature',
  'length',
  'weight',
  'volume',
  'pressure',
  'energy',
  'force',
  'fractions',
];

const FEATURED = new Set([
  'ohms-law',
  'voltage-divider',
  'parallel-series-resistor',
  'resistor-color-code',
  'capacitance',
  'led-series-resistor',
  'time-constant',
  'pcb-trace-width',
]);

/** Short labels, compact formula hints and search aliases used by the catalogue. */
const DISPLAY_META = {
  'ohms-law': { shortTitle: '欧姆定律', formula: 'V = I · R', aliases: ['欧姆', '欧姆公式', 'VIR'], icon: 'ohm' },
  'voltage-divider': { shortTitle: '分压', formula: 'Vout = Vin·R₂/(R₁+R₂)', aliases: ['分压器', '电阻分压'], icon: 'divider' },
  'parallel-series-resistor': { shortTitle: '电阻串并联', formula: 'R∥ / R串', aliases: ['电阻并联', '电阻串联', '串并联', '等效电阻'], icon: 'resistor-network' },
  'resistor-color-code': { shortTitle: '色环电阻', formula: '4 / 5 / 6 色环', aliases: ['电阻色环', '色码', '色环'], icon: 'color-code' },
  'led-series-resistor': { shortTitle: 'LED 限流电阻', formula: 'R = (Vs − Vf) / If', aliases: ['LED限流', '限流电阻', 'LED串联'], icon: 'led' },
  'low-high-pass-filter': { shortTitle: '低通 / 高通滤波', formula: 'fc = 1 / 2πRC', aliases: ['低通', '高通', '滤波', '截止频率'], icon: 'filter' },
  '555-timer': { shortTitle: '555 定时器', formula: 'f = 1.44 / (R₁+2R₂)C', aliases: ['555', '定时器', '脉宽'], icon: 'timer' },
  capacitance: { shortTitle: '电容换算', formula: 'pF · nF · µF · F', aliases: ['电容代码', '104电容'], icon: 'capacitor' },
  'time-constant': { shortTitle: 'RC 时间常数', formula: 'τ = R · C', aliases: ['时间常数', 'RC时间常数'], icon: 'time' },
  'pcb-trace-width': { shortTitle: 'PCB 线宽', formula: 'IPC-2221 载流', aliases: ['PCB线宽', '印制线宽', '走线宽度'], icon: 'pcb' },
  'pcb-trace-impedance': { shortTitle: 'PCB 阻抗', formula: 'IPC-2141 · Z₀ / Zd', aliases: ['PCB阻抗', '走线阻抗', '特性阻抗'], icon: 'pcb-impedance' },
  'series-parallel-capacitor': { shortTitle: '电容串并联', formula: 'C∥ / C串', aliases: ['电容并联', '电容串联', '等效电容'], icon: 'capacitor-network' },
  'smd-resistor-code': { shortTitle: 'SMD 电阻代码', formula: 'EIA 3/4位 · EIA-96', aliases: ['贴片电阻', 'SMD电阻', '电阻丝印'], icon: 'smd' },
  'smd-capacitor-code': { shortTitle: 'SMD 电容代码', formula: 'EIA · EIA-198', aliases: ['贴片电容', 'SMD电容', '电容丝印'], icon: 'smd-capacitor' },
  'battery-life': { shortTitle: '电池续航', formula: 't = mAh / mA', aliases: ['电池寿命', '续航时间'], icon: 'battery' },
  'capacitor-safety-discharge': { shortTitle: '电容安全放电', formula: 'V(t) = V₀·e⁻ᵗ/ᴿᶜ', aliases: ['电容放电', '安全放电'], icon: 'discharge' },
  'current-divider': { shortTitle: '分流', formula: 'Iᵢ = I总·R总 / Rᵢ', aliases: ['分流器', '电流分配'], icon: 'current' },
  'three-phase': { shortTitle: '三相功率', formula: 'S = √3·V·I · Δ/Y', aliases: ['三相', '三相电'], icon: 'three-phase' },
  reactance: { shortTitle: '电抗', formula: 'XL = 2πfL · Xc = 1/2πfC', aliases: ['感抗', '容抗', '导纳'], icon: 'reactance' },
  attenuator: { shortTitle: '衰减器', formula: 'π / T / 桥接T · dB', aliases: ['衰减', 'π型', 'T型'], icon: 'attenuator' },
  inductance: { shortTitle: '电感换算', formula: 'pH · nH · µH · mH · H', aliases: ['电感单位'], icon: 'inductor' },
  'frequency-wavelength': { shortTitle: '频率 / 波长', formula: 'λ = c / f · ITU', aliases: ['频率波长', '波长'], icon: 'wave' },
  'dbm-watts': { shortTitle: 'dBm ↔ 瓦特', formula: '10·log₁₀(P / 1mW)', aliases: ['dBm', '分贝毫瓦', '功率换算'], icon: 'power' },
  'number-conversion': { shortTitle: '进制转换', formula: 'DEC · HEX · OCT · BIN', aliases: ['二进制', '十六进制', '进制'], icon: 'number' },
  'wire-size': { shortTitle: 'AWG 线径', formula: 'AWG ↔ mm / mm²', aliases: ['线径', 'AWG', '线号'], icon: 'wire' },
  temperature: { shortTitle: '温度换算', formula: '°C · °F · K · °R', aliases: ['摄氏', '华氏'], icon: 'temperature' },
  length: { shortTitle: '长度换算', formula: 'mil · mm · in · m', aliases: ['长度', '毫米', '英寸'], icon: 'length' },
  weight: { shortTitle: '重量换算', formula: 'mg · g · oz · lb · kg', aliases: ['重量', '质量'], icon: 'weight' },
  volume: { shortTitle: '体积换算', formula: 'mL · L · gal · m³', aliases: ['体积', '容量'], icon: 'volume' },
  pressure: { shortTitle: '压力换算', formula: 'Pa · kPa · bar · psi', aliases: ['压力', '帕', 'psi'], icon: 'pressure' },
  energy: { shortTitle: '能量换算', formula: 'J · Wh · kWh · BTU', aliases: ['能量', '焦耳', 'BTU'], icon: 'energy' },
  force: { shortTitle: '力换算', formula: 'N · kgf · lbf · kN', aliases: ['力', '牛顿'], icon: 'force' },
  fractions: { shortTitle: '小数 / 分数', formula: '0.375 ↔ 3/8', aliases: ['分数', '小数'], icon: 'fraction' },
};

const ALL = [
  ...circuitBasicTools,
  ...circuitPowerTools,
  ...identifyTools,
  ...miscTools,
  ...convertTools,
];

const byId = new Map(ALL.map((tool) => [tool.id, tool]));
const missing = ORDER.filter((id) => !byId.has(id));
if (missing.length) throw new Error('Tool ids in ORDER but not implemented: ' + missing.join(', '));
const extra = ALL.filter((tool) => !ORDER.includes(tool.id));

/** Ordered, ready-to-render tool list. */
export const calculators = ORDER.map((id) => {
  const tool = byId.get(id);
  const category = CATEGORIES.find((c) => c.id === tool.category);
  if (!category) throw new Error(`Unknown category "${tool.category}" on tool "${tool.id}"`);
  return {
    ...tool,
    ...(DISPLAY_META[id] || {}),
    featured: FEATURED.has(tool.id),
    categoryLabel: category.label,
    /** Static path relative to the site root. */
    href: `calculators/${tool.id}.html`,
  };
});

/** Tools that exist but are not part of the curated order (kept for safety). */
export const unreferencedTools = extra;

export const getCalculator = (id) => calculators.find((tool) => tool.id === id);

const RELATED = {
  'ohms-law': ['voltage-divider', 'parallel-series-resistor', 'led-series-resistor'],
  'voltage-divider': ['ohms-law', 'parallel-series-resistor', 'led-series-resistor'],
  'parallel-series-resistor': ['ohms-law', 'voltage-divider', 'resistor-color-code'],
  'resistor-color-code': ['smd-resistor-code', 'parallel-series-resistor', 'ohms-law'],
  'smd-resistor-code': ['resistor-color-code', 'smd-capacitor-code', 'parallel-series-resistor'],
  'smd-capacitor-code': ['capacitance', 'smd-resistor-code', 'series-parallel-capacitor'],
  capacitance: ['series-parallel-capacitor', 'time-constant', 'smd-capacitor-code'],
  'series-parallel-capacitor': ['capacitance', 'time-constant', 'smd-capacitor-code'],
  'pcb-trace-width': ['pcb-trace-impedance', 'wire-size', 'led-series-resistor'],
  'pcb-trace-impedance': ['pcb-trace-width', 'wire-size', 'reactance'],
};

export function relatedCalculators(tool, count = 3) {
  const manual = (RELATED[tool.id] || [])
    .map((id) => calculators.find((t) => t.id === id))
    .filter(Boolean);
  const same = calculators.filter((t) => t.id !== tool.id && t.category === tool.category);
  const others = calculators.filter((t) => t.id !== tool.id && t.category !== tool.category && t.featured);
  return [...manual, ...same, ...others]
    .filter((candidate, index, list) => list.indexOf(candidate) === index)
    .slice(0, count);
}

/** Exposed for tests: all ids must be unique. */
export const TOOL_COUNT = calculators.length;

