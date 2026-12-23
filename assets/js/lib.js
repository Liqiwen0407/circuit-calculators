/**
 * Shared numeric helpers.
 * Runs unchanged in the browser, in the Node build script and in tests.
 */

const PREFIXES = {
  p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6,
  m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12,
};

/** Parse a user-typed number. Accepts thousands separators and one SI prefix ("4k7" is not supported, "4.7k" is). */
export function parseNumber(input) {
  if (typeof input === 'number') return input;
  if (input === null || input === undefined) return NaN;
  let s = String(input).trim().replace(/[,\u3000\s_]/g, '');
  if (!s) return NaN;
  const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)([a-zA-Zµμ]*)$/.exec(s);
  if (!m) return NaN;
  let n = Number(m[1]);
  const suffix = m[2];
  if (suffix) {
    if (suffix.length === 1 && PREFIXES[suffix] !== undefined) n *= PREFIXES[suffix];
    else return NaN;
  }
  return n;
}

/** True when the value is a usable finite number. */
export const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

const SUPERSCRIPT = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

function toSuperscript(n) {
  return String(n).split('').map((c) => SUPERSCRIPT[c] ?? c).join('');
}

function groupThousands(s) {
  let neg = false;
  if (s.startsWith('-')) { neg = true; s = s.slice(1); }
  const [intPart, fracPart] = s.split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (neg ? '-' : '') + grouped + (fracPart ? '.' + fracPart : '');
}

/** Format a number for display with significant digits, grouping and ×10ⁿ for extremes. */
export function fmt(value, digits = 6) {
  if (typeof value === 'string') return value;
  if (value === null || value === undefined || typeof value !== 'number') return '—';
  if (Number.isNaN(value)) return '—';
  if (!Number.isFinite(value)) return value > 0 ? '∞' : '—';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs >= 1e9 || abs < 1e-6) {
    const exp = Math.floor(Math.log10(abs));
    const mantissa = Number((value / 10 ** exp).toPrecision(digits));
    return `${mantissa}×10${toSuperscript(exp)}`;
  }
  const s = Number(value.toPrecision(digits)).toString();
  return groupThousands(s);
}

/**
 * Format using the most suitable prefix of an ordered unit table, e.g. engineer(1500, OHM_UNITS) -> "1.5 kΩ".
 * Units marked `auto: false` are shown in selectors but never chosen automatically,
 * so extending a selector never changes an existing automatic result format.
 */
export function engineer(value, units, digits = 6) {
  if (!isNum(value)) return '—';
  const autoUnits = units.filter((u) => u.auto !== false);
  const table = autoUnits.length ? autoUnits : units;
  if (value === 0) return `0 ${table[0].label}`;
  const abs = Math.abs(value);
  let chosen = table[0];
  for (const u of table) if (abs >= u.factor * (1 - 1e-12)) chosen = u;
  return `${fmt(value / chosen.factor, digits)} ${chosen.label}`;
}

export const OHM_UNITS = [
  { factor: 1e-6, label: 'µΩ', auto: false },
  { factor: 1e-3, label: 'mΩ', auto: false },
  { factor: 1, label: 'Ω' },
  { factor: 1e3, label: 'kΩ' },
  { factor: 1e6, label: 'MΩ' },
  { factor: 1e9, label: 'GΩ' },
];

export const CAP_UNITS = [
  { factor: 1e-15, label: 'fF' },
  { factor: 1e-12, label: 'pF' },
  { factor: 1e-9, label: 'nF' },
  { factor: 1e-6, label: 'µF' },
  { factor: 1e-3, label: 'mF' },
  { factor: 1, label: 'F' },
];

export const IND_UNITS = [
  { factor: 1e-12, label: 'pH' },
  { factor: 1e-9, label: 'nH' },
  { factor: 1e-6, label: 'µH' },
  { factor: 1e-3, label: 'mH' },
  { factor: 1, label: 'H' },
];

export const FREQ_UNITS = [
  { factor: 1, label: 'Hz' },
  { factor: 1e3, label: 'kHz' },
  { factor: 1e6, label: 'MHz' },
  { factor: 1e9, label: 'GHz' },
  { factor: 1e12, label: 'THz' },
];

export const TIME_UNITS = [
  { factor: 1e-12, label: 'ps', auto: false },
  { factor: 1e-9, label: 'ns' },
  { factor: 1e-6, label: 'µs' },
  { factor: 1e-3, label: 'ms' },
  { factor: 1, label: 's' },
  { factor: 60, label: 'min' },
  { factor: 3600, label: 'h' },
];

export const POWER_UNITS = [
  { factor: 1e-6, label: 'µW', auto: false },
  { factor: 1e-3, label: 'mW' },
  { factor: 1, label: 'W' },
  { factor: 1e3, label: 'kW' },
];

export const VOLT_UNITS = [
  { factor: 1e-6, label: 'µV', auto: false },
  { factor: 1e-3, label: 'mV' },
  { factor: 1, label: 'V' },
  { factor: 1e3, label: 'kV' },
];

export const AMP_UNITS = [
  { factor: 1e-9, label: 'nA', auto: false },
  { factor: 1e-6, label: 'µA' },
  { factor: 1e-3, label: 'mA' },
  { factor: 1, label: 'A' },
  { factor: 1e3, label: 'kA' },
];

/** E24 resistor series (used to suggest a real-world value). */
const E24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];

/** Smallest E24 value that is >= value. */
export function nextE24(value) {
  if (!(value > 0) || !Number.isFinite(value)) return NaN;
  const exp = Math.floor(Math.log10(value));
  const base = 10 ** exp;
  const mantissa = value / base;
  for (const s of E24) if (mantissa <= s + 1e-9) return Number((s * base).toPrecision(12));
  return 10 * base;
}

/** Clamp helper. */
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** Escape text for safe HTML interpolation. */
export function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
