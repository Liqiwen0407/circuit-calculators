import {
  engineer, fmt, isNum, OHM_UNITS, FREQ_UNITS, TIME_UNITS,
} from '../lib.js';

const LAMBDA_UNITS = [
  { id: 'm', label: 'm', factor: 1 },
  { id: 'cm', label: 'cm', factor: 0.01 },
  { id: 'mm', label: 'mm', factor: 0.001 },
  { id: 'km', label: 'km', factor: 1000 },
];
const FREQ_F = [
  { id: 'hz', label: 'Hz', factor: 1 },
  { id: 'khz', label: 'kHz', factor: 1e3 },
  { id: 'mhz', label: 'MHz', factor: 1e6 },
  { id: 'ghz', label: 'GHz', factor: 1e9 },
];
const C_LIGHT = 299792458;

const ITU_BANDS = [
  { max: 30, name: 'ELF 极低频', range: '3 Hz – 30 Hz', use: '地下通信、探鱼' },
  { max: 300, name: 'SLF 超低频', range: '30 Hz – 300 Hz', use: '潜艇通信' },
  { max: 3000, name: 'ULF 特低频', range: '300 Hz – 3 kHz', use: '地磁与水声探测' },
  { max: 30000, name: 'VLF 甚低频', range: '3 kHz – 30 kHz', use: '导航、声呐、远洋通信' },
  { max: 300000, name: 'LF 低频', range: '30 kHz – 300 kHz', use: '长波广播、航空导航' },
  { max: 3000000, name: 'MF 中频', range: '300 kHz – 3 MHz', use: 'AM 中波广播' },
  { max: 30000000, name: 'HF 高频', range: '3 MHz – 30 MHz', use: '短波广播、业余无线电' },
  { max: 300000000, name: 'VHF 甚高频', range: '30 MHz – 300 MHz', use: 'FM 广播、电视、航空通信' },
  { max: 3000000000, name: 'UHF 特高频', range: '300 MHz – 3 GHz', use: '移动通信、Wi-Fi、GPS' },
  { max: 30000000000, name: 'SHF 超高频', range: '3 GHz – 30 GHz', use: '卫星通信、雷达、5 GHz Wi-Fi' },
  { max: 300000000000, name: 'EHF 极高频', range: '30 GHz – 300 GHz', use: '毫米波雷达、卫星链路' },
  { max: 3e15, name: 'THF 太赫兹', range: '300 GHz – 3 THz', use: '太赫兹成像与研究' },
];

function bandOf(freq) {
  if (!isNum(freq) || freq <= 0) return { name: '—', range: '' };
  if (freq < 3) return { name: '低于 ELF 频段', range: '< 3 Hz' };
  for (const b of ITU_BANDS) if (freq < b.max) return b;
  return { name: '高于 THF 频段', range: '> 3 THz' };
}

/* ---------------------------------------------------------------- frequency / wavelength */

