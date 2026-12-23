import {
  fmt, engineer, isNum, clamp,
  OHM_UNITS, CAP_UNITS, IND_UNITS, FREQ_UNITS, TIME_UNITS,
  POWER_UNITS, VOLT_UNITS, AMP_UNITS,
} from './lib.js';
import { COLOR_BANDS } from './tools/identify.js';

/** Metadata for the visual panel header on every tool page (33 tools). */
export const VISUAL_META = {
  'ohms-law': { title: '直流电路与功率示意', badge: 'CIRCUIT' },
  'voltage-divider': { title: '分压拓扑与电平占比', badge: 'SCHEMATIC' },
  'parallel-series-resistor': { title: '电阻串并联网络', badge: 'TOPOLOGY' },
  'resistor-color-code': { title: '色环电阻实物预览', badge: 'COMPONENT' },
  'led-series-resistor': { title: 'LED 限流回路与功耗状态', badge: 'CIRCUIT' },
  'low-high-pass-filter': { title: '拓扑结构与幅频波特图', badge: 'BODE PLOT' },
  '555-timer': { title: '示波器输出波形', badge: 'WAVEFORM' },
  capacitance: { title: '电容数量级对数标尺', badge: 'SCALE' },
  'time-constant': { title: 'RC 充电指数曲线', badge: 'CURVE' },
  'pcb-trace-width': { title: 'PCB 走线横截面与载流', badge: 'PCB' },
  'pcb-trace-impedance': { title: '传输线叠层剖面图', badge: 'STACKUP' },
  'series-parallel-capacitor': { title: '电容串并联网络', badge: 'TOPOLOGY' },
  'smd-resistor-code': { title: '贴片电阻丝印实物预览', badge: 'SMD' },
  'smd-capacitor-code': { title: '贴片电容丝印实物预览', badge: 'MLCC' },
  'battery-life': { title: '电池电量与续航标尺', badge: 'BATTERY' },
  'capacitor-safety-discharge': { title: '放电回路与衰减曲线', badge: 'CURVE' },
  'current-divider': { title: '并联分流与支路占比', badge: 'SCHEMATIC' },
  'three-phase': { title: '三相接线与功率三角形', badge: 'PHASOR' },
  reactance: { title: '电抗频率特性与相位', badge: 'CURVE' },
  attenuator: { title: '衰减器拓扑与幅度对比', badge: 'RF PAD' },
  inductance: { title: '电感数量级对数标尺', badge: 'SCALE' },
  'frequency-wavelength': { title: '电磁频谱与波形示意', badge: 'SPECTRUM' },
  'dbm-watts': { title: '射频功率对数标尺', badge: 'RF SCALE' },
  'number-conversion': { title: '二进制位阵列与移位视图', badge: 'BIT MAP' },
  'wire-size': { title: '导线铜芯截面对比', badge: 'AWG' },
  temperature: { title: '双刻度温度计', badge: 'GAUGE' },
  length: { title: '长度量级参考标尺', badge: 'SCALE' },
  weight: { title: '质量量级参考标尺', badge: 'SCALE' },
  volume: { title: '容量量级参考标尺', badge: 'SCALE' },
  pressure: { title: '压力表盘与量级标尺', badge: 'GAUGE' },
  energy: { title: '能量量级参考标尺', badge: 'SCALE' },
  force: { title: '力学矢量与量级标尺', badge: 'VECTOR' },
  fractions: { title: '分数比例尺与逼近视图', badge: 'RATIO' },
};

/* ---------------------------------------------------------------- helpers */

function vEsc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function vMetricsHtml(items) {
  const valid = (items || []).filter((x) => x && x.v !== undefined && x.v !== '');
  if (!valid.length) return '';
  return `<div class="visual-metrics">${valid.map((m) => (
    `<span class="visual-metric${m.accent ? ' is-accent' : ''}">`
    + `<span class="visual-metric-k">${vEsc(m.k)}</span>`
    + `<span class="visual-metric-v">${vEsc(m.v)}</span>`
    + `</span>`
  )).join('')}</div>`;
}

function vMountSvg(root, { title, desc, width, height, body, metrics, minWidth }) {
  if (!root) return;
  const mw = minWidth ? ` style="min-width:${Math.min(minWidth, 880)}px"` : '';
  root.innerHTML = `<div class="visual-frame">
    <div class="schematic-scroll">
      <svg class="schematic" role="img" aria-label="${vEsc(title)}" viewBox="0 0 ${width} ${height}"${mw}>
        <title>${vEsc(title)}</title>
        <desc>${vEsc(desc || title)}</desc>
        ${body}
      </svg>
    </div>
    ${vMetricsHtml(metrics)}
  </div>`;
}

function vMountEmpty(root, text) {
  if (!root) return;
  root.innerHTML = `<div class="visual-frame"><div class="diagram-empty">${vEsc(text)}</div></div>`;
}

function vFindResult(result, prefix) {
  if (!result || !Array.isArray(result.results)) return '';
  const hit = result.results.find((r) => r.label.includes(prefix));
  return hit ? String(hit.value) : '';
}

function vRText(v) {
  return isNum(v) ? engineer(v, OHM_UNITS, 4) : '—';
}

function vCText(v) {
  return isNum(v) ? engineer(v, CAP_UNITS, 4) : '—';
}

function vLText(v) {
  return isNum(v) ? engineer(v, IND_UNITS, 4) : '—';
}

function vResistorH(x, y, w = 60) {
  const s = w / 6;
  return `<path class="schematic-resistor" d="M${x} ${y} l${s * 0.5} -8 ${s} 16 ${s} -16 ${s} 16 ${s} -16 ${s} 16 ${s * 0.5} -8" />`;
}

function vResistorV(x, y, h = 60) {
  const s = h / 6;
  return `<path class="schematic-resistor" d="M${x} ${y} l-8 ${s * 0.5} 16 ${s} -16 ${s} 16 ${s} -16 ${s} 16 ${s} -8 ${s * 0.5}" />`;
}

function vCapacitorH(x, y) {
  return `<line class="schematic-capacitor" x1="${x}" y1="${y - 16}" x2="${x}" y2="${y + 16}" />`
    + `<line class="schematic-capacitor" x1="${x + 12}" y1="${y - 16}" x2="${x + 12}" y2="${y + 16}" />`;
}

function vCapacitorV(x, y) {
  return `<line class="schematic-capacitor" x1="${x - 16}" y1="${y}" x2="${x + 16}" y2="${y}" />`
    + `<line class="schematic-capacitor" x1="${x - 16}" y1="${y + 12}" x2="${x + 16}" y2="${y + 12}" />`;
}

function vInductorH(x, y) {
  return `<path class="schematic-inductor" d="M${x} ${y} c0 -15 15 -15 15 0 c0 -15 15 -15 15 0 c0 -15 15 -15 15 0 c0 -15 15 -15 15 0" />`;
}

function vInductorV(x, y) {
  return `<path class="schematic-inductor" d="M${x} ${y} c14 0 14 14 0 14 c14 0 14 14 0 14 c14 0 14 14 0 14 c14 0 14 14 0 14" />`;
}

function vGround(x, y) {
  return `<path class="schematic-ground" d="M${x} ${y} v10 M${x - 13} ${y + 10} h26 M${x - 8} ${y + 15} h16 M${x - 3.5} ${y + 20} h7" />`;
}

function vPill(x, y, text, accent = false, w = 84) {
  return `<g>
    <rect class="${accent ? 'schematic-pill-accent' : 'schematic-pill-bg'}" x="${x - w / 2}" y="${y - 11}" width="${w}" height="22" rx="6" />
    <text class="${accent ? 'schematic-value-accent' : 'schematic-value'}" x="${x}" y="${y + 4}">${vEsc(text)}</text>
  </g>`;
}

/* ---------------------------------------------------------------- 1. Ohm's Law */

function visOhmsLaw(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '输入任意两个物理量即可生成电路图。');
  const vStr = vFindResult(res, '电压');
  const iStr = vFindResult(res, '电流');
  const rStr = vFindResult(res, '电阻');
  const pStr = vFindResult(res, '功率');

  const body = `
    <!-- Loop wires -->
    <rect class="schematic-wire" x="88" y="44" width="244" height="128" rx="4" />
    <!-- Source on left -->
    <rect x="64" y="82" width="48" height="52" fill="var(--canvas-bg)" />
    <circle class="schematic-source-circle" cx="88" cy="108" r="24" />
    <text class="schematic-label" x="88" y="102">+</text>
    <text class="schematic-label" x="88" y="122">−</text>
    <text class="schematic-label" x="38" y="102">V</text>
    <text class="schematic-value-accent" x="38" y="120">${vEsc(vStr)}</text>
    <!-- Current arrow on top wire -->
    <line class="schematic-wire" x1="168" y1="44" x2="246" y2="44" style="stroke:var(--accent);stroke-width:2.6" />
    <path d="M236 37 L248 44 L236 51" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    ${vPill(208, 22, `I = ${iStr}`, true, 122)}
    <!-- Load resistor on right -->
    <rect x="316" y="74" width="32" height="68" fill="var(--canvas-bg)" />
    ${vResistorV(332, 78, 60)}
    <text class="schematic-label" x="386" y="102">R</text>
    <text class="schematic-value" x="386" y="119">${vEsc(rStr)}</text>
    <!-- Power badge in center -->
    <g transform="translate(210,108)">
      <rect class="schematic-pill-bg" x="-64" y="-22" width="128" height="44" rx="10" />
      <text class="chart-tick" x="0" y="-5" text-anchor="middle">耗散功率 P = V · I</text>
      <text class="schematic-value-accent" x="0" y="13" style="font-size:13px">${vEsc(pStr)}</text>
    </g>
    <!-- Reference ground -->
    ${vGround(210, 172)}
    <!-- Right side Ohm triangle summary -->
    <g transform="translate(470, 32)">
      <rect class="schematic-pill-bg" x="0" y="0" width="142" height="148" rx="12" />
      <text class="chart-title" x="71" y="24" text-anchor="middle">欧姆关系</text>
      <polygon points="71,38 22,124 120,124" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.6" stroke-linejoin="round" />
      <line x1="46" y1="82" x2="96" y2="82" stroke="var(--accent)" stroke-width="1.4" />
      <line x1="71" y1="82" x2="71" y2="124" stroke="var(--accent)" stroke-width="1.4" />
      <text class="schematic-label" x="71" y="72">V</text>
      <text class="schematic-label" x="52" y="112">I</text>
      <text class="schematic-label" x="90" y="112">R</text>
      <text class="chart-tick" x="71" y="140" text-anchor="middle">P = V·I = V²/R</text>
    </g>
  `;
  vMountSvg(root, {
    title: '欧姆定律直流回路图',
    width: 636,
    height: 210,
    body,
    metrics: [
      { k: 'V', v: vStr },
      { k: 'I', v: iStr, accent: true },
      { k: 'R', v: rStr },
      { k: 'P', v: pStr },
    ],
  });
}

/* ---------------------------------------------------------------- 2. Voltage Divider */

function visVoltageDivider(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入分压器参数。');
  const loaded = isNum(v.r3) && v.r3 > 0;
  const r2eq = loaded ? (v.r2 * v.r3) / (v.r2 + v.r3) : v.r2;
  const ratio = clamp(r2eq / (v.r1 + r2eq), 0, 1);
  const voutStr = vFindResult(res, '输出电压');
  const iStr = vFindResult(res, '总电流');
  const vinStr = isNum(v.v1) ? engineer(v.v1, VOLT_UNITS, 4) : 'Vin';
  const barW = 160;
  const fillW = Math.max(4, barW * ratio);

  const loadMarkup = loaded
    ? `<line class="schematic-wire" x1="306" y1="112" x2="306" y2="124" />
       ${vResistorV(306, 124, 54)}
       <line class="schematic-wire" x1="306" y1="178" x2="306" y2="192" />
       <circle class="schematic-node" cx="306" cy="112" r="3.8" />
       <circle class="schematic-node" cx="306" cy="192" r="3.8" />
       <text class="schematic-label" x="342" y="148">R3</text>
       <text class="schematic-value" x="342" y="164">${vEsc(vRText(v.r3))}</text>`
    : `<line class="chart-guide-muted" x1="306" y1="112" x2="306" y2="192" />
       <text class="schematic-optional" x="336" y="156">空载</text>`;

  const body = `
    <line class="schematic-wire" x1="68" y1="36" x2="210" y2="36" />
    <line class="schematic-wire" x1="68" y1="36" x2="68" y2="86" />
    <line class="schematic-wire" x1="68" y1="142" x2="68" y2="192" />
    <line class="schematic-wire schematic-rail" x1="68" y1="192" x2="378" y2="192" />
    <circle class="schematic-source-circle" cx="68" cy="114" r="24" />
    <text class="schematic-label" x="68" y="109">+</text>
    <text class="schematic-label" x="68" y="128">−</text>
    <text class="schematic-label" x="28" y="110">Vin</text>
    <text class="schematic-value" x="28" y="126">${vEsc(vinStr)}</text>

    <!-- R1 -->
    <line class="schematic-wire" x1="210" y1="36" x2="210" y2="48" />
    ${vResistorV(210, 48, 52)}
    <line class="schematic-wire" x1="210" y1="100" x2="210" y2="112" />
    <text class="schematic-label" x="172" y="72">R1</text>
    <text class="schematic-value" x="172" y="88">${vEsc(vRText(v.r1))}</text>

    <!-- R2 -->
    <line class="schematic-wire" x1="210" y1="112" x2="210" y2="124" />
    ${vResistorV(210, 124, 54)}
    <line class="schematic-wire" x1="210" y1="178" x2="210" y2="192" />
    <text class="schematic-label" x="172" y="148">R2</text>
    <text class="schematic-value" x="172" y="164">${vEsc(vRText(v.r2))}</text>

    <!-- Vout node -->
    <line class="schematic-wire" x1="210" y1="112" x2="378" y2="112" style="stroke:var(--accent);stroke-width:2.2" />
    <circle class="schematic-node" cx="210" cy="112" r="4.5" />
    <circle class="schematic-terminal" cx="378" cy="112" r="5" />
    ${loadMarkup}
    ${vGround(210, 192)}

    <!-- Vout readout & ratio gauge -->
    <g transform="translate(420, 34)">
      <rect class="schematic-pill-bg" x="0" y="0" width="194" height="158" rx="12" />
      <text class="chart-tick" x="16" y="26">输出电平 Vout</text>
      <text class="schematic-value-accent" x="16" y="54" style="text-anchor:start;font-size:20px">${vEsc(voutStr)}</text>
      <text class="chart-tick" x="16" y="82">分压比 Vout / Vin</text>
      <text class="schematic-value" x="178" y="82" style="text-anchor:end">${vEsc(fmt(ratio * 100, 3))}%</text>
      <rect x="16" y="92" width="${barW}" height="12" rx="6" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="16" y="92" width="${fillW}" height="12" rx="6" fill="var(--accent)" />
      <text class="chart-tick" x="16" y="128">主路电流</text>
      <text class="schematic-value" x="178" y="128" style="text-anchor:end">${vEsc(iStr)}</text>
      <text class="chart-tick" x="16" y="146">状态</text>
      <text class="schematic-value" x="178" y="146" style="text-anchor:end">${loaded ? '带载 R3' : '空载输出'}</text>
    </g>
  `;
  vMountSvg(root, {
    title: '分压器实时电路图',
    width: 636,
    height: 222,
    body,
    metrics: [
      { k: 'Vout', v: voutStr, accent: true },
      { k: '分压比', v: `${fmt(ratio * 100, 3)}%` },
      { k: '总电流', v: iStr },
    ],
  });
}

