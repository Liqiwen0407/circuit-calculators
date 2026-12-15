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
    featured: FEATURED.has(tool.id),
    categoryLabel: category.label,
    /** Static path relative to the site root. */
    href: `calculators/${tool.id}.html`,
  };
});

/** Tools that exist but are not part of the curated order (kept for safety). */
export const unreferencedTools = extra;

export const getCalculator = (id) => calculators.find((tool) => tool.id === id);

export function relatedCalculators(tool, count = 3) {
  const same = calculators.filter((t) => t.id !== tool.id && t.category === tool.category);
  const others = calculators.filter((t) => t.id !== tool.id && t.category !== tool.category && t.featured);
  return [...same, ...others].slice(0, count);
}

/** Exposed for tests: all ids must be unique. */
export const TOOL_COUNT = calculators.length;