const wavelengthTool = {
  id: 'frequency-wavelength',
  title: '频率波长换算',
  category: 'conversion',
  hue: 188,
  badge: 'λ',
  summary: '在频率与波长之间换算，并给出对应的 ITU 频段名称。',
  keywords: ['频率', '波长', '射频', 'ITU', '频段', 'frequency', 'wavelength'],
  kind: 'calc',
  fields: [
    { key: 'f', label: '频率 f', type: 'unitNumber', units: FREQ_F, default: 100, defaultUnit: 'mhz', placeholder: '输入频率…', clears: ['lambda'] },
    { key: 'lambda', label: '波长 λ', type: 'unitNumber', units: LAMBDA_UNITS, default: '', defaultUnit: 'm', placeholder: '留空则由频率计算', hint: '填写波长可由频率反推（会清空频率框）', clears: ['f'] },
  ],
  compute(v) {
    let f = v.f, lambda = v.lambda;
    if (!isNum(f) && !isNum(lambda)) return { message: '请输入频率或波长（填其中一个即可）。' };
    if ((isNum(f) && f <= 0) || (isNum(lambda) && lambda <= 0)) return { error: '频率和波长必须大于 0。' };
    let message = '';
    let usedKeys;
    let ignoredKeys;
    let primaryLabel = '';
    if (isNum(f)) {
      const lam = C_LIGHT / f;
      if (isNum(lambda) && Math.abs(lambda - lam) / lam > 0.01) {
        message = '输入的频率与波长不一致，已按频率计算。';
        usedKeys = ['f'];
        ignoredKeys = ['lambda'];
      }
      lambda = lam; primaryLabel = 'freq';
    } else {
      f = C_LIGHT / lambda; primaryLabel = 'lambda';
    }
    const band = bandOf(f);
    return {
      results: [
        { label: '波长 λ', value: engineer(lambda, [{ factor: 1e-3, label: 'mm' }, { factor: 1, label: 'm' }, { factor: 1e3, label: 'km' }]), primary: primaryLabel === 'freq' },
        { label: '频率 f', value: engineer(f, FREQ_UNITS), primary: primaryLabel === 'lambda' },
        { label: 'ITU 频段', value: band.name, hint: band.range ? `${band.range}${band.use ? ' · ' + band.use : ''}` : '' },
        { label: '周期 T = 1/f', value: engineer(1 / f, TIME_UNITS) },
      ],
      message,
      ...(usedKeys ? { usedKeys, ignoredKeys } : {}),
    };
  },
  notes: `
    <p>真空中频率与波长的关系为：</p>
    <div class="formula">λ = c / f　　c ≈ 2.9979×10⁸ m/s</div>
    <p>填写频率或波长中的任意一个，另一个会自动计算。频率越高，波长越短。</p>
    <p>本工具按 <strong>ITU 射频频段</strong>给出常用名称（VLF、LF、MF、HF、VHF、UHF、SHF、EHF 等）。ITU 的正式频率划分还随区域（1、2、3 区）与业务类型不同，具体分配请查阅 ITU 频率划分表。</p>
    <div class="formula">λ(m) ≈ 300 / f(MHz)</div>
  `,
};

/* ---------------------------------------------------------------- decimal / fraction */

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { [a, b] = [b, a % b]; }
  return a || 1;
}

function parseFraction(text) {
  let s = String(text).trim().replace(/[，,\s]+/g, ' ').replace(/\s*\/\s*/g, '/');
  if (!s) return null;
  let sign = 1;
  if (s.startsWith('-')) { sign = -1; s = s.slice(1); }
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(s);
  if (mixed) {
    const whole = Number(mixed[1]), num = Number(mixed[2]), den = Number(mixed[3]);
    if (!den) return null;
    return sign * (whole + num / den);
  }
  const frac = /^(\d+)\/(\d+)$/.exec(s);
  if (frac) {
    const num = Number(frac[1]), den = Number(frac[2]);
    if (!den) return null;
    return sign * num / den;
  }
  if (/^\d+(\.\d+)?$/.test(s)) return sign * Number(s);
  return null;
}

function nearestFraction(x, maxDen) {
  const neg = x < 0;
  const ax = Math.abs(x);
  let bestNum = 0, bestDen = 1, bestErr = Infinity;
  for (let den = 1; den <= maxDen; den++) {
    const num = Math.round(ax * den);
    const err = Math.abs(ax - num / den);
    if (err < bestErr - 1e-15) { bestErr = err; bestNum = num; bestDen = den; }
  }
  const g = gcd(bestNum, bestDen);
  bestNum /= g; bestDen /= g;
  return { num: neg ? -bestNum : bestNum, den: bestDen, err: bestErr };
}

function formatMixed(num, den) {
  if (num === 0) return '0';
  const sign = num < 0 ? '-' : '';
  const n = Math.abs(num);
  const whole = Math.floor(n / den);
  const rem = n % den;
  if (rem === 0) return `${sign}${whole}`;
  if (whole === 0) return `${sign}${rem}/${den}`;
  return `${sign}${whole} ${rem}/${den}`;
}