/* ---------------------------------------------------------------- 3. Resistor Network */

function visResistorNetwork(root, v, res) {
  const list = Array.isArray(v.values) ? v.values : [];
  if (!list.length) return vMountEmpty(root, '添加电阻后显示电路图。');
  const isParallel = v.mode !== 'series';
  const count = list.length;
  const totalStr = res?.results?.[0]?.value || '—';

  if (isParallel) {
    const width = Math.max(460, 140 + count * 88);
    const xs = list.map((_, i) => 56 + ((width - 112) / (count + 1)) * (i + 1));
    const branches = list.map((val, i) => {
      const x = xs[i];
      return `<g>
        <line class="schematic-wire" x1="${x}" y1="48" x2="${x}" y2="68" />
        ${vResistorV(x, 68, 64)}
        <line class="schematic-wire" x1="${x}" y1="132" x2="${x}" y2="176" />
        <circle class="schematic-node" cx="${x}" cy="48" r="3.8" />
        <circle class="schematic-node" cx="${x}" cy="176" r="3.8" />
        <text class="schematic-label" x="${x}" y="32">R${i + 1}</text>
        <text class="schematic-value" x="${x}" y="200">${vEsc(vRText(val))}</text>
      </g>`;
    }).join('');
    const body = `
      <line class="schematic-wire schematic-rail" x1="34" y1="48" x2="${width - 34}" y2="48" />
      <line class="schematic-wire schematic-rail" x1="34" y1="176" x2="${width - 34}" y2="176" />
      <circle class="schematic-terminal" cx="34" cy="48" r="5" />
      <circle class="schematic-terminal" cx="34" cy="176" r="5" />
      <circle class="schematic-terminal" cx="${width - 34}" cy="48" r="5" />
      <circle class="schematic-terminal" cx="${width - 34}" cy="176" r="5" />
      ${branches}
    `;
    vMountSvg(root, {
      title: '并联电阻拓扑图',
      width,
      height: 218,
      minWidth: width,
      body,
      metrics: [
        { k: '连接方式', v: '并联' },
        { k: '等效总电阻', v: totalStr, accent: true },
        { k: '电阻数量', v: `${count} 个` },
      ],
    });
  } else {
    const width = Math.max(460, 96 + count * 108);
    const step = count > 1 ? (width - 112 - 60) / (count - 1) : 0;
    const start = count > 1 ? 56 : (width - 60) / 2;
    const xs = list.map((_, i) => start + step * i);
    const wires = [`<line class="schematic-wire" x1="30" y1="92" x2="${xs[0]}" y2="92" />`];
    for (let i = 0; i < count - 1; i++) {
      wires.push(`<line class="schematic-wire" x1="${xs[i] + 60}" y1="92" x2="${xs[i + 1]}" y2="92" />`);
    }
    wires.push(`<line class="schematic-wire" x1="${xs[count - 1] + 60}" y1="92" x2="${width - 30}" y2="92" />`);
    const parts = list.map((val, i) => (
      `<g>${vResistorH(xs[i], 92, 60)}
        <text class="schematic-label" x="${xs[i] + 30}" y="62">R${i + 1}</text>
        <text class="schematic-value" x="${xs[i] + 30}" y="128">${vEsc(vRText(val))}</text></g>`
    )).join('');
    const body = `${wires.join('')}
      <circle class="schematic-terminal" cx="30" cy="92" r="5" />
      <circle class="schematic-terminal" cx="${width - 30}" cy="92" r="5" />
      ${parts}`;
    vMountSvg(root, {
      title: '串联电阻拓扑图',
      width,
      height: 162,
      minWidth: width,
      body,
      metrics: [
        { k: '连接方式', v: '串联' },
        { k: '等效总电阻', v: totalStr, accent: true },
        { k: '电阻数量', v: `${count} 个` },
      ],
    });
  }
}

/* ---------------------------------------------------------------- 4. Capacitor Network */

function visCapacitorNetwork(root, v, res) {
  const list = Array.isArray(v.values) ? v.values : [];
  if (!list.length) return vMountEmpty(root, '添加电容后显示电路图。');
  const isParallel = v.mode !== 'series';
  const count = list.length;
  const totalStr = res?.results?.[0]?.value || '—';

  if (isParallel) {
    const width = Math.max(460, 140 + count * 88);
    const xs = list.map((_, i) => 56 + ((width - 112) / (count + 1)) * (i + 1));
    const branches = list.map((val, i) => {
      const x = xs[i];
      return `<g>
        <line class="schematic-wire" x1="${x}" y1="48" x2="${x}" y2="104" />
        ${vCapacitorV(x, 104)}
        <line class="schematic-wire" x1="${x}" y1="116" x2="${x}" y2="176" />
        <circle class="schematic-node" cx="${x}" cy="48" r="3.8" />
        <circle class="schematic-node" cx="${x}" cy="176" r="3.8" />
        <text class="schematic-label" x="${x}" y="32">C${i + 1}</text>
        <text class="schematic-value" x="${x}" y="200">${vEsc(vCText(val))}</text>
      </g>`;
    }).join('');
    const body = `
      <line class="schematic-wire schematic-rail" x1="34" y1="48" x2="${width - 34}" y2="48" />
      <line class="schematic-wire schematic-rail" x1="34" y1="176" x2="${width - 34}" y2="176" />
      <circle class="schematic-terminal" cx="34" cy="48" r="5" />
      <circle class="schematic-terminal" cx="34" cy="176" r="5" />
      <circle class="schematic-terminal" cx="${width - 34}" cy="48" r="5" />
      <circle class="schematic-terminal" cx="${width - 34}" cy="176" r="5" />
      ${branches}
    `;
    vMountSvg(root, {
      title: '并联电容拓扑图',
      width,
      height: 218,
      minWidth: width,
      body,
      metrics: [
        { k: '连接方式', v: '并联（容值相加）' },
        { k: '等效总电容', v: totalStr, accent: true },
        { k: '电容数量', v: `${count} 个` },
      ],
    });
  } else {
    const width = Math.max(460, 96 + count * 108);
    const step = count > 1 ? (width - 130) / (count - 1) : 0;
    const start = count > 1 ? 62 : width / 2 - 6;
    const xs = list.map((_, i) => start + step * i);
    const wires = [`<line class="schematic-wire" x1="30" y1="92" x2="${xs[0]}" y2="92" />`];
    for (let i = 0; i < count - 1; i++) {
      wires.push(`<line class="schematic-wire" x1="${xs[i] + 12}" y1="92" x2="${xs[i + 1]}" y2="92" />`);
    }
    wires.push(`<line class="schematic-wire" x1="${xs[count - 1] + 12}" y1="92" x2="${width - 30}" y2="92" />`);
    const parts = list.map((val, i) => (
      `<g>${vCapacitorH(xs[i], 92)}
        <text class="schematic-label" x="${xs[i] + 6}" y="62">C${i + 1}</text>
        <text class="schematic-value" x="${xs[i] + 6}" y="128">${vEsc(vCText(val))}</text></g>`
    )).join('');
    const body = `${wires.join('')}
      <circle class="schematic-terminal" cx="30" cy="92" r="5" />
      <circle class="schematic-terminal" cx="${width - 30}" cy="92" r="5" />
      ${parts}`;
    vMountSvg(root, {
      title: '串联电容拓扑图',
      width,
      height: 162,
      minWidth: width,
      body,
      metrics: [
        { k: '连接方式', v: '串联（倒数相加）' },
        { k: '等效总电容', v: totalStr, accent: true },
        { k: '电容数量', v: `${count} 个` },
      ],
    });
  }
}

/* ---------------------------------------------------------------- 5. Current Divider */

function visCurrentDivider(root, v, res) {
  const list = Array.isArray(v.values) ? v.values.filter((x) => isNum(x) && x > 0) : [];
  if (res?.error || !list.length || !isNum(v.current) || v.current <= 0) {
    return vMountEmpty(root, res?.error || res?.message || '请输入电流源与并联电阻。');
  }
  const gTotal = list.reduce((a, r) => a + 1 / r, 0);
  const vBus = v.current / gTotal;
  const count = list.length;
  const width = Math.max(480, 170 + count * 102);
  const xs = list.map((_, i) => 126 + ((width - 166) / (count + 1)) * (i + 1));

  const branches = list.map((r, i) => {
    const x = xs[i];
    const ir = vBus / r;
    const share = ir / v.current;
    const strokeW = 1.6 + share * 3.2;
    return `<g>
      <line class="schematic-wire" x1="${x}" y1="46" x2="${x}" y2="70" style="stroke:var(--accent);stroke-width:${strokeW.toFixed(1)}" />
      <path d="M${x - 4} 58 L${x} 66 L${x + 4} 58" fill="none" stroke="var(--accent)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
      ${vResistorV(x, 72, 58)}
      <line class="schematic-wire" x1="${x}" y1="130" x2="${x}" y2="170" />
      <circle class="schematic-node" cx="${x}" cy="46" r="3.6" />
      <circle class="schematic-node" cx="${x}" cy="170" r="3.6" />
      <text class="schematic-label" x="${x}" y="22">R${i + 1}</text>
      <text class="schematic-value-accent" x="${x}" y="37">${vEsc(engineer(ir, AMP_UNITS, 3))}</text>
      <text class="schematic-value" x="${x}" y="191">${vEsc(vRText(r))}</text>
      <rect x="${x - 26}" y="200" width="52" height="6" rx="3" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="${x - 26}" y="200" width="${Math.max(3, 52 * share)}" height="6" rx="3" fill="var(--accent)" />
      <text class="chart-tick" x="${x}" y="220" text-anchor="middle">${fmt(share * 100, 3)}%</text>
    </g>`;
  }).join('');

  const body = `
    <line class="schematic-wire schematic-rail" x1="56" y1="46" x2="${width - 28}" y2="46" />
    <line class="schematic-wire schematic-rail" x1="56" y1="170" x2="${width - 28}" y2="170" />
    <line class="schematic-wire" x1="56" y1="46" x2="56" y2="84" />
    <line class="schematic-wire" x1="56" y1="132" x2="56" y2="170" />
    <circle class="schematic-source-circle" cx="56" cy="108" r="24" />
    <path class="schematic-source-arrow" d="M56 121 V95 M49 103 L56 95 L63 103" style="stroke:var(--accent)" />
    <text class="schematic-label" x="56" y="150">I总</text>
    <text class="schematic-value" x="56" y="191">${vEsc(engineer(v.current, AMP_UNITS, 4))}</text>
    ${branches}
  `;
  vMountSvg(root, {
    title: '分流器并联支路电流图',
    width,
    height: 234,
    minWidth: width,
    body,
    metrics: [
      { k: '总电流', v: engineer(v.current, AMP_UNITS, 4) },
      { k: '等效 R总', v: engineer(1 / gTotal, OHM_UNITS, 4), accent: true },
      { k: '端电压', v: engineer(vBus, VOLT_UNITS, 4) },
    ],
  });
}

/* ---------------------------------------------------------------- 6. LED Series Resistor */

function visLedResistor(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入供电电压与 LED 参数。');
  const count = isNum(Number(v.count)) ? clamp(Math.round(Number(v.count)), 1, 6) : 1;
  const totalCount = isNum(Number(v.count)) ? Math.max(1, Math.round(Number(v.count))) : 1;
  const rStr = vFindResult(res, '所需串联电阻');
  const e24Str = vFindResult(res, 'E24');
  const pStr = vFindResult(res, '电阻功耗');
  const drop = v.vs - v.vf * totalCount;
  const pWatt = drop * v.if;
  const pWarn = pWatt > 0.25;
  const width = Math.max(520, 260 + count * 76);

  const leds = Array.from({ length: count }, (_, i) => {
    const x = 130 + i * 76;
    return `<g>
      <circle cx="${x + 14}" cy="96" r="24" fill="var(--warn-soft)" />
      <polygon points="${x},84 ${x},108 ${x + 22},96" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="2.2" stroke-linejoin="round" />
      <line x1="${x + 22}" y1="84" x2="${x + 22}" y2="108" stroke="var(--warn)" stroke-width="2.4" stroke-linecap="round" />
      <path d="M${x + 16} 76 L${x + 25} 67 M${x + 25} 80 L${x + 34} 71" stroke="var(--warn)" stroke-width="1.8" stroke-linecap="round" />
      <line class="schematic-wire" x1="${x + 22}" y1="96" x2="${x + 76}" y2="96" />
      <text class="chart-tick" x="${x + 11}" y="128" text-anchor="middle">LED${i + 1}</text>
    </g>`;
  }).join('');

  const rx = 130 + count * 76;
  const endX = rx + 96;
  const body = `
    <circle class="schematic-source-circle" cx="56" cy="96" r="22" />
    <text class="schematic-label" x="56" y="92">+</text>
    <text class="schematic-label" x="56" y="109">−</text>
    <text class="schematic-value" x="56" y="135">${vEsc(`${fmt(v.vs, 3)} V`)}</text>
    <line class="schematic-wire" x1="56" y1="74" x2="56" y2="54" />
    <line class="schematic-wire" x1="56" y1="54" x2="100" y2="54" />
    <line class="schematic-wire" x1="100" y1="54" x2="100" y2="96" />
    <line class="schematic-wire" x1="100" y1="96" x2="130" y2="96" />
    ${leds}
    ${vResistorH(rx, 96, 62)}
    <text class="schematic-label" x="${rx + 31}" y="64">R 限流</text>
    <text class="schematic-value-accent" x="${rx + 31}" y="128">${vEsc(rStr)}</text>
    <line class="schematic-wire" x1="${rx + 62}" y1="96" x2="${endX}" y2="96" />
    <line class="schematic-wire" x1="${endX}" y1="96" x2="${endX}" y2="156" />
    <line class="schematic-wire" x1="56" y1="118" x2="56" y2="156" />
    <line class="schematic-wire" x1="56" y1="156" x2="${endX}" y2="156" />
    ${vGround(endX, 156)}
    ${totalCount > 6 ? vPill(width / 2, 24, `共 ${totalCount} 颗 LED 串联（示意展示 6 颗）`, false, 210) : vPill(width / 2, 24, `If = ${engineer(v.if, AMP_UNITS, 3)} · 推荐 E24: ${e24Str}`, true, 224)}
  `;
  vMountSvg(root, {
    title: 'LED 串联限流回路图',
    width: Math.max(width, endX + 36),
    height: 192,
    body,
    metrics: [
      { k: '限流电阻', v: rStr, accent: true },
      { k: '推荐 E24', v: e24Str },
      { k: '电阻功耗', v: `${pStr}${pWarn ? ' (建议 ≥ 0.5W)' : ' (1/4W 可满足)'}` },
    ],
  });
}

/* ---------------------------------------------------------------- 7. Low/High Pass Filter (Topology + Bode Plot) */

function visFilter(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入滤波器元件参数。');
  const circuit = v.circuit || 'RC';
  const lowPass = (v.pass || 'low') === 'low';
  const fcStr = vFindResult(res, '截止频率');
  const pair = {
    RC: lowPass ? ['R', 'C'] : ['C', 'R'],
    RL: lowPass ? ['R', 'L'] : ['L', 'R'],
    LC: lowPass ? ['L', 'C'] : ['C', 'L'],
  }[circuit] || ['R', 'C'];

  // Compute fc numerically
  let fc = NaN;
  const R = v.r, C = v.c, L = v.l;
  if (circuit === 'RC') fc = isNum(R) && isNum(C) ? 1 / (2 * Math.PI * R * C) : v.f;
  else if (circuit === 'RL') fc = isNum(R) && isNum(L) ? R / (2 * Math.PI * L) : v.f;
  else fc = isNum(L) && isNum(C) ? 1 / (2 * Math.PI * Math.sqrt(L * C)) : v.f;
  if (!isNum(fc) || fc <= 0) fc = 1000;

  const seriesEl = pair[0] === 'R'
    ? vResistorH(78, 86, 56)
    : pair[0] === 'C'
      ? `<line class="schematic-wire" x1="78" y1="86" x2="100" y2="86" />${vCapacitorH(100, 86)}<line class="schematic-wire" x1="112" y1="86" x2="134" y2="86" />`
      : vInductorH(76, 86);
  const shuntEl = pair[1] === 'R'
    ? `<line class="schematic-wire" x1="158" y1="86" x2="158" y2="104" />${vResistorV(158, 104, 52)}<line class="schematic-wire" x1="158" y1="156" x2="158" y2="168" />`
    : pair[1] === 'C'
      ? `<line class="schematic-wire" x1="158" y1="86" x2="158" y2="122" />${vCapacitorV(158, 122)}<line class="schematic-wire" x1="158" y1="134" x2="158" y2="168" />`
      : `<line class="schematic-wire" x1="158" y1="86" x2="158" y2="104" />${vInductorV(158, 104)}<line class="schematic-wire" x1="158" y1="160" x2="158" y2="168" />`;

  // Bode plot (x: -2..+2 decades around fc, y: 0..-40 dB)
  const gx = 286, gy = 28, gw = 316, gh = 148;
  const order = circuit === 'LC' ? 2 : 1;
  const pts = [];
  const areaPts = [];
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const dec = -2 + (4 * i) / steps;
    const ratio = 10 ** dec;
    let mag;
    if (order === 1) {
      mag = lowPass ? 1 / Math.sqrt(1 + ratio * ratio) : ratio / Math.sqrt(1 + ratio * ratio);
    } else {
      // Critically damped / Butterworth-like 2nd order visual response
      const r2 = ratio * ratio;
      mag = lowPass ? 1 / Math.sqrt((1 - r2) ** 2 + 2 * r2) : r2 / Math.sqrt((1 - r2) ** 2 + 2 * r2);
    }
    const db = clamp(20 * Math.log10(Math.max(mag, 1e-4)), -40, 0);
    const px = gx + ((dec + 2) / 4) * gw;
    const py = gy + (-db / 40) * gh;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    areaPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const fcX = gx + gw / 2;
  const fcY = gy + (3.01 / 40) * gh;
  const gridY = [0, -10, -20, -30, -40].map((db) => {
    const y = gy + (-db / 40) * gh;
    return `<line class="chart-grid" x1="${gx}" y1="${y}" x2="${gx + gw}" y2="${y}" />
      <text class="chart-tick" x="${gx - 6}" y="${y + 3}" text-anchor="end">${db}dB</text>`;
  }).join('');
  const gridX = [-2, -1, 0, 1, 2].map((d) => {
    const x = gx + ((d + 2) / 4) * gw;
    const lbl = d === 0 ? 'fc' : `${d < 0 ? '0.' + '0'.repeat(-d - 1) + '1' : 10 ** d}fc`;
    return `<line class="chart-grid" x1="${x}" y1="${gy}" x2="${x}" y2="${gy + gh}" />
      <text class="chart-tick" x="${x}" y="${gy + gh + 16}" text-anchor="middle">${lbl}</text>`;
  }).join('');

  const body = `
    <!-- Left: Filter topology -->
    <text class="chart-title" x="122" y="24" text-anchor="middle">${lowPass ? '低通' : '高通'} ${circuit} 拓扑</text>
    <line class="schematic-wire" x1="36" y1="86" x2="78" y2="86" />
    <line class="schematic-wire" x1="134" y1="86" x2="210" y2="86" />
    <circle class="schematic-terminal" cx="36" cy="86" r="4.5" />
    <circle class="schematic-terminal" cx="210" cy="86" r="4.5" />
    <circle class="schematic-node" cx="158" cy="86" r="3.8" />
    <text class="schematic-label" x="36" y="68">Vin</text>
    <text class="schematic-label" x="210" y="68">Vout</text>
    ${seriesEl}
    ${shuntEl}
    ${vGround(158, 168)}
    <text class="schematic-label" x="106" y="60">${pair[0]}</text>
    <text class="schematic-label" x="190" y="134">${pair[1]}</text>

    <!-- Right: Bode plot -->
    <text class="chart-title" x="${gx + gw / 2}" y="18" text-anchor="middle">幅频响应（波特图，${order === 2 ? '−40' : '−20'} dB/dec）</text>
    ${gridY}
    ${gridX}
    <polygon class="chart-area" points="${gx},${gy + gh} ${areaPts.join(' ')} ${gx + gw},${gy + gh}" />
    <polyline class="chart-curve" points="${pts.join(' ')}" />
    <line class="chart-guide" x1="${fcX}" y1="${gy}" x2="${fcX}" y2="${gy + gh}" />
    <line class="chart-guide-muted" x1="${gx}" y1="${fcY}" x2="${fcX}" y2="${fcY}" />
    <circle class="chart-point-warn" cx="${fcX}" cy="${fcY}" r="4.5" />
    ${vPill(fcX + (lowPass ? 56 : -56), fcY + 14, `-3dB @ ${fcStr}`, true, 126)}
  `;
  vMountSvg(root, {
    title: `${lowPass ? '低通' : '高通'} ${circuit} 滤波器波特图`,
    width: 636,
    height: 210,
    body,
    metrics: [
      { k: '结构', v: `${circuit} ${lowPass ? '低通' : '高通'}` },
      { k: '截止频率 fc', v: fcStr, accent: true },
      { k: '滚降斜率', v: order === 2 ? '-40 dB/dec' : '-20 dB/dec' },
    ],
  });
}

/* ---------------------------------------------------------------- 8. 555 Timer (Oscilloscope Waveform) */

function vis555Timer(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入 555 定时参数。');
  const gx = 46, gy = 30, gw = 552, gh = 128;
  const grid = Array.from({ length: 9 }, (_, i) => {
    const x = gx + (gw / 8) * i;
    return `<line class="chart-grid" x1="${x}" y1="${gy}" x2="${x}" y2="${gy + gh}" />`;
  }).join('') + [0, 0.25, 0.5, 0.75, 1].map((p) => {
    const y = gy + gh * p;
    return `<line class="chart-grid" x1="${gx}" y1="${y}" x2="${gx + gw}" y2="${y}" />`;
  }).join('');

  if (v.mode === 'monostable') {
    const tStr = vFindResult(res, '输出脉冲宽度');
    const yHi = gy + 24, yLo = gy + gh - 20;
    const xTrig = gx + 100, xEnd = gx + 390;
    const wave = `M${gx} ${yLo} H${xTrig} V${yHi} H${xEnd} V${yLo} H${gx + gw}`;
    const body = `
      ${grid}
      <text class="chart-tick" x="${gx - 8}" y="${yHi + 4}" text-anchor="end">HIGH</text>
      <text class="chart-tick" x="${gx - 8}" y="${yLo + 4}" text-anchor="end">LOW</text>
      <path class="chart-area" d="${wave} L${gx + gw} ${yLo} L${gx} ${yLo} Z" />
      <path class="chart-curve" d="${wave}" />
      <line class="chart-guide" x1="${xTrig}" y1="${gy}" x2="${xTrig}" y2="${gy + gh}" />
      <text class="chart-tick" x="${xTrig}" y="${gy - 8}" text-anchor="middle" style="fill:var(--warn)">Trigger ↓</text>
      <line x1="${xTrig}" y1="${gy + gh + 18}" x2="${xEnd}" y2="${gy + gh + 18}" stroke="var(--accent)" stroke-width="1.8" />
      <text class="schematic-value-accent" x="${(xTrig + xEnd) / 2}" y="${gy + gh + 34}">脉宽 T = ${vEsc(tStr)}</text>
    `;
    vMountSvg(root, {
      title: '555 单稳态输出脉冲波形',
      width: 636,
      height: 204,
      body,
      metrics: [
        { k: '模式', v: '单稳态' },
        { k: '脉宽 T', v: tStr, accent: true },
      ],
    });
    return;
  }

  const tHigh = 0.693 * (v.r1 + v.r2) * v.c;
  const tLow = 0.693 * v.r2 * v.c;
  const duty = clamp(tHigh / (tHigh + tLow), 0.5, 0.98);
  const fStr = vFindResult(res, '输出频率');
  const thStr = vFindResult(res, '高电平时间');
  const tlStr = vFindResult(res, '低电平时间');
  const dutyStr = vFindResult(res, '占空比');
  const yHi = gy + 24, yLo = gy + gh - 20;
  const cycles = 3;
  const cw = gw / cycles;
  let path = `M${gx} ${yLo}`;
  for (let i = 0; i < cycles; i++) {
    const x0 = gx + i * cw;
    const xHiEnd = x0 + cw * duty;
    path += ` V${yHi} H${xHiEnd.toFixed(1)} V${yLo} H${(x0 + cw).toFixed(1)}`;
  }
  const c0End = gx + cw * duty;
  const body = `
    ${grid}
    <text class="chart-tick" x="${gx - 8}" y="${yHi + 4}" text-anchor="end">Vout H</text>
    <text class="chart-tick" x="${gx - 8}" y="${yLo + 4}" text-anchor="end">0 V</text>
    <path class="chart-area" d="${path} L${gx + gw} ${yLo} L${gx} ${yLo} Z" />
    <path class="chart-curve" d="${path}" />
    <!-- Annotate first cycle -->
    <line x1="${gx}" y1="${gy - 10}" x2="${c0End}" y2="${gy - 10}" stroke="var(--accent)" stroke-width="2" />
    <text class="schematic-value-accent" x="${(gx + c0End) / 2}" y="${gy - 15}" style="font-size:10.5px">tH = ${vEsc(thStr)}</text>
    <line x1="${c0End}" y1="${gy + gh + 14}" x2="${gx + cw}" y2="${gy + gh + 14}" stroke="var(--cyan)" stroke-width="2" />
    <text class="chart-tick" x="${(c0End + gx + cw) / 2}" y="${gy + gh + 28}" text-anchor="middle">tL = ${vEsc(tlStr)}</text>
    <line x1="${gx + cw}" y1="${gy + gh + 14}" x2="${gx + cw * 2}" y2="${gy + gh + 14}" stroke="var(--muted)" stroke-width="1.5" />
    <text class="chart-tick" x="${gx + cw * 1.5}" y="${gy + gh + 28}" text-anchor="middle">周期 T = ${vEsc(vFindResult(res, '周期'))}</text>
  `;
  vMountSvg(root, {
    title: '555 无稳态方波波形',
    width: 636,
    height: 204,
    body,
    metrics: [
      { k: '频率 f', v: fStr, accent: true },
      { k: '占空比', v: dutyStr },
      { k: 'tH / tL', v: `${thStr} / ${tlStr}` },
    ],
  });
}

/* ---------------------------------------------------------------- 9. RC Time Constant */