const fractionTool = {
  id: 'fractions',
  title: '小数分数换算',
  category: 'conversion',
  hue: 320,
  badge: '½',
  summary: '把小数转换为指定分母上限内最接近的分数，也可以把分数换算成小数。',
  keywords: ['小数', '分数', '换算', '分母', 'fraction', 'decimal'],
  kind: 'calc',
  fields: [
    { key: 'decimal', label: '小数', type: 'number', default: 0.375, step: 'any', placeholder: '输入小数…', clears: ['fraction'] },
    {
      key: 'maxDen', label: '最大分母', type: 'select', default: '64',
      options: [
        { value: '8', label: '1/8' }, { value: '16', label: '1/16' }, { value: '32', label: '1/32' },
        { value: '64', label: '1/64' }, { value: '128', label: '1/128' }, { value: '256', label: '1/256' },
      ],
    },
    { key: 'fraction', label: '分数（可选）', type: 'text', default: '', placeholder: '如 3/8 或 2 3/8', hint: '填写分数可反算小数', clears: ['decimal'], inputMode: 'decimal' },
  ],
  compute(v) {
    const maxDen = Number(v.maxDen) || 64;
    const fracText = String(v.fraction ?? '').trim();
    if (fracText) {
      const x = parseFraction(fracText);
      if (x === null) return { error: '分数格式不正确，请输入如 3/8 或 2 3/8。' };
      const { num, den, err } = nearestFraction(x, maxDen);
      return {
        results: [
          { label: '小数', value: fmt(x, 8), primary: true },
          { label: `最接近的分数（分母 ≤ ${maxDen}）`, value: formatMixed(num, den) },
          { label: '误差', value: fmt(Math.abs(x - num / den), 3) },
        ],
      };
    }
    if (!isNum(v.decimal)) return { message: '请输入小数或分数。' };
    const x = v.decimal;
    const { num, den, err } = nearestFraction(x, maxDen);
    return {
      results: [
        { label: `最接近的分数（分母 ≤ ${maxDen}）`, value: formatMixed(num, den), primary: true },
        { label: '小数', value: fmt(x, 8) },
        { label: '假分数', value: `${num}/${den}` },
        { label: '误差', value: fmt(err, 3) },
      ],
    };
  },
  notes: `
    <p>输入小数，工具会在分母不超过所选上限的分数中找出最接近的一个，并显示为带分数。</p>
    <div class="formula">例如 0.375 → 3/8，1.6（上限 32）→ 1 3/5，2.333…（上限 64）→ 7/3 或 2 1/3 的近似</div>
    <p>反过来输入分数（如 <code>3/8</code> 或 <code>2 3/8</code>）则换算为小数。最大分母越大，结果越精确。</p>
  `,
};

/* ---------------------------------------------------------------- number base conversion */

const groupBits = (bin) => bin.replace(/\B(?=(\d{4})+(?!\d))/g, ' ');

function parseBigIntBase(raw, base) {
  let s = String(raw).trim().replace(/[\s_]/g, '');
  if (!s) return null;
  if (base === 16) s = s.replace(/^0x/i, '');
  if (base === 8) s = s.replace(/^0o/i, '');
  if (base === 2) s = s.replace(/^0b/i, '');
  if (s.startsWith('+')) s = s.slice(1);
  if (s.startsWith('-')) return null; // 仅支持非负整数
  const patterns = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-fA-F]+$/ };
  if (!patterns[base].test(s)) return undefined;
  return parseIntSafe(s, base);
}

function parseIntSafe(s, base) {
  if (base === 10) return BigInt(s);
  const digits = '0123456789abcdef';
  let v = 0n;
  const B = BigInt(base);
  for (const ch of s.toLowerCase()) {
    const d = digits.indexOf(ch);
    if (d < 0) return undefined;
    v = v * B + BigInt(d);
  }
  return v;
}