function visTimeConstant(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入电阻和电容值。');
  const tau = v.r * v.c;
  const vmax = isNum(v.v) && v.v > 0 ? v.v : 1;
  const showVolt = isNum(v.v) && v.v > 0;
  const gx = 56, gy = 28, gw = 540, gh = 142;
  const pts = [];
  for (let i = 0; i <= 60; i++) {
    const tTau = (5.4 * i) / 60;
    const ratio = 1 - Math.exp(-tTau);
    const px = gx + (tTau / 5.4) * gw;
    const py = gy + (1 - ratio) * gh;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const marks = [1, 3, 5].map((k) => {
    const ratio = 1 - Math.exp(-k);
    const px = gx + (k / 5.4) * gw;
    const py = gy + (1 - ratio) * gh;
    const pct = `${(ratio * 100).toFixed(1)}%`;
    return `<line class="chart-guide-muted" x1="${px}" y1="${py}" x2="${px}" y2="${gy + gh}" />
      <circle class="chart-point" cx="${px}" cy="${py}" r="4.2" />
      <text class="chart-tick" x="${px}" y="${gy + gh + 16}" text-anchor="middle">${k}τ (${vEsc(engineer(k * tau, TIME_UNITS, 3))})</text>
      <text class="schematic-value-accent" x="${px}" y="${py - 10}" style="font-size:10.5px">${pct}</text>`;
  }).join('');

  const body = `
    ${[0, 0.25, 0.5, 0.75, 1].map((p) => {
      const y = gy + (1 - p) * gh;
      const lbl = showVolt ? `${fmt(vmax * p, 3)}V` : `${Math.round(p * 100)}%`;
      return `<line class="chart-grid" x1="${gx}" y1="${y}" x2="${gx + gw}" y2="${y}" />
        <text class="chart-tick" x="${gx - 8}" y="${y + 3}" text-anchor="end">${vEsc(lbl)}</text>`;
    }).join('')}
    <line class="chart-axis" x1="${gx}" y1="${gy}" x2="${gx}" y2="${gy + gh}" />
    <line class="chart-axis" x1="${gx}" y1="${gy + gh}" x2="${gx + gw}" y2="${gy + gh}" />
    <polygon class="chart-area" points="${gx},${gy + gh} ${pts.join(' ')} ${gx + gw},${gy + gh}" />
    <polyline class="chart-curve" points="${pts.join(' ')}" />
    ${marks}
  `;
  vMountSvg(root, {
    title: 'RC 充电指数曲线',
    width: 636,
    height: 204,
    body,
    metrics: [
      { k: '时间常数 τ', v: engineer(tau, TIME_UNITS, 4), accent: true },
      { k: '5τ 充满', v: engineer(5 * tau, TIME_UNITS, 4) },
      { k: '电容储能', v: vFindResult(res, '电容储能') || '—' },
    ],
  });
}

/* ---------------------------------------------------------------- 10. Capacitor Safety Discharge */

function visDischarge(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入放电参数。');
  const ratioLog = Math.log(v.v0 / v.vt);
  const R = v.mode === 'time' ? v.r : v.t / (v.c * ratioLog);
  const tSafe = v.mode === 'time' ? R * v.c * ratioLog : v.t;
  const tau = R * v.c;
  const tMax = Math.max(tSafe * 1.45, 4 * tau);
  const gx = 248, gy = 28, gw = 354, gh = 142;

  const pts = [];
  for (let i = 0; i <= 56; i++) {
    const t = (tMax * i) / 56;
    const vt = v.v0 * Math.exp(-t / tau);
    const px = gx + (t / tMax) * gw;
    const py = gy + (1 - vt / v.v0) * gh;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const safeX = gx + (tSafe / tMax) * gw;
  const safeY = gy + (1 - v.vt / v.v0) * gh;

  const body = `
    <!-- Left compact RC loop -->
    <rect class="schematic-wire" x="52" y="54" width="120" height="96" rx="4" />
    <rect x="34" y="92" width="36" height="22" fill="var(--canvas-bg)" />
    ${vCapacitorV(52, 96)}
    <text class="schematic-label" x="24" y="104">C</text>
    <text class="schematic-value" x="52" y="170">${vEsc(vCText(v.c))}</text>
    <rect x="158" y="72" width="28" height="60" fill="var(--canvas-bg)" />
    ${vResistorV(172, 74, 56)}
    <text class="schematic-label" x="200" y="106">R</text>
    <text class="schematic-value" x="172" y="170">${vEsc(vRText(R))}</text>
    <path d="M104 48 L118 54 L104 60" fill="none" stroke="var(--accent)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

    <!-- Right decay curve -->
    ${[0, 0.5, 1].map((p) => {
      const y = gy + (1 - p) * gh;
      return `<line class="chart-grid" x1="${gx}" y1="${y}" x2="${gx + gw}" y2="${y}" />
        <text class="chart-tick" x="${gx - 6}" y="${y + 3}" text-anchor="end">${fmt(v.v0 * p, 3)}V</text>`;
    }).join('')}
    <line class="chart-axis" x1="${gx}" y1="${gy}" x2="${gx}" y2="${gy + gh}" />
    <line class="chart-axis" x1="${gx}" y1="${gy + gh}" x2="${gx + gw}" y2="${gy + gh}" />
    <polygon class="chart-area" points="${gx},${gy + gh} ${pts.join(' ')} ${gx + gw},${gy + gh}" />
    <polyline class="chart-curve" points="${pts.join(' ')}" />
    <line class="chart-guide" x1="${gx}" y1="${safeY}" x2="${gx + gw}" y2="${safeY}" />
    <line class="chart-guide" x1="${safeX}" y1="${safeY}" x2="${safeX}" y2="${gy + gh}" />
    <circle class="chart-point-warn" cx="${safeX}" cy="${safeY}" r="4.5" />
    <text class="chart-tick" x="${gx + gw - 4}" y="${safeY - 5}" text-anchor="end" style="fill:var(--warn)">安全阈值 Vt = ${fmt(v.vt, 3)}V</text>
    <text class="schematic-value-accent" x="${clamp(safeX, gx + 48, gx + gw - 48)}" y="${gy + gh + 18}">t = ${vEsc(engineer(tSafe, TIME_UNITS, 3))}</text>
  `;
  vMountSvg(root, {
    title: '电容安全放电指数衰减曲线',
    width: 636,
    height: 204,
    body,
    metrics: [
      { k: '安全时间', v: engineer(tSafe, TIME_UNITS, 4), accent: true },
      { k: '放电电阻', v: engineer(R, OHM_UNITS, 4) },
      { k: '初始功率', v: vFindResult(res, '初始功率') },
    ],
  });
}

/* ---------------------------------------------------------------- 11. Attenuator (4 Topologies + Attenuation Bar) */

function visAttenuator(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入衰减量与系统阻抗。');
  const r1Str = vFindResult(res, 'R1');
  const r2Str = vFindResult(res, 'R2');
  const zStr = vFindResult(res, '系统阻抗');
  const type = v.type || 'pi';
  const vRatio = Math.pow(10, -v.db / 20);
  const pRatio = Math.pow(10, -v.db / 10);

  let topo = '';
  if (type === 'pi') {
    topo = `
      <line class="schematic-wire" x1="40" y1="68" x2="140" y2="68" />
      ${vResistorH(140, 68, 70)}
      <line class="schematic-wire" x1="210" y1="68" x2="310" y2="68" />
      <line class="schematic-wire" x1="100" y1="68" x2="100" y2="90" />${vResistorV(100, 90, 56)}<line class="schematic-wire" x1="100" y1="146" x2="100" y2="168" />
      <line class="schematic-wire" x1="250" y1="68" x2="250" y2="90" />${vResistorV(250, 90, 56)}<line class="schematic-wire" x1="250" y1="146" x2="250" y2="168" />
      <line class="schematic-wire schematic-rail" x1="40" y1="168" x2="310" y2="168" />
      <circle class="schematic-node" cx="100" cy="68" r="3.6" /><circle class="schematic-node" cx="250" cy="68" r="3.6" />
      <text class="schematic-label" x="175" y="46">R2</text><text class="schematic-value-accent" x="175" y="96">${vEsc(r2Str)}</text>
      <text class="schematic-label" x="68" y="118">R1</text><text class="schematic-value" x="68" y="133">${vEsc(r1Str)}</text>
      <text class="schematic-label" x="282" y="118">R1</text><text class="schematic-value" x="282" y="133">${vEsc(r1Str)}</text>
    `;
  } else if (type === 'tee') {
    topo = `
      <line class="schematic-wire" x1="40" y1="68" x2="76" y2="68" />${vResistorH(76, 68, 56)}
      <line class="schematic-wire" x1="132" y1="68" x2="218" y2="68" />${vResistorH(218, 68, 56)}
      <line class="schematic-wire" x1="274" y1="68" x2="310" y2="68" />
      <line class="schematic-wire" x1="175" y1="68" x2="175" y2="90" />${vResistorV(175, 90, 56)}<line class="schematic-wire" x1="175" y1="146" x2="175" y2="168" />
      <line class="schematic-wire schematic-rail" x1="40" y1="168" x2="310" y2="168" />
      <circle class="schematic-node" cx="175" cy="68" r="3.6" />
      <text class="schematic-label" x="104" y="48">R1</text><text class="schematic-value" x="104" y="96">${vEsc(r1Str)}</text>
      <text class="schematic-label" x="246" y="48">R1</text><text class="schematic-value" x="246" y="96">${vEsc(r1Str)}</text>
      <text class="schematic-label" x="210" y="118">R2</text><text class="schematic-value-accent" x="210" y="133">${vEsc(r2Str)}</text>
    `;
  } else if (type === 'bridged') {
    topo = `
      <line class="schematic-wire" x1="40" y1="84" x2="96" y2="84" />${vResistorH(96, 84, 54)}
      <line class="schematic-wire" x1="150" y1="84" x2="200" y2="84" />${vResistorH(200, 84, 54)}
      <line class="schematic-wire" x1="254" y1="84" x2="310" y2="84" />
      <!-- Bridge R1 on top -->
      <line class="schematic-wire" x1="78" y1="84" x2="78" y2="38" /><line class="schematic-wire" x1="78" y1="38" x2="145" y2="38" />
      ${vResistorH(145, 38, 60)}
      <line class="schematic-wire" x1="205" y1="38" x2="272" y2="38" /><line class="schematic-wire" x1="272" y1="38" x2="272" y2="84" />
      <!-- Shunt R2 -->
      <line class="schematic-wire" x1="175" y1="84" x2="175" y2="104" />${vResistorV(175, 104, 50)}<line class="schematic-wire" x1="175" y1="154" x2="175" y2="170" />
      <line class="schematic-wire schematic-rail" x1="40" y1="170" x2="310" y2="170" />
      <text class="schematic-value-accent" x="175" y="22">R1 = ${vEsc(r1Str)}</text>
      <text class="chart-tick" x="123" y="108" text-anchor="middle">Z₀</text>
      <text class="chart-tick" x="227" y="108" text-anchor="middle">Z₀</text>
      <text class="schematic-value" x="218" y="136">R2 = ${vEsc(r2Str)}</text>
    `;
  } else {
    topo = `
      <line class="schematic-wire" x1="40" y1="88" x2="146" y2="88" />
      <rect class="schematic-pill-bg" x="146" y="54" width="60" height="68" rx="8" />
      <text class="chart-tick" x="176" y="84" text-anchor="middle">90°</text>
      <text class="chart-tick" x="176" y="100" text-anchor="middle">耦合器</text>
      <line class="schematic-wire" x1="206" y1="88" x2="310" y2="88" />
      <line class="schematic-wire" x1="160" y1="122" x2="160" y2="132" />${vResistorV(160, 132, 34)}<line class="schematic-wire" x1="160" y1="166" x2="160" y2="176" />
      <line class="schematic-wire" x1="192" y1="122" x2="192" y2="132" />${vResistorV(192, 132, 34)}<line class="schematic-wire" x1="192" y1="166" x2="192" y2="176" />
      <line class="schematic-wire schematic-rail" x1="40" y1="176" x2="310" y2="176" />
      <text class="schematic-value-accent" x="112" y="152">R1: ${vEsc(r1Str)}</text>
      <text class="schematic-value" x="242" y="152">R2: ${vEsc(r2Str)}</text>
    `;
  }

  const body = `
    <circle class="schematic-terminal" cx="40" cy="${type === 'bridged' ? 84 : type === 'reflection' ? 88 : 68}" r="4.5" />
    <circle class="schematic-terminal" cx="310" cy="${type === 'bridged' ? 84 : type === 'reflection' ? 88 : 68}" r="4.5" />
    <text class="chart-tick" x="40" y="52" text-anchor="middle">IN</text>
    <text class="chart-tick" x="310" y="52" text-anchor="middle">OUT</text>
    ${topo}
    <!-- Attenuation level comparison -->
    <g transform="translate(362, 24)">
      <rect class="schematic-pill-bg" x="0" y="0" width="248" height="158" rx="12" />
      <text class="chart-title" x="16" y="26">衰减前后信号比例（−${fmt(v.db, 3)} dB）</text>
      <text class="chart-tick" x="16" y="54">电压幅度输出</text>
      <text class="schematic-value-accent" x="232" y="54" style="text-anchor:end">${fmt(vRatio * 100, 3)}%</text>
      <rect x="16" y="62" width="216" height="10" rx="5" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="16" y="62" width="${Math.max(3, 216 * vRatio)}" height="10" rx="5" fill="var(--accent)" />
      <text class="chart-tick" x="16" y="100">功率输出比例</text>
      <text class="schematic-value" x="232" y="100" style="text-anchor:end">${fmt(pRatio * 100, 3)}%</text>
      <rect x="16" y="108" width="216" height="10" rx="5" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="16" y="108" width="${Math.max(3, 216 * pRatio)}" height="10" rx="5" fill="var(--cyan)" />
      <text class="chart-tick" x="16" y="142">匹配系统阻抗 Z₀ = ${vEsc(zStr)}</text>
    </g>
  `;
  vMountSvg(root, {
    title: '射频衰减器拓扑与衰减比例图',
    width: 636,
    height: 204,
    body,
    metrics: [
      { k: 'R1', v: r1Str, accent: true },
      { k: 'R2', v: r2Str },
      { k: '电压输出', v: `${fmt(vRatio * 100, 3)}%` },
    ],
  });
}

/* ---------------------------------------------------------------- 12. Reactance (X vs f curve + Phase) */

function visReactance(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入频率与电感/电容值。');
  const isCap = v.kind !== 'inductor';
  const xStr = res.results[0]?.value || '—';
  const bStr = res.results[1]?.value || '—';
  const gx = 52, gy = 28, gw = 330, gh = 136;

  // Log-log line: for cap slope = -1, for ind slope = +1; work point at center
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40; // -1..+1 decade
    const px = gx + t * gw;
    const py = isCap ? gy + (0.12 + 0.76 * t) * gh : gy + (0.88 - 0.76 * t) * gh;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  const cx = gx + gw / 2;
  const cy = gy + gh / 2;

  const body = `
    <text class="chart-title" x="${gx + gw / 2}" y="18" text-anchor="middle">${isCap ? '容抗 |Xc| ∝ 1/f（对数坐标）' : '感抗 |XL| ∝ f（对数坐标）'}</text>
    ${[0, 0.5, 1].map((p) => `<line class="chart-grid" x1="${gx}" y1="${gy + p * gh}" x2="${gx + gw}" y2="${gy + p * gh}" />`).join('')}
    ${[0, 0.5, 1].map((p) => `<line class="chart-grid" x1="${gx + p * gw}" y1="${gy}" x2="${gx + p * gw}" y2="${gy + gh}" />`).join('')}
    <line class="chart-axis" x1="${gx}" y1="${gy}" x2="${gx}" y2="${gy + gh}" />
    <line class="chart-axis" x1="${gx}" y1="${gy + gh}" x2="${gx + gw}" y2="${gy + gh}" />
    <polyline class="chart-curve" points="${pts.join(' ')}" />
    <line class="chart-guide" x1="${cx}" y1="${cy}" x2="${cx}" y2="${gy + gh}" />
    <circle class="chart-point-warn" cx="${cx}" cy="${cy}" r="5" />
    ${vPill(cx, cy - 22, xStr, true, 114)}
    <text class="chart-tick" x="${gx}" y="${gy + gh + 16}" text-anchor="middle">0.1f</text>
    <text class="schematic-value" x="${cx}" y="${gy + gh + 16}">${vEsc(engineer(v.f, FREQ_UNITS, 3))}</text>
    <text class="chart-tick" x="${gx + gw}" y="${gy + gh + 16}" text-anchor="middle">10f</text>

    <!-- Right: Phase diagram -->
    <g transform="translate(420, 22)">
      <rect class="schematic-pill-bg" x="0" y="0" width="194" height="158" rx="12" />
      <text class="chart-title" x="97" y="24" text-anchor="middle">电流 / 电压相位关系</text>
      <line class="chart-axis" x1="26" y1="98" x2="168" y2="98" />
      <line class="chart-axis" x1="97" y1="40" x2="97" y2="144" />
      <!-- Voltage along +X -->
      <line x1="97" y1="98" x2="152" y2="98" stroke="var(--text)" stroke-width="2.4" stroke-linecap="round" />
      <text class="schematic-label" x="158" y="94" style="font-size:11px">V</text>
      <!-- Current +90 deg (cap) or -90 deg (ind) -->
      <line x1="97" y1="98" x2="97" y2="${isCap ? 50 : 140}" stroke="var(--accent)" stroke-width="2.6" stroke-linecap="round" />
      <text class="schematic-value-accent" x="114" y="${isCap ? 58 : 138}">I (${isCap ? '+90°' : '−90°'})</text>
      <text class="chart-tick" x="97" y="152" text-anchor="middle">${isCap ? '电流超前电压 90°' : '电流滞后电压 90°'}</text>
    </g>
  `;
  vMountSvg(root, {
    title: '电抗频率特性与相位图',
    width: 636,
    height: 198,
    body,
    metrics: [
      { k: isCap ? '容抗 |Xc|' : '感抗 |XL|', v: xStr, accent: true },
      { k: '导纳', v: bStr },
      { k: '频率', v: engineer(v.f, FREQ_UNITS, 4) },
    ],
  });
}

/* ---------------------------------------------------------------- 13. Three-Phase (Delta/Star + Power Triangle) */

function visThreePhase(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入三相电压与电流。');
  const star = v.connection === 'star';
  const pStr = vFindResult(res, '有功功率');
  const qStr = vFindResult(res, '无功功率');
  const sStr = vFindResult(res, '视在功率');
  const pfStr = vFindResult(res, '功率因数');
  const angStr = vFindResult(res, '相位角');
  const pf = parseFloat(pfStr);
  const hasTri = Number.isFinite(pf) && pf >= 0 && pf <= 1;
  const angleRad = hasTri ? Math.acos(clamp(pf, 0, 1)) : Math.PI / 6;

  // Connection graphic
  const conn = star
    ? `<circle class="schematic-node" cx="110" cy="108" r="4.5" />
       <line class="schematic-wire" x1="110" y1="108" x2="110" y2="44" style="stroke:var(--accent);stroke-width:2.4" />
       <line class="schematic-wire" x1="110" y1="108" x2="54" y2="144" style="stroke:var(--cyan);stroke-width:2.4" />
       <line class="schematic-wire" x1="110" y1="108" x2="166" y2="144" style="stroke:var(--warn);stroke-width:2.4" />
       <circle class="schematic-terminal" cx="110" cy="44" r="4.5" /><text class="schematic-label" x="110" y="32">L1</text>
       <circle class="schematic-terminal" cx="54" cy="144" r="4.5" /><text class="schematic-label" x="40" y="156">L2</text>
       <circle class="schematic-terminal" cx="166" cy="144" r="4.5" /><text class="schematic-label" x="180" y="156">L3</text>
       <text class="chart-tick" x="122" y="112">N</text>`
    : `<polygon points="110,46 54,144 166,144" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.4" stroke-linejoin="round" />
       <circle class="schematic-terminal" cx="110" cy="46" r="4.5" /><text class="schematic-label" x="110" y="34">L1</text>
       <circle class="schematic-terminal" cx="54" cy="144" r="4.5" /><text class="schematic-label" x="40" y="156">L2</text>
       <circle class="schematic-terminal" cx="166" cy="144" r="4.5" /><text class="schematic-label" x="180" y="156">L3</text>`;

  // Power triangle
  const ox = 310, oy = 158, hyp = 172;
  const px = ox + hyp * Math.cos(angleRad);
  const py = oy - hyp * Math.sin(angleRad);

  const body = `
    <g>
      <rect class="schematic-pill-bg" x="20" y="18" width="184" height="166" rx="12" />
      <text class="chart-title" x="112" y="176" text-anchor="middle">${star ? '星形 Y 接法' : '三角形 Δ 接法'}</text>
      ${conn}
    </g>
    <g>
      <rect class="schematic-pill-bg" x="228" y="18" width="388" height="166" rx="12" />
      <text class="chart-title" x="422" y="38" text-anchor="middle">功率三角形（S² = P² + Q²）</text>
      ${hasTri ? `
        <polygon points="${ox},${oy} ${px.toFixed(1)},${oy} ${px.toFixed(1)},${py.toFixed(1)}" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2.2" stroke-linejoin="round" />
        <line x1="${ox}" y1="${oy}" x2="${px.toFixed(1)}" y2="${oy}" stroke="var(--success)" stroke-width="2.6" />
        <line x1="${px.toFixed(1)}" y1="${oy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="var(--warn)" stroke-width="2.4" />
        <text class="schematic-value" x="${(ox + px) / 2}" y="${oy + 16}" style="fill:var(--success)">P = ${vEsc(pStr)}</text>
        <text class="schematic-value" x="${px + 10}" y="${(oy + py) / 2 + 4}" style="text-anchor:start;fill:var(--warn)">Q = ${vEsc(qStr)}</text>
        <text class="schematic-value-accent" x="${(ox + px) / 2 - 22}" y="${(oy + py) / 2 - 8}">S = ${vEsc(sStr)}</text>
        <text class="chart-tick" x="${ox + 28}" y="${oy - 6}">φ = ${vEsc(angStr)}</text>
      ` : `<text class="diagram-empty" x="422" y="112" text-anchor="middle" fill="var(--muted)">输入有功功率 P 或无功功率 Q 后显示功率三角形</text>`}
    </g>
  `;
  vMountSvg(root, {
    title: '三相接法与功率三角形',
    width: 636,
    height: 202,
    body,
    metrics: [
      { k: '接法', v: star ? '星形 Y' : '三角 Δ' },
      { k: '视在 S', v: sStr, accent: true },
      { k: '功率因数', v: pfStr || '—' },
    ],
  });
}

/* ---------------------------------------------------------------- 14. Battery Life */

function visBatteryLife(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入电池容量与平均电流。');
  const hours = v.cap / v.cur;
  const logH = Math.log10(Math.max(hours, 0.01));
  const pct = clamp((logH + 1) / 5, 0.06, 1); // 0.1h .. 10000h
  const hStr = vFindResult(res, '预计电池续航');
  const dStr = vFindResult(res, '约合天');
  const eStr = vFindResult(res, '电池能量');
  const fillW = Math.round(162 * pct);
  const barColor = hours >= 24 ? 'var(--success)' : hours >= 4 ? 'var(--accent)' : 'var(--warn)';

  const body = `
    <!-- Battery illustration -->
    <g transform="translate(36, 44)">
      <rect x="0" y="0" width="180" height="92" rx="14" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="2" />
      <rect x="180" y="28" width="10" height="36" rx="4" fill="var(--border-strong)" />
      <rect x="9" y="9" width="${fillW}" height="74" rx="8" fill="${barColor}" opacity="0.22" />
      <rect x="9" y="9" width="${fillW}" height="74" rx="8" fill="none" stroke="${barColor}" stroke-width="2" />
      <text class="schematic-label" x="90" y="42">${vEsc(`${fmt(v.cap * 1000, 4)} mAh`)}</text>
      <text class="chart-tick" x="90" y="64" text-anchor="middle">负载 ${vEsc(engineer(v.cur, AMP_UNITS, 3))}</text>
    </g>

    <!-- Log endurance scale -->
    <g transform="translate(264, 34)">
      <text class="chart-title" x="0" y="12">续航时间尺度（对数标尺）</text>
      <text class="schematic-value-accent" x="0" y="44" style="text-anchor:start;font-size:20px">${vEsc(hStr)}</text>
      <rect x="0" y="72" width="336" height="10" rx="5" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="0" y="72" width="${Math.max(8, 336 * pct)}" height="10" rx="5" fill="${barColor}" />
      <circle cx="${Math.max(8, 336 * pct)}" cy="77" r="6" fill="var(--surface)" stroke="${barColor}" stroke-width="2.6" />
      ${[
        [0, '0.1h'],
        [0.2, '1h'],
        [0.48, '1天'],
        [0.72, '1月'],
        [0.95, '1年+'],
      ].map(([p, label]) => `<text class="chart-tick" x="${336 * p}" y="104" text-anchor="middle">${label}</text>`).join('')}
      <text class="chart-tick" x="0" y="132">估算能量：${vEsc(eStr)}</text>
    </g>
  `;
  vMountSvg(root, {
    title: '电池电量与续航标尺',
    width: 636,
    height: 184,
    body,
    metrics: [
      { k: '预计续航', v: hStr, accent: true },
      { k: '折合天数', v: dStr },
    ],
  });
}

/* ---------------------------------------------------------------- 15. Resistor Color Code (Realistic Axial Resistor) */

function visResistorColor(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, '请选择每一环颜色。');
  const bands = Number(v.bands) || 4;
  const lookup = (table, key) => (COLOR_BANDS[table].find((c) => c.value === key) || { hex: '#888', label: '' });
  const list = [
    { key: v.b1, ...lookup('digit', v.b1), role: '第1位' },
    { key: v.b2, ...lookup('digit', v.b2), role: '第2位' },
  ];
  if (bands >= 5) list.push({ key: v.b3, ...lookup('digit', v.b3), role: '第3位' });
  list.push({ key: v.mult, ...lookup('multiplier', v.mult), role: '倍率' });
  list.push({ key: v.tol, ...lookup('tolerance', v.tol), role: '公差' });
  if (bands === 6) list.push({ key: v.tc, ...lookup('tempco', v.tc), role: '温漂' });

  const xPos = bands === 4
    ? [206, 250, 294, 396]
    : bands === 5
      ? [196, 236, 276, 316, 404]
      : [188, 224, 260, 296, 366, 416];

  const bandSvg = list.map((b, i) => {
    const x = xPos[i];
    if (b.key === 'none') {
      return `<text class="chart-tick" x="${x + 9}" y="158" text-anchor="middle">无(±20%)</text>`;
    }
    const stroke = b.key === 'white' ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.12)';
    return `<g>
      <rect x="${x}" y="54" width="18" height="72" rx="2" fill="${b.hex}" stroke="${stroke}" stroke-width="0.8" />
      <rect x="${x}" y="54" width="18" height="14" fill="rgba(255,255,255,0.22)" />
      <line x1="${x + 9}" y1="130" x2="${x + 9}" y2="144" stroke="var(--border-strong)" stroke-width="1" />
      <text class="chart-tick" x="${x + 9}" y="158" text-anchor="middle">${vEsc(b.role)}</text>
    </g>`;
  }).join('');

  const bodyFill = bands >= 5 ? '#6ba3d6' : '#d8b482';
  const bodyStroke = bands >= 5 ? '#487aa8' : '#b28b58';
  const valStr = vFindResult(res, '电阻值');
  const tolStr = vFindResult(res, '公差');

  const body = `
    <defs>
      <linearGradient id="leadG" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#e4e4e7" />
        <stop offset="50%" stop-color="#a1a1aa" />
        <stop offset="100%" stop-color="#71717a" />
      </linearGradient>
      <linearGradient id="bodyShade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(255,255,255,0.34)" />
        <stop offset="45%" stop-color="rgba(255,255,255,0)" />
        <stop offset="100%" stop-color="rgba(0,0,0,0.22)" />
      </linearGradient>
    </defs>
    <!-- Metal leads -->
    <rect x="44" y="85" width="106" height="10" rx="5" fill="url(#leadG)" />
    <rect x="486" y="85" width="106" height="10" rx="5" fill="url(#leadG)" />
    <!-- Ceramic axial body -->
    <path d="M148 56 Q160 44 186 52 L450 52 Q476 44 488 56 L488 124 Q476 136 450 128 L186 128 Q160 136 148 124 Z" fill="${bodyFill}" stroke="${bodyStroke}" stroke-width="1.6" />
    ${bandSvg}
    <path d="M148 56 Q160 44 186 52 L450 52 Q476 44 488 56 L488 124 Q476 136 450 128 L186 128 Q160 136 148 124 Z" fill="url(#bodyShade)" pointer-events="none" />
    ${vPill(318, 22, `${valStr} ${tolStr}`, true, 176)}
  `;
  vMountSvg(root, {
    title: `${bands} 色环电阻实物图`,
    width: 636,
    height: 178,
    body,
    metrics: [
      { k: '阻值', v: valStr, accent: true },
      { k: '公差', v: tolStr },
      { k: '色环类型', v: `${bands} 环（${bands >= 5 ? '金属膜' : '碳膜'}）` },
    ],
  });
}

/* ---------------------------------------------------------------- 16. SMD Resistor Code */

function visSmdResistor(root, v, res) {
  const code = String(v.code ?? '').trim().toUpperCase() || '—';
  const valid = res && !res.error && res.results?.length;
  const valStr = valid ? res.results[0].value : '无效代码';
  const body = `
    <defs>
      <linearGradient id="smdPad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#d4d4d8" />
        <stop offset="50%" stop-color="#f4f4f5" />
        <stop offset="100%" stop-color="#a1a1aa" />
      </linearGradient>
    </defs>
    <!-- PCB pad outline -->
    <rect x="130" y="34" width="376" height="120" rx="14" fill="none" stroke="var(--border-strong)" stroke-dasharray="5 4" />
    <!-- Silver terminals -->
    <rect x="158" y="46" width="54" height="96" rx="8" fill="url(#smdPad)" stroke="#71717a" stroke-width="1.2" />
    <rect x="424" y="46" width="54" height="96" rx="8" fill="url(#smdPad)" stroke="#71717a" stroke-width="1.2" />
    <!-- Black resistive glaze body -->
    <rect x="206" y="46" width="224" height="96" rx="4" fill="#18181b" stroke="#27272a" stroke-width="1.5" />
    <rect x="212" y="52" width="212" height="84" rx="2" fill="none" stroke="rgba(255,255,255,0.08)" />
    <text x="318" y="108" text-anchor="middle" fill="#fafafa" font-family="var(--mono)" font-size="38" font-weight="700" letter-spacing="4">${vEsc(code)}</text>
    <text class="chart-tick" x="318" y="176" text-anchor="middle">丝印解码：${vEsc(code)} → ${vEsc(valStr)}</text>
  `;
  vMountSvg(root, {
    title: 'SMD 贴片电阻实物预览',
    width: 636,
    height: 192,
    body,
    metrics: [
      { k: '丝印', v: code },
      { k: '阻值', v: valStr, accent: !!valid },
      { k: '编码', v: v.format === 'e96' ? 'EIA-96' : `${v.format}位 EIA` },
    ],
  });
}