const numberTool = {
  id: 'number-conversion',
  title: '数字转换',
  category: 'conversion',
  hue: 276,
  badge: '0x',
  summary: '在十进制、十六进制、八进制、二进制之间转换，并进行二进制左移/右移。',
  keywords: ['进制', '转换', '二进制', '十六进制', '八进制', '十进制', '位移', 'bit shift', 'number conversion'],
  kind: 'calc',
  fields: [
    { key: 'dec', label: '十进制', type: 'text', default: '255', placeholder: '如 255', clears: ['hex', 'oct', 'bin'], inputMode: 'numeric' },
    { key: 'hex', label: '十六进制', type: 'text', default: '', placeholder: '如 FF', clears: ['dec', 'oct', 'bin'] },
    { key: 'oct', label: '八进制', type: 'text', default: '', placeholder: '如 377', clears: ['dec', 'hex', 'bin'] },
    { key: 'bin', label: '二进制', type: 'text', default: '', placeholder: '如 1111 1111', clears: ['dec', 'hex', 'oct'] },
    { key: 'shift', label: '位移位数', type: 'number', unit: '位', default: 0, min: 0, step: 1, hint: '填 0 表示不做位移' },
    {
      key: 'direction', label: '位移方向', type: 'segmented', default: 'left',
      options: [{ value: 'left', label: '左移' }, { value: 'right', label: '右移' }],
    },
  ],
  compute(v) {
    const sources = [
      ['dec', 10, v.dec], ['hex', 16, v.hex], ['oct', 8, v.oct], ['bin', 2, v.bin],
    ];
    const active = sources.find(([, , val]) => String(val ?? '').trim() !== '');
    if (!active) return { message: '请在任意一种进制中输入一个数。' };
    const [name, base, raw] = active;
    const parsed = parseBigIntBase(raw, base);
    if (parsed === undefined) return { error: '输入包含该进制不允许的字符，或格式不正确。' };
    if (parsed === null) return { error: '请输入非负整数。' };
    const labels = { dec: '十进制', hex: '十六进制', oct: '八进制', bin: '二进制' };
    const toValues = (val) => ({
      dec: val.toString(10),
      hex: val.toString(16).toUpperCase(),
      oct: val.toString(8),
      bin: groupBits(val.toString(2)),
    });
    const values = toValues(parsed);
    const shift = Number.isFinite(Number(v.shift)) ? Math.max(0, Math.floor(Number(v.shift))) : 0;
    const primaryName = name === 'dec' ? 'bin' : 'dec';
    const results = sources.map(([key]) => ({
      label: `${labels[key]}${key === name ? '（输入）' : ''}`,
      value: key === 'hex' ? `0x${values.hex}` : key === 'oct' ? `0o${values.oct}` : values[key],
      primary: key === primaryName,
    }));
    if (shift > 0) {
      const shifted = v.direction === 'right' ? parsed >> BigInt(shift) : parsed << BigInt(shift);
      const sv = toValues(shifted);
      results.push({ label: `${v.direction === 'right' ? '右移' : '左移'} ${shift} 位后的十进制`, value: sv.dec, hint: '按无符号整数处理不够位时视为 0' });
      results.push({ label: '移位后的十六进制', value: `0x${sv.hex}` });
      results.push({ label: '移位后的二进制', value: sv.bin });
    }
    return { results };
  },
  notes: `
    <p>在任意一个输入框中输入数值，其余进制会自动换算（输入框留空即可）。十六进制使用 0–9 与 A–F，八进制使用 0–7，二进制使用 0–1。</p>
    <div class="formula">左移 n 位 = 乘以 2ⁿ　　右移 n 位 = 除以 2ⁿ（向下取整）</div>
    <p>位移位数与方向用于模拟二进制位操作。例如 255 左移 4 位得到 4080；右移 4 位得到 15。</p>
    <p class="note-muted">本工具仅处理非负整数，使用 JavaScript BigInt 计算，因此可以超出 32 位范围。二进制结果按每 4 位分组便于阅读。</p>
  `,
};

/* ---------------------------------------------------------------- AWG wire size */

const awgDiameterInches = (awg) => 0.005 * Math.pow(92, (36 - awg) / 39);
const awgFromDiameterInches = (dIn) => 36 - 39 * Math.log(dIn / 0.005) / Math.log(92);
const awgLabel = (n) => (n < 0 ? `${-n}/0` : `${n}`);