/* ---------------------------------------------------------------- 17. SMD Capacitor Code */

function visSmdCapacitor(root, v, res) {
  const code = String(v.code ?? '').trim() || '—';
  const valid = res && !res.error && res.results?.length;
  const valStr = valid ? res.results[0].value : '无效标记';
  const tolStr = valid ? vFindResult(res, '公差') : '';
  const body = `
    <defs>
      <linearGradient id="mlccPad" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#d4d4d8" />
        <stop offset="50%" stop-color="#fafafa" />
        <stop offset="100%" stop-color="#a1a1aa" />
      </linearGradient>
      <linearGradient id="mlccBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#c99a6b" />
        <stop offset="50%" stop-color="#b07d4f" />
        <stop offset="100%" stop-color="#8c5f38" />
      </linearGradient>
    </defs>
    <rect x="130" y="34" width="376" height="120" rx="14" fill="none" stroke="var(--border-strong)" stroke-dasharray="5 4" />
    <rect x="158" y="48" width="58" height="92" rx="8" fill="url(#mlccPad)" stroke="#71717a" stroke-width="1.2" />
    <rect x="420" y="48" width="58" height="92" rx="8" fill="url(#mlccPad)" stroke="#71717a" stroke-width="1.2" />
    <rect x="210" y="48" width="216" height="92" rx="4" fill="url(#mlccBody)" stroke="#784f2c" stroke-width="1.4" />
    <text x="318" y="107" text-anchor="middle" fill="#fffbeb" font-family="var(--mono)" font-size="36" font-weight="700" letter-spacing="3">${vEsc(code)}</text>
    <text class="chart-tick" x="318" y="176" text-anchor="middle">MLCC 标记解码：${vEsc(code)} → ${vEsc(valStr)}${tolStr ? ` (${vEsc(tolStr)})` : ''}</text>
  `;
  vMountSvg(root, {
    title: 'SMD 贴片电容实物预览',
    width: 636,
    height: 192,
    body,
    metrics: [
      { k: '标记', v: code },
      { k: '电容值', v: valStr, accent: !!valid },
      ...(tolStr ? [{ k: '公差', v: tolStr }] : []),
    ],
  });
}

/* ---------------------------------------------------------------- 18. PCB Trace Width */

function visPcbTraceWidth(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入电流、铜厚与允许温升。');
  const extStr = vFindResult(res, '外层所需走线宽度');
  const intStr = vFindResult(res, '内层所需走线宽度');
  const tempStr = vFindResult(res, '导体温度');
  const extMm = parseFloat(extStr.replace(/,/g, '')) || 1;
  const intMm = parseFloat(intStr.replace(/,/g, '')) || 2;
  const maxW = Math.max(extMm, intMm, 0.1);
  const extPx = clamp((extMm / maxW) * 190, 34, 190);
  const intPx = clamp((intMm / maxW) * 190, 34, 190);
  const copperH = clamp((v.thickness || 0.0035) / 0.0035 * 14, 10, 26);

  const body = `
    <!-- Left: External trace cross-section -->
    <g transform="translate(26, 22)">
      <text class="chart-title" x="136" y="14" text-anchor="middle">外层走线（散热好）</text>
      <!-- FR4 substrate -->
      <rect x="16" y="88" width="240" height="58" rx="6" fill="var(--surface-2)" stroke="var(--border-strong)" />
      <text class="chart-tick" x="136" y="122" text-anchor="middle">FR-4 介质基板</text>
      <!-- Copper trace on top -->
      <rect x="${136 - extPx / 2}" y="${88 - copperH}" width="${extPx}" height="${copperH}" rx="2" fill="var(--warn)" stroke="rgba(0,0,0,0.18)" />
      <!-- Dimension arrow -->
      <line x1="${136 - extPx / 2}" y1="${74 - copperH}" x2="${136 + extPx / 2}" y2="${74 - copperH}" stroke="var(--accent)" stroke-width="1.8" />
      <text class="schematic-value-accent" x="136" y="${66 - copperH}">${vEsc(extStr)}</text>
    </g>

    <!-- Right: Internal trace cross-section -->
    <g transform="translate(338, 22)">
      <text class="chart-title" x="136" y="14" text-anchor="middle">内层走线（受夹层包裹，需更宽）</text>
      <rect x="16" y="42" width="240" height="104" rx="6" fill="var(--surface-2)" stroke="var(--border-strong)" />
      <rect x="${136 - intPx / 2}" y="${94 - copperH / 2}" width="${intPx}" height="${copperH}" rx="2" fill="var(--warn)" stroke="rgba(0,0,0,0.18)" />
      <line x1="${136 - intPx / 2}" y1="${78 - copperH / 2}" x2="${136 + intPx / 2}" y2="${78 - copperH / 2}" stroke="var(--accent)" stroke-width="1.8" />
      <text class="schematic-value-accent" x="136" y="${70 - copperH / 2}">${vEsc(intStr)}</text>
      <text class="chart-tick" x="136" y="134" text-anchor="middle">内层芯板 / 半固化片</text>
    </g>
  `;
  vMountSvg(root, {
    title: 'PCB 外层与内层走线截面对比',
    width: 636,
    height: 186,
    body,
    metrics: [
      { k: '外层线宽', v: extStr, accent: true },
      { k: '内层线宽', v: intStr },
      { k: '导体温度', v: tempStr },
    ],
  });
}

/* ---------------------------------------------------------------- 19. PCB Trace Impedance (7 Stackups) */

function visPcbImpedance(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入传输线几何参数。');
  const type = v.type || 'microstrip';
  const z0Str = vFindResult(res, '特性阻抗');
  const zdStr = vFindResult(res, '差分阻抗');
  const wOut = vFindResult(res, '所需走线宽度');
  const wVal = wOut ? wOut : (isNum(v.w) ? `${fmt(v.w, 4)} mm` : 'w');

  let stack = '';
  const gndTop = `<rect x="76" y="34" width="320" height="12" rx="2" fill="var(--text-2)" opacity="0.7" /><text class="chart-tick" x="406" y="44">GND</text>`;
  const gndBot = `<rect x="76" y="142" width="320" height="12" rx="2" fill="var(--text-2)" opacity="0.7" /><text class="chart-tick" x="406" y="152">GND</text>`;
  const sub = (y, h) => `<rect x="76" y="${y}" width="320" height="${h}" fill="var(--accent-soft)" stroke="var(--border-strong)" />`;
  const trace = (x, y, w = 88, h = 14) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="var(--warn)" stroke="rgba(0,0,0,0.2)" />`;

  if (type === 'microstrip') {
    stack = `${sub(78, 64)}${gndBot}${trace(192, 64, 88, 14)}
      <text class="schematic-value-accent" x="236" y="54">w = ${vEsc(wVal)}</text>
      <text class="chart-tick" x="236" y="114" text-anchor="middle">εr = ${fmt(v.er, 3)} · h = ${fmt(v.h, 3)}mm</text>`;
  } else if (type === 'embedded-microstrip') {
    stack = `${sub(46, 96)}${gndBot}${trace(192, 84, 88, 14)}
      <text class="schematic-value-accent" x="236" y="74">w = ${vEsc(wVal)}</text>
      <text class="chart-tick" x="236" y="122" text-anchor="middle">hp = ${fmt(v.hp, 3)}mm · h = ${fmt(v.h, 3)}mm</text>`;
  } else if (type === 'edge-microstrip') {
    stack = `${sub(78, 64)}${gndBot}${trace(146, 64, 72, 14)}${trace(254, 64, 72, 14)}
      <line x1="218" y1="54" x2="254" y2="54" stroke="var(--accent)" stroke-width="1.6" />
      <text class="schematic-value-accent" x="236" y="48">s = ${fmt(v.s, 3)}mm</text>
      <text class="chart-tick" x="236" y="114" text-anchor="middle">差分对 · w = ${vEsc(wVal)} · h = ${fmt(v.h, 3)}mm</text>`;
  } else if (type === 'stripline') {
    stack = `${sub(46, 96)}${gndTop}${gndBot}${trace(192, 87, 88, 14)}
      <text class="schematic-value-accent" x="236" y="76">w = ${vEsc(wVal)}</text>
      <text class="chart-tick" x="236" y="124" text-anchor="middle">εr = ${fmt(v.er, 3)} · h = ${fmt(v.h, 3)}mm</text>`;
  } else if (type === 'asym-stripline') {
    stack = `${sub(46, 96)}${gndTop}${gndBot}${trace(192, 74, 88, 14)}
      <text class="schematic-value-accent" x="236" y="65">w = ${vEsc(wVal)}</text>
      <text class="chart-tick" x="236" y="120" text-anchor="middle">ha = ${fmt(v.ha, 3)}mm · hb = ${fmt(v.hb, 3)}mm</text>`;
  } else if (type === 'broadside-stripline') {
    stack = `${sub(46, 96)}${gndTop}${gndBot}${trace(192, 68, 88, 12)}${trace(192, 108, 88, 12)}
      <text class="schematic-value-accent" x="236" y="99">ht = ${fmt(v.ht, 3)}mm</text>
      <text class="chart-tick" x="236" y="135" text-anchor="middle">宽边耦合 · w = ${vEsc(wVal)}</text>`;
  } else {
    stack = `${sub(46, 96)}${gndTop}${gndBot}${trace(146, 87, 72, 14)}${trace(254, 87, 72, 14)}
      <text class="schematic-value-accent" x="236" y="75">s = ${fmt(v.s, 3)}mm</text>
      <text class="chart-tick" x="236" y="124" text-anchor="middle">差分带状线 · w = ${vEsc(wVal)}</text>`;
  }

  const body = `
    ${stack}
    <g transform="translate(454, 34)">
      <rect class="schematic-pill-bg" x="0" y="0" width="162" height="120" rx="12" />
      <text class="chart-tick" x="14" y="26">特性阻抗 Z₀</text>
      <text class="schematic-value-accent" x="14" y="50" style="text-anchor:start;font-size:17px">${vEsc(z0Str)}</text>
      ${zdStr ? `<text class="chart-tick" x="14" y="78">差分阻抗 Zd</text>
        <text class="schematic-value" x="14" y="100" style="text-anchor:start;font-size:15px">${vEsc(zdStr)}</text>` : `<text class="chart-tick" x="14" y="84">介电常数 εr</text>
        <text class="schematic-value" x="14" y="104" style="text-anchor:start">${fmt(v.er, 3)}</text>`}
    </g>
  `;
  vMountSvg(root, {
    title: 'PCB 传输线叠层剖面图',
    width: 636,
    height: 184,
    body,
    metrics: [
      { k: 'Z₀', v: z0Str, accent: true },
      ...(zdStr ? [{ k: 'Zd', v: zdStr }] : []),
      { k: '线宽 w', v: wVal },
    ],
  });
}

/* ---------------------------------------------------------------- 20. Wire Size (AWG Cross-section Comparison) */

function visWireSize(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入 AWG、直径或截面积。');
  const dInStr = vFindResult(res, '直径（英寸）');
  const dIn = parseFloat(dInStr.replace(/,/g, '')) || 0.02;
  const dMm = dIn * 25.4;
  const areaStr = vFindResult(res, '截面积');
  const awgStr = vFindResult(res, 'AWG');

  // Compare against reference gauges: AWG 24 (0.511mm), AWG 16 (1.291mm), AWG 10 (2.588mm)
  const maxD = Math.max(dMm, 2.6);
  const rad = (mm) => clamp((mm / maxD) * 52, 4, 52);
  const rCur = rad(dMm);

  const refs = [
    { label: 'AWG 24', mm: 0.511, x: 356 },
    { label: 'AWG 16', mm: 1.291, x: 454 },
    { label: 'AWG 10', mm: 2.588, x: 562 },
  ].map((ref) => {
    const rr = rad(ref.mm);
    return `<g>
      <circle cx="${ref.x}" cy="96" r="${rr.toFixed(1)}" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.6" />
      <text class="chart-tick" x="${ref.x}" y="164" text-anchor="middle">${ref.label}</text>
      <text class="chart-tick" x="${ref.x}" y="178" text-anchor="middle">${ref.mm}mm</text>
    </g>`;
  }).join('');

  const body = `
    <!-- Selected conductor -->
    <g>
      <circle cx="152" cy="96" r="${(rCur + 8).toFixed(1)}" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.5" stroke-dasharray="4 3" />
      <circle cx="152" cy="96" r="${rCur.toFixed(1)}" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="2.4" />
      <line x1="${152 - rCur}" y1="96" x2="${152 + rCur}" y2="96" stroke="var(--accent)" stroke-width="1.6" />
      <text class="schematic-label" x="152" y="24">当前线规：AWG ${vEsc(awgStr)}</text>
      <text class="schematic-value-accent" x="152" y="172">Ø ${fmt(dMm, 4)} mm · ${vEsc(areaStr)}</text>
    </g>
    <line class="chart-grid" x1="286" y1="26" x2="286" y2="174" />
    <text class="chart-title" x="458" y="24" text-anchor="middle">常见参考线径比例对比</text>
    ${refs}
  `;
  vMountSvg(root, {
    title: 'AWG 导线铜芯截面比例对比图',
    width: 636,
    height: 192,
    body,
    metrics: [
      { k: 'AWG', v: awgStr, accent: true },
      { k: '直径', v: `${fmt(dMm, 4)} mm` },
      { k: '截面积', v: areaStr },
    ],
  });
}

/* ---------------------------------------------------------------- 21. Frequency / Wavelength (Spectrum + Wave) */

function visFrequencyWavelength(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入频率或波长。');
  const f = isNum(v.f) && v.f > 0 ? v.f : (isNum(v.lambda) && v.lambda > 0 ? 299792458 / v.lambda : 100e6);
  const lamStr = vFindResult(res, '波长');
  const fStr = vFindResult(res, '频率');
  const bandStr = vFindResult(res, 'ITU');

  const bands = ['ELF', 'SLF', 'ULF', 'VLF', 'LF', 'MF', 'HF', 'VHF', 'UHF', 'SHF', 'EHF', 'THF'];
  const logF = Math.log10(Math.max(f, 3));
  const idx = clamp(Math.floor(logF - Math.log10(3)), 0, bands.length - 1);
  const bx = 28, bw = 580, segW = bw / bands.length;

  // Sine wave visual whose cycles reflect frequency scale
  const cycles = clamp(1.5 + (logF - 1) * 0.45, 1.5, 6);
  const wavePts = [];
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const x = 44 + t * 548;
    const y = 58 - Math.sin(t * cycles * 2 * Math.PI) * 26;
    wavePts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  const oneLamW = 548 / cycles;

  const bandSvg = bands.map((name, i) => {
    const x = bx + i * segW;
    const active = i === idx;
    return `<g>
      <rect x="${x + 1}" y="126" width="${segW - 2}" height="28" rx="5" fill="${active ? 'var(--accent)' : 'var(--surface-2)'}" stroke="${active ? 'var(--accent)' : 'var(--border)'}" />
      <text x="${x + segW / 2}" y="144" text-anchor="middle" font-family="var(--mono)" font-size="10.5" font-weight="${active ? 700 : 500}" fill="${active ? '#fff' : 'var(--muted)'}">${name}</text>
    </g>`;
  }).join('');

  const body = `
    <line class="chart-grid" x1="44" y1="58" x2="592" y2="58" />
    <polyline class="chart-curve" points="${wavePts.join(' ')}" />
    <!-- Mark 1 wavelength -->
    <line x1="44" y1="22" x2="${(44 + oneLamW).toFixed(1)}" y2="22" stroke="var(--warn)" stroke-width="2" />
    <text class="schematic-value-accent" x="${(44 + oneLamW / 2).toFixed(1)}" y="16" style="fill:var(--warn)">λ = ${vEsc(lamStr)}</text>
    <text class="chart-title" x="28" y="114">ITU 射频频段定位（当前：${vEsc(bandStr)}）</text>
    ${bandSvg}
    <text class="chart-tick" x="28" y="172">3 Hz</text>
    <text class="chart-tick" x="318" y="172" text-anchor="middle">3 MHz · HF/VHF</text>
    <text class="chart-tick" x="608" y="172" text-anchor="end">3 THz</text>
  `;
  vMountSvg(root, {
    title: '电磁频谱与波长示意图',
    width: 636,
    height: 186,
    body,
    metrics: [
      { k: '频率 f', v: fStr },
      { k: '波长 λ', v: lamStr, accent: true },
      { k: '频段', v: bandStr },
    ],
  });
}

/* ---------------------------------------------------------------- 22. Number Conversion (Bit Array) */

function visNumberConversion(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入非负整数。');
  const binRow = res.results.find((r) => r.label.startsWith('二进制'));
  const shiftBinRow = res.results.find((r) => r.label === '移位后的二进制');
  const hexRow = res.results.find((r) => r.label.startsWith('十六进制'));
  const decRow = res.results.find((r) => r.label.startsWith('十进制'));
  if (!binRow) return vMountEmpty(root, '请输入有效数值。');

  const renderBitRow = (title, rawBin, note) => {
    const clean = String(rawBin).replace(/\s+/g, '');
    const paddedLen = Math.max(8, Math.ceil(clean.length / 4) * 4);
    const trimmed = clean.length > 32 ? clean.slice(-32) : clean.padStart(paddedLen, '0');
    const truncated = clean.length > 32;
    const nibbles = [];
    for (let i = 0; i < trimmed.length; i += 4) {
      const bits = trimmed.slice(i, i + 4);
      const hexDigit = parseInt(bits, 2).toString(16).toUpperCase();
      const hiBit = trimmed.length - 1 - i;
      const loBit = hiBit - 3;
      nibbles.push(`<div class="bit-nibble">
        <div class="bit-cells">${bits.split('').map((b) => `<span class="bit-cell${b === '1' ? ' is-on' : ''}">${b}</span>`).join('')}</div>
        <div class="bit-nibble-hex"><span>b${hiBit}..b${loBit}</span><span>0x${hexDigit}</span></div>
      </div>`);
    }
    return `<div>
      <div class="bit-row-title"><span>${vEsc(title)}${truncated ? '（展示低 32 位）' : ''}</span><span>${vEsc(note)}</span></div>
      <div class="bit-groups">${nibbles.join('')}</div>
    </div>`;
  };

  const shift = Number(v.shift) || 0;
  const html = `<div class="visual-frame">
    <div class="bit-board">
      ${renderBitRow('当前数值（按 4 位 Nibble 分组）', binRow.value, `${hexRow?.value || ''} · DEC ${decRow?.value || ''}`)}
      ${shiftBinRow ? renderBitRow(`${v.direction === 'right' ? '右移' : '左移'} ${shift} 位结果`, shiftBinRow.value, vFindResult(res, '移位后的十六进制')) : ''}
    </div>
    ${vMetricsHtml([
      { k: 'DEC', v: decRow?.value },
      { k: 'HEX', v: hexRow?.value, accent: true },
      { k: '有效位宽', v: `${String(binRow.value).replace(/\s+/g, '').length} bit` },
    ])}
  </div>`;
  root.innerHTML = html;
}

/* ---------------------------------------------------------------- 23. Fractions (Ratio Bar & Pie) */

function visFractions(root, v, res) {
  if (res?.error || !res?.results?.length) return vMountEmpty(root, res?.error || res?.message || '请输入小数或分数。');
  const decStr = vFindResult(res, '小数');
  const fracStr = vFindResult(res, '最接近的分数');
  const errStr = vFindResult(res, '误差');
  const val = parseFloat(decStr.replace(/,/g, ''));
  if (!Number.isFinite(val)) return vMountEmpty(root, '请输入有效数值。');
  const whole = Math.trunc(val);
  const part = Math.abs(val - whole);
  const radius = 50;
  const circ = 2 * Math.PI * radius;
  const dash = circ * clamp(part, 0, 1);

  const body = `
    <!-- Fractional donut -->
    <g transform="translate(132, 92)">
      <circle cx="0" cy="0" r="${radius}" fill="none" stroke="var(--surface-2)" stroke-width="14" />
      <circle cx="0" cy="0" r="${radius}" fill="none" stroke="var(--accent)" stroke-width="14" stroke-dasharray="${dash.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90)" stroke-linecap="round" />
      <text class="schematic-value-accent" x="0" y="4" style="font-size:15px">${fmt(part * 100, 3)}%</text>
      <text class="chart-tick" x="0" y="20" text-anchor="middle">小数部分</text>
    </g>

    <!-- Ruler scale 0..1 -->
    <g transform="translate(244, 34)">
      <text class="chart-title" x="0" y="14">分数刻度尺（整数部分：${whole}，小数部分：${fmt(part, 5)}）</text>
      <text class="schematic-value-accent" x="0" y="46" style="text-anchor:start;font-size:20px">${vEsc(fracStr)}</text>
      <rect x="0" y="72" width="356" height="12" rx="6" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="0" y="72" width="${Math.max(4, 356 * part)}" height="12" rx="6" fill="var(--accent)" />
      ${[0, 0.25, 0.5, 0.75, 1].map((p) => {
        const x = 356 * p;
        const lbl = ['0', '1/4', '1/2', '3/4', '1'][Math.round(p * 4)];
        return `<line x1="${x}" y1="88" x2="${x}" y2="96" stroke="var(--border-strong)" /><text class="chart-tick" x="${x}" y="110" text-anchor="middle">${lbl}</text>`;
      }).join('')}
      <text class="chart-tick" x="0" y="136">近似误差：${vEsc(errStr)}</text>
    </g>
  `;
  vMountSvg(root, {
    title: '小数与分数比例可视化',
    width: 636,
    height: 184,
    body,
    metrics: [
      { k: '分数', v: fracStr, accent: true },
      { k: '小数', v: decStr },
      { k: '误差', v: errStr },
    ],
  });
}

/* ---------------------------------------------------------------- Converter Visuals (10 tools) */

function visLogScale(root, { title, baseValue, minExp, maxExp, anchors, displayText, subLabel, metrics, unitSuffix = '' }) {
  if (!isNum(baseValue)) return vMountEmpty(root, '请输入有效数值以查看可视化标尺。');
  const abs = Math.abs(baseValue);
  const sign = baseValue < 0 ? '负值（按绝对值定位）' : '';
  const logV = abs > 0 ? Math.log10(abs) : minExp;
  const pct = clamp((logV - minExp) / (maxExp - minExp), 0, 1);
  const gx = 36, gw = 564, yBar = 88;
  const px = gx + gw * pct;

  const anchorSvg = anchors.map((a) => {
    const ap = clamp((Math.log10(a.val) - minExp) / (maxExp - minExp), 0, 1);
    const ax = gx + gw * ap;
    return `<g>
      <line x1="${ax}" y1="${yBar - 8}" x2="${ax}" y2="${yBar + 16}" stroke="var(--border-strong)" stroke-width="1.2" />
      <text class="chart-tick" x="${ax}" y="${yBar + 32}" text-anchor="middle">${vEsc(a.label)}</text>
      ${a.note ? `<text class="chart-tick" x="${ax}" y="${yBar + 46}" text-anchor="middle" opacity="0.72">${vEsc(a.note)}</text>` : ''}
    </g>`;
  }).join('');

  const body = `
    <text class="chart-title" x="${gx}" y="28">${vEsc(title)}${sign ? ` · ${sign}` : ''}</text>
    <text class="schematic-value-accent" x="${gx + gw}" y="28" style="text-anchor:end;font-size:15px">${vEsc(displayText)}</text>
    <rect x="${gx}" y="${yBar}" width="${gw}" height="10" rx="5" fill="var(--surface-2)" stroke="var(--border)" />
    <rect x="${gx}" y="${yBar}" width="${Math.max(6, gw * pct)}" height="10" rx="5" fill="var(--accent)" />
    ${anchorSvg}
    <circle cx="${px}" cy="${yBar + 5}" r="7" fill="var(--surface)" stroke="var(--accent)" stroke-width="3" />
    ${vPill(clamp(px, gx + 54, gx + gw - 54), yBar - 26, `${displayText}${unitSuffix}`, true, 130)}
    ${subLabel ? `<text class="chart-tick" x="${gx}" y="164">${vEsc(subLabel)}</text>` : ''}
  `;
  vMountSvg(root, {
    title,
    width: 636,
    height: 176,
    body,
    metrics,
  });
}

function visTemperature(root, payload) {
  const k = payload.base;
  if (!isNum(k)) return vMountEmpty(root, '请输入有效温度值。');
  const c = k - 273.15;
  const f = c * 9 / 5 + 32;
  // Scale: -50°C .. 150°C clamped cleanly
  const pct = clamp((c - -50) / 200, 0, 1);
  const fillCol = c <= 0 ? 'var(--cyan)' : c >= 60 ? 'var(--danger)' : c >= 35 ? 'var(--warn)' : 'var(--accent)';
  const gx = 68, gw = 500, yBar = 82;
  const px = gx + gw * pct;
  const marks = [
    { c: -40, lbl: '−40°C', note: '工业低温' },
    { c: 0, lbl: '0°C', note: '冰点' },
    { c: 25, lbl: '25°C', note: '常温' },
    { c: 85, lbl: '85°C', note: '芯片温限' },
    { c: 100, lbl: '100°C', note: '沸点' },
    { c: 125, lbl: '125°C', note: '车规高温' },
  ];

  const body = `
    <!-- Thermometer bulb + bar -->
    <circle cx="${gx - 12}" cy="${yBar + 7}" r="18" fill="${fillCol}" opacity="0.18" stroke="${fillCol}" stroke-width="2" />
    <circle cx="${gx - 12}" cy="${yBar + 7}" r="9" fill="${fillCol}" />
    <rect x="${gx}" y="${yBar}" width="${gw}" height="14" rx="7" fill="var(--surface-2)" stroke="var(--border-strong)" />
    <rect x="${gx}" y="${yBar}" width="${Math.max(8, gw * pct)}" height="14" rx="7" fill="${fillCol}" />
    ${marks.map((m) => {
      const mp = (m.c + 50) / 200;
      const mx = gx + gw * mp;
      return `<line x1="${mx}" y1="${yBar + 16}" x2="${mx}" y2="${yBar + 24}" stroke="var(--border-strong)" />
        <text class="chart-tick" x="${mx}" y="${yBar + 38}" text-anchor="middle">${m.lbl}</text>
        <text class="chart-tick" x="${mx}" y="${yBar + 52}" text-anchor="middle" opacity="0.72">${m.note}</text>`;
    }).join('')}
    <circle cx="${px}" cy="${yBar + 7}" r="7.5" fill="var(--surface)" stroke="${fillCol}" stroke-width="3" />
    ${vPill(clamp(px, gx + 54, gx + gw - 54), yBar - 28, `${fmt(c, 4)} °C`, true, 120)}
    <text class="chart-tick" x="${gx}" y="24">摄氏 / 华氏 / 开尔文温度刻度</text>
    <text class="schematic-value" x="${gx + gw}" y="24" style="text-anchor:end">${fmt(f, 4)} °F · ${fmt(k, 4)} K</text>
  `;
  vMountSvg(root, {
    title: '双刻度温度计',
    width: 636,
    height: 162,
    body,
    metrics: [
      { k: '摄氏', v: `${fmt(c, 4)} °C`, accent: true },
      { k: '华氏', v: `${fmt(f, 4)} °F` },
      { k: '开尔文', v: `${fmt(k, 4)} K` },
    ],
  });
}

function visDbmWatts(root, payload) {
  const w = payload.base;
  if (!isNum(w) || w <= 0) return vMountEmpty(root, '射频功率需大于 0 W（或任意 dBm 数值）。');
  const dbm = 10 * Math.log10(w * 1000);
  const pct = clamp((dbm + 60) / 110, 0, 1); // -60 .. +50 dBm
  const gx = 36, gw = 564, yBar = 84;
  const px = gx + gw * pct;
  const marks = [
    { d: -60, l: '-60', n: '1nW 接收' },
    { d: -30, l: '-30', n: '1µW' },
    { d: 0, l: '0 dBm', n: '1mW 蓝牙' },
    { d: 20, l: '+20', n: '100mW WiFi' },
    { d: 30, l: '+30', n: '1W 功放' },
    { d: 43, l: '+43', n: '20W 基站' },
  ];

  const body = `
    <text class="chart-title" x="${gx}" y="24">射频功率刻度（−60 dBm ~ +50 dBm）</text>
    <text class="schematic-value-accent" x="${gx + gw}" y="24" style="text-anchor:end">${vEsc(engineer(w, POWER_UNITS, 4))}</text>
    <rect x="${gx}" y="${yBar}" width="${gw}" height="10" rx="5" fill="var(--surface-2)" stroke="var(--border)" />
    <rect x="${gx}" y="${yBar}" width="${Math.max(6, gw * pct)}" height="10" rx="5" fill="var(--accent)" />
    ${marks.map((m) => {
      const mx = gx + gw * ((m.d + 60) / 110);
      return `<line x1="${mx}" y1="${yBar - 6}" x2="${mx}" y2="${yBar + 16}" stroke="var(--border-strong)" />
        <text class="chart-tick" x="${mx}" y="${yBar + 31}" text-anchor="middle">${m.l}</text>
        <text class="chart-tick" x="${mx}" y="${yBar + 45}" text-anchor="middle" opacity="0.72">${m.n}</text>`;
    }).join('')}
    <circle cx="${px}" cy="${yBar + 5}" r="7" fill="var(--surface)" stroke="var(--accent)" stroke-width="3" />
    ${vPill(clamp(px, gx + 54, gx + gw - 54), yBar - 26, `${fmt(dbm, 4)} dBm`, true, 128)}
  `;
  vMountSvg(root, {
    title: '射频功率 dBm 对数标尺',
    width: 636,
    height: 158,
    body,
    metrics: [
      { k: 'dBm', v: `${fmt(dbm, 4)} dBm`, accent: true },
      { k: '功率', v: engineer(w, POWER_UNITS, 4) },
      { k: 'dBW', v: `${fmt(dbm - 30, 4)} dBW` },
    ],
  });
}

function visPressure(root, payload) {
  const pa = payload.base;
  if (!isNum(pa) || pa < 0) return vMountEmpty(root, '请输入非负压力值。');
  const bar = pa / 1e5;
  const psi = pa / 6894.757;
  // Dial gauge (log angle from 100 Pa to 10 MPa) + log scale
  const pct = pa > 0 ? clamp((Math.log10(pa) - 2) / 5, 0, 1) : 0;
  const angleDeg = -135 + pct * 270;
  const rad = (angleDeg - 90) * Math.PI / 180;
  const cx = 112, cy = 104, r = 64;
  const nx = cx + Math.cos(rad) * 48;
  const ny = cy + Math.sin(rad) * 48;

  const body = `
    <!-- Pressure dial -->
    <g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="var(--surface)" stroke="var(--border-strong)" stroke-width="2" />
      <path d="M ${cx - 46} ${cy + 46} A ${r - 8} ${r - 8} 0 1 1 ${cx + 46} ${cy + 46}" fill="none" stroke="var(--border)" stroke-width="7" stroke-linecap="round" />
      <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
      <circle cx="${cx}" cy="${cy}" r="5.5" fill="var(--accent)" />
      <text class="schematic-value-accent" x="${cx}" y="${cy + 36}" style="font-size:12px">${fmt(bar, 4)} bar</text>
      <text class="chart-tick" x="${cx}" y="${cy + 52}" text-anchor="middle">${fmt(psi, 3)} psi</text>
    </g>
    <!-- Right log reference bar -->
    <g transform="translate(216, 26)">
      <text class="chart-title" x="0" y="14">压强量级参考（Pa 对数标尺）</text>
      <rect x="0" y="54" width="388" height="10" rx="5" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="0" y="54" width="${Math.max(6, 388 * pct)}" height="10" rx="5" fill="var(--accent)" />
      <circle cx="${Math.max(6, 388 * pct)}" cy="59" r="6.5" fill="var(--surface)" stroke="var(--accent)" stroke-width="2.6" />
      ${[
        [0, '100Pa', '微风'],
        [0.4, '10kPa', '0.1bar'],
        [0.6, '1atm', '标准大气'],
        [0.72, '4bar', '胎压/气动'],
        [1, '10MPa', '液压'],
      ].map(([p, l, n]) => `<text class="chart-tick" x="${388 * p}" y="86" text-anchor="middle">${l}</text>
        <text class="chart-tick" x="${388 * p}" y="100" text-anchor="middle" opacity="0.7">${n}</text>`).join('')}
      <text class="chart-tick" x="0" y="132">1 atm = 101.325 kPa = 14.696 psi = 760 mmHg</text>
    </g>
  `;
  vMountSvg(root, {
    title: '压力表盘与量级参考',
    width: 636,
    height: 184,
    body,
    metrics: [
      { k: 'bar', v: `${fmt(bar, 4)} bar`, accent: true },
      { k: 'psi', v: `${fmt(psi, 4)} psi` },
      { k: 'atm', v: `${fmt(pa / 101325, 4)} atm` },
    ],
  });
}

function visForce(root, payload) {
  const nVal = payload.base;
  if (!isNum(nVal)) return vMountEmpty(root, '请输入有效力值。');
  const absN = Math.abs(nVal);
  const pct = absN > 0 ? clamp((Math.log10(absN) + 2) / 6, 0, 1) : 0; // 0.01N .. 10000N
  const arrowLen = 40 + pct * 190;
  const body = `
    <!-- Force vector illustration -->
    <g transform="translate(34, 24)">
      <text class="chart-title" x="0" y="14">力学矢量示意</text>
      <rect x="0" y="34" width="54" height="54" rx="10" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.8" />
      <text class="schematic-label" x="27" y="66">m</text>
      <line x1="60" y1="61" x2="${(60 + arrowLen).toFixed(1)}" y2="61" stroke="var(--accent)" stroke-width="4" stroke-linecap="round" />
      <polygon points="${(60 + arrowLen + 12).toFixed(1)},61 ${(60 + arrowLen - 2).toFixed(1)},52 ${(60 + arrowLen - 2).toFixed(1)},70" fill="var(--accent)" />
      <text class="schematic-value-accent" x="${(60 + arrowLen / 2).toFixed(1)}" y="46">F = ${fmt(nVal, 4)} N</text>
    </g>
    <!-- Scale -->
    <g transform="translate(34, 128)">
      <rect x="0" y="0" width="568" height="8" rx="4" fill="var(--surface-2)" stroke="var(--border)" />
      <rect x="0" y="0" width="${Math.max(6, 568 * pct)}" height="8" rx="4" fill="var(--accent)" />
      ${[
        [0, '0.01N'],
        [0.33, '1N (≈100g)'],
        [0.5, '9.8N (1kgf)'],
        [0.75, '300N'],
        [1, '10kN'],
      ].map(([p, l]) => `<text class="chart-tick" x="${568 * p}" y="24" text-anchor="middle">${l}</text>`).join('')}
    </g>
  `;
  vMountSvg(root, {
    title: '力学矢量与量级标尺',
    width: 636,
    height: 170,
    body,
    metrics: [
      { k: '牛顿', v: `${fmt(nVal, 4)} N`, accent: true },
      { k: '千克力', v: `${fmt(nVal / 9.80665, 4)} kgf` },
      { k: '磅力', v: `${fmt(nVal / 4.4482216, 4)} lbf` },
    ],
  });
}

/* ---------------------------------------------------------------- Public Dispatchers */

export function renderToolVisual(tool, root, values, result) {
  if (!tool || !root) return;
  switch (tool.id) {
    case 'ohms-law': return visOhmsLaw(root, values, result);
    case 'voltage-divider': return visVoltageDivider(root, values, result);
    case 'parallel-series-resistor': return visResistorNetwork(root, values, result);
    case 'series-parallel-capacitor': return visCapacitorNetwork(root, values, result);
    case 'current-divider': return visCurrentDivider(root, values, result);
    case 'led-series-resistor': return visLedResistor(root, values, result);
    case 'low-high-pass-filter': return visFilter(root, values, result);
    case '555-timer': return vis555Timer(root, values, result);
    case 'time-constant': return visTimeConstant(root, values, result);
    case 'capacitor-safety-discharge': return visDischarge(root, values, result);
    case 'attenuator': return visAttenuator(root, values, result);
    case 'reactance': return visReactance(root, values, result);
    case 'three-phase': return visThreePhase(root, values, result);
    case 'battery-life': return visBatteryLife(root, values, result);
    case 'resistor-color-code': return visResistorColor(root, values, result);
    case 'smd-resistor-code': return visSmdResistor(root, values, result);
    case 'smd-capacitor-code': return visSmdCapacitor(root, values, result);
    case 'pcb-trace-width': return visPcbTraceWidth(root, values, result);
    case 'pcb-trace-impedance': return visPcbImpedance(root, values, result);
    case 'wire-size': return visWireSize(root, values, result);
    case 'frequency-wavelength': return visFrequencyWavelength(root, values, result);
    case 'number-conversion': return visNumberConversion(root, values, result);
    case 'fractions': return visFractions(root, values, result);
    default:
      return vMountEmpty(root, '输入参数即可查看实时可视化。');
  }
}

export function renderConverterVisual(tool, root, payload) {
  if (!tool || !root) return;
  if (!payload || !isNum(payload.base)) {
    return vMountEmpty(root, '请输入有效数值以查看可视化效果图。');
  }
  const { base, raw, unit } = payload;
  switch (tool.id) {
    case 'temperature':
      return visTemperature(root, payload);
    case 'dbm-watts':
      return visDbmWatts(root, payload);
    case 'pressure':
      return visPressure(root, payload);
    case 'force':
      return visForce(root, payload);
    case 'capacitance': {
      const pf = base * 1e12;
      let codeNote = '';
      if (pf >= 10 && pf < 1e9) {
        const exp = Math.floor(Math.log10(pf)) - 1;
        const sig = Math.round(pf / (10 ** exp));
        if (sig >= 10 && sig <= 99 && exp >= 0 && exp <= 9) codeNote = `对应常见三位标注约：${sig}${exp}`;
      }
      return visLogScale(root, {
        title: '电容数量级对数标尺（pF → F）',
        baseValue: base,
        minExp: -12,
        maxExp: 0,
        displayText: engineer(base, CAP_UNITS, 4),
        subLabel: codeNote || '常见去耦电容：100 nF (104) / 10 µF (106)',
        anchors: [
          { val: 1e-12, label: '1pF', note: '高频' },
          { val: 1e-9, label: '1nF', note: '滤波' },
          { val: 1e-7, label: '100nF', note: '104去耦' },
          { val: 1e-5, label: '10µF', note: '储能' },
          { val: 1e-3, label: '1mF', note: '电解' },
          { val: 1, label: '1F', note: '超级电容' },
        ],
        metrics: [
          { k: '当前输入', v: `${fmt(raw, 4)} ${unit.label}` },
          { k: '工程读数', v: engineer(base, CAP_UNITS, 4), accent: true },
        ],
      });
    }
    case 'inductance':
      return visLogScale(root, {
        title: '电感数量级对数标尺（pH → H）',
        baseValue: base,
        minExp: -11,
        maxExp: 0,
        displayText: engineer(base, IND_UNITS, 4),
        subLabel: '射频匹配常用 nH，DC-DC 电源常用 µH，工频滤波常用 mH',
        anchors: [
          { val: 1e-10, label: '100pH', note: '寄生' },
          { val: 1e-8, label: '10nH', note: '射频' },
          { val: 1e-5, label: '10µH', note: 'DC-DC' },
          { val: 1e-3, label: '1mH', note: '扼流' },
          { val: 1, label: '1H', note: '工频' },
        ],
        metrics: [
          { k: '当前输入', v: `${fmt(raw, 4)} ${unit.label}` },
          { k: '工程读数', v: engineer(base, IND_UNITS, 4), accent: true },
        ],
      });
    case 'length':
      return visLogScale(root, {
        title: '工程长度对数参考尺（µm → km）',
        baseValue: base,
        minExp: -6,
        maxExp: 3,
        displayText: `${fmt(base * 1000, 4)} mm`,
        subLabel: `折合 ${fmt(base / 2.54e-5, 4)} mil · ${fmt(base / 0.0254, 4)} in`,
        anchors: [
          { val: 2.54e-5, label: '1 mil', note: '25.4µm' },
          { val: 1.6e-3, label: '1.6mm', note: 'PCB板厚' },
          { val: 0.0254, label: '1 in', note: '25.4mm' },
          { val: 1, label: '1 m', note: '米' },
          { val: 1000, label: '1 km', note: '千米' },
        ],
        metrics: [
          { k: '毫米', v: `${fmt(base * 1000, 4)} mm`, accent: true },
          { k: '密耳', v: `${fmt(base / 2.54e-5, 4)} mil` },
          { k: '英寸', v: `${fmt(base / 0.0254, 4)} in` },
        ],
      });
    case 'weight':
      return visLogScale(root, {
        title: '质量对数参考尺（mg → t）',
        baseValue: base,
        minExp: -6,
        maxExp: 3,
        displayText: base >= 1 ? `${fmt(base, 4)} kg` : `${fmt(base * 1000, 4)} g`,
        subLabel: `折合 ${fmt(base / 0.45359237, 4)} lb · ${fmt(base / 0.028349523, 4)} oz`,
        anchors: [
          { val: 1e-6, label: '1mg', note: '贴片件' },
          { val: 1e-3, label: '1g', note: '模块' },
          { val: 0.02835, label: '1oz', note: '盎司' },
          { val: 1, label: '1kg', note: '千克' },
          { val: 1000, label: '1t', note: '吨' },
        ],
        metrics: [
          { k: '千克', v: `${fmt(base, 4)} kg`, accent: true },
          { k: '磅', v: `${fmt(base / 0.45359237, 4)} lb` },
        ],
      });
    case 'volume':
      return visLogScale(root, {
        title: '容量对数参考尺（mL → m³）',
        baseValue: base,
        minExp: -3,
        maxExp: 3,
        displayText: base >= 1 ? `${fmt(base, 4)} L` : `${fmt(base * 1000, 4)} mL`,
        subLabel: `折合 ${fmt(base / 3.785411784, 4)} 美制加仑 · ${fmt(base / 1000, 5)} m³`,
        anchors: [
          { val: 0.001, label: '1mL', note: 'cm³' },
          { val: 0.25, label: '250mL', note: '水杯' },
          { val: 1, label: '1L', note: '升' },
          { val: 3.785, label: '1gal', note: '美加仑' },
          { val: 1000, label: '1m³', note: '立方米' },
        ],
        metrics: [
          { k: '升', v: `${fmt(base, 4)} L`, accent: true },
          { k: '毫升', v: `${fmt(base * 1000, 4)} mL` },
        ],
      });
    case 'energy':
      return visLogScale(root, {
        title: '能量对数参考尺（mJ → MJ）',
        baseValue: base,
        minExp: -3,
        maxExp: 7,
        displayText: base >= 3600 ? `${fmt(base / 3600, 4)} Wh` : `${fmt(base, 4)} J`,
        subLabel: `折合 ${fmt(base / 3600, 5)} Wh · ${fmt(base / 4.184, 4)} cal`,
        anchors: [
          { val: 1e-3, label: '1mJ', note: '电容储能' },
          { val: 1, label: '1J', note: '焦耳' },
          { val: 3600, label: '1Wh', note: '电池' },
          { val: 3.6e6, label: '1kWh', note: '1度电' },
        ],
        metrics: [
          { k: '焦耳', v: `${fmt(base, 4)} J`, accent: true },
          { k: '瓦时', v: `${fmt(base / 3600, 4)} Wh` },
          { k: '千瓦时', v: `${fmt(base / 3.6e6, 5)} kWh` },
        ],
      });
    default:
      return vMountEmpty(root, '输入数值即可实时显示换算可视化。');
  }
}