const wireSizeTool = {
  id: 'wire-size',
  title: '线径换算器',
  category: 'conversion',
  hue: 48,
  badge: 'AWG',
  summary: '在 AWG 线规号数、直径与截面积（mm²、CMA、in²）之间互相换算。',
  keywords: ['AWG', '线径', '线规', '导线', '直径', '截面积', 'CMA', 'wire size', 'gauge'],
  kind: 'calc',
  fields: [
    {
      key: 'mode', label: '输入方式', type: 'segmented', default: 'awg',
      options: [{ value: 'awg', label: 'AWG 号数' }, { value: 'diameter', label: '直径' }, { value: 'area', label: '截面积' }],
    },
    { key: 'awg', label: 'AWG 号数', type: 'number', default: 24, unit: 'AWG', step: 'any', hint: '范围 −3 到 40；4/0 = −3，3/0 = −2，2/0 = −1，1/0 = 0', visible: (v) => v.mode === 'awg' },
    { key: 'diameter', label: '导线直径', type: 'unitNumber', units: [{ id: 'mm', label: 'mm', factor: 1 }, { id: 'in', label: 'in', factor: 25.4 }], default: 0.5, defaultUnit: 'mm', visible: (v) => v.mode === 'diameter' },
    { key: 'area', label: '导线截面积', type: 'unitNumber', units: [{ id: 'mm2', label: 'mm²', factor: 1 }, { id: 'cma', label: 'CMA（圆密耳）', factor: 0.0005067074791 }, { id: 'in2', label: 'in²', factor: 645.16 }], default: 0.2, defaultUnit: 'mm2', visible: (v) => v.mode === 'area' },
  ],
  compute(v) {
    let dIn = null;
    let exactAwg = null;
    if (v.mode === 'awg') {
      const n = v.awg;
      if (!isNum(n)) return { message: '请输入 AWG 号数。' };
      if (n < -3 || n > 40) return { error: 'AWG 号数超出 4/0 到 40 的范围。' };
      dIn = awgDiameterInches(n);
      exactAwg = n;
    } else if (v.mode === 'diameter') {
      if (!isNum(v.diameter)) return { message: '请输入导线直径。' };
      if (v.diameter <= 0) return { error: '直径必须大于 0。' };
      dIn = v.diameter / 25.4;
    } else {
      if (!isNum(v.area)) return { message: '请输入导线截面积。' };
      if (v.area <= 0) return { error: '截面积必须大于 0。' };
      const mm2 = v.area;
      const dMm = Math.sqrt((4 * mm2) / Math.PI);
      dIn = dMm / 25.4;
    }
    if (exactAwg === null) {
      exactAwg = awgFromDiameterInches(dIn);
      if (exactAwg < -3.49 || exactAwg > 40.49) return { error: '换算结果超出 4/0 到 40 的 AWG 范围。' };
    }
    const dMm = dIn * 25.4;
    const areaMm2 = Math.PI / 4 * dMm * dMm;
    const cma = Math.pow(dIn * 1000, 2);
    const areaIn2 = Math.PI / 4 * dIn * dIn;
    const nearest = Math.max(-3, Math.min(40, Math.round(exactAwg)));
    const results = [];
    if (v.mode === 'awg') {
      results.push({ label: '直径', value: `${fmt(dMm, 4)} mm`, primary: true, hint: '实心裸铜线标称直径' });
      results.push({ label: 'AWG 号数', value: awgLabel(nearest), hint: '4/0 到 40' });
    } else {
      results.push({ label: 'AWG（取整）', value: awgLabel(nearest), primary: true, hint: `计算值 ${fmt(exactAwg, 4)}` });
      results.push({ label: 'AWG 计算值', value: fmt(exactAwg, 4) });
    }
    results.push(
      { label: '直径（英寸）', value: `${fmt(dIn, 5)} in` },
      { label: '截面积', value: `${fmt(areaMm2, 5)} mm²` },
      { label: '圆密耳面积', value: `${fmt(cma, 1)} CMA` },
      { label: '截面积（平方英寸）', value: `${fmt(areaIn2, 5)} in²` },
    );
    return { results };
  },
  notes: `
    <p>美国线规（AWG）的号数越大，导线越细。标准导线的直径按对数规律变化：</p>
    <div class="formula">d<sub>in</sub> = 0.005 × 92<sup>(36 − n)/39</sup></div>
    <p>圆密耳面积（CMA）是按 mil 为单位的直径平方；平方毫米面积与直径的关系为 <code>A = πd²/4</code>。</p>
    <div class="formula">1 in = 25.4 mm　　1 CMA = 0.0005067 mm²</div>
    <p class="note-muted">表中的 AWG 为实心裸铜线的标称值；绞线、绝缘厚度和镀层会影响实际外径与载流能力。</p>
  `,
};

export const miscTools = [wavelengthTool, fractionTool, numberTool, wireSizeTool];
