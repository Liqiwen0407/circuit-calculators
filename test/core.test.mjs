import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  calculators, TOOL_COUNT, CATEGORIES, getCalculator, relatedCalculators, unreferencedTools,
} from '../assets/js/registry.js';
import { VISUAL_META, renderToolVisual, renderConverterVisual } from '../assets/js/visuals.js';
import {
  fmt, engineer, parseNumber, nextE24, OHM_UNITS, CAP_UNITS, AMP_UNITS, POWER_UNITS,
  VOLT_UNITS, FREQ_UNITS, TIME_UNITS,
} from '../assets/js/lib.js';
import { defaultsFor, run, result, convertToBase, convertFromBase } from './helpers.mjs';

const byId = Object.fromEntries(calculators.map((t) => [t.id, t]));
const F = (id) => byId[id];
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('pages load the classic bundle so file:// opening works', () => {
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const calc = fs.readFileSync(path.join(ROOT, 'calculators', 'ohms-law.html'), 'utf8');
  assert.ok(home.includes('<script src="assets/js/bundle.js"></script>'));
  assert.ok(calc.includes('<script src="../assets/js/bundle.js"></script>'));
  assert.ok(!/type="module"/.test(home + calc), 'module scripts are blocked on file://');
  const bundle = fs.readFileSync(path.join(ROOT, 'assets/js/bundle.js'), 'utf8');
  assert.ok(bundle.includes("'use strict'"));
  assert.ok(!/^\s*(?:import|export)\s/m.test(bundle), 'bundle must remain a classic script');
});

test('simplified UI: no marketing chrome, inline hints, or secondary labels', () => {
  const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(home.includes('<h1 id="catalog-title">全部工具</h1>'));
  assert.ok(!/class="(?:hero|hero-inner|hero-copy|hero-meta|eyebrow|brand-tag|tool-card-desc|tool-card-tag|tool-card-arrow)"/.test(home), 'home still renders marketing chrome');
  assert.ok(!/placeholder=|<kbd>/.test(home), 'home still renders placeholder or keyboard hint');
  assert.ok(!/一眼看懂|电子计算工具箱/.test(home), 'home still renders slogan copy');

  for (const tool of calculators) {
    const html = fs.readFileSync(path.join(ROOT, 'calculators', `${tool.id}.html`), 'utf8');
    assert.ok(!/class="tag(?:-ghost)?"|class="tool-head-meta"|class="field-hint"|class="result-head-title"|class="result-usage"/.test(html), `${tool.id}: removed labels/hints still render`);
    assert.ok(!/placeholder=/.test(html), `${tool.id}: placeholder attribute remains`);
    assert.ok(!/>输入参数<|>实时结果</.test(html), `${tool.id}: panel labels remain`);
    if (tool.kind === 'calc') {
      for (const field of tool.fields) {
        assert.equal('hint' in field, false, `${tool.id}/${field.key} still declares a field hint`);
        assert.equal('placeholder' in field, false, `${tool.id}/${field.key} still declares a placeholder`);
      }
      const res = run(tool);
      for (const row of res.results ?? []) assert.equal('hint' in row, false, `${tool.id}: result hint remains`);
    }
  }
});

test('registry integrity: 33 tools, unique ids, complete metadata', () => {
  assert.equal(TOOL_COUNT, 33);
  assert.equal(new Set(calculators.map((t) => t.id)).size, 33);
  assert.equal(unreferencedTools.length, 0);
  assert.deepEqual(CATEGORIES.map((c) => c.id), ['calculator', 'conversion', 'identification']);
  const counts = {};
  for (const tool of calculators) {
    counts[tool.category] = (counts[tool.category] || 0) + 1;
    assert.match(tool.id, /^[a-z0-9-]+$/);
    assert.ok(tool.title && tool.summary && tool.notes, `${tool.id} missing copy`);
    assert.ok(Number.isFinite(tool.hue), `${tool.id} missing hue`);
    assert.ok(tool.badge, `${tool.id} missing badge`);
    assert.equal(typeof tool.href, 'string');
    assert.equal(relatedCalculators(tool).length, 3);
  }
  assert.deepEqual(counts, { calculator: 16, conversion: 14, identification: 3 });
});

test('every tool has a valid input schema and computes with defaults', () => {
  const allowedTypes = new Set(['number', 'unitNumber', 'segmented', 'select', 'text', 'list', 'color']);
  for (const tool of calculators) {
    if (tool.kind === 'convert') {
      assert.ok(Array.isArray(tool.units) && tool.units.length >= 2, `${tool.id} has too few units`);
      assert.equal(typeof tool.defaultValue, 'number');
      assert.ok(tool.units.some((u) => u.id === tool.defaultUnit), `${tool.id} defaultUnit missing`);
      for (const u of tool.units) {
        assert.ok(u.label, `${tool.id}/${u.id} has no label`);
        assert.ok(typeof u.toBase === 'function' || Number.isFinite(u.factor), `${tool.id}/${u.id} broken`);
      }
      continue;
    }
    assert.equal(tool.kind, 'calc', `${tool.id} unknown kind`);
    assert.equal(typeof tool.compute, 'function');
    const keys = new Set();
    for (const field of tool.fields) {
      assert.ok(field.key && !keys.has(field.key), `${tool.id} duplicate key ${field.key}`);
      keys.add(field.key);
      assert.ok(allowedTypes.has(field.type), `${tool.id}/${field.key} unsupported type ${field.type}`);
      if (field.type === 'unitNumber' || field.type === 'list') {
        assert.ok(Array.isArray(field.units) && field.units.length, `${tool.id}/${field.key} missing units`);
      }
    }
    const res = run(tool);
    assert.equal(typeof res, 'object', `${tool.id} compute did not return an object`);
    if (res.results) {
      for (const row of res.results) {
        assert.equal(typeof row.label, 'string', `${tool.id} bad result label`);
        assert.ok(row.value !== undefined && row.value !== null, `${tool.id} result "${row.label}" empty`);
      }
      assert.ok(res.results.filter((r) => r.primary).length <= 1, `${tool.id} has multiple primary results`);
    } else {
      assert.ok(res.message || res.error, `${tool.id} returned neither results nor a message`);
    }
  }
});

test('formatting helpers', () => {
  assert.equal(fmt(1234.5678), '1,234.57');
  assert.equal(fmt(0), '0');
  assert.equal(fmt(NaN), '—');
  assert.equal(fmt(1e10), '1×10¹⁰');
  assert.equal(engineer(1500, OHM_UNITS), '1.5 kΩ');
  assert.equal(engineer(0.012, AMP_UNITS), '12 mA');
  assert.equal(engineer(0.144, POWER_UNITS), '144 mW');
  assert.ok(OHM_UNITS.some((u) => u.label === 'mΩ'));
  assert.equal(engineer(0.5, OHM_UNITS), '0.5 Ω', 'new selectable units must not change automatic prefix choice');
  assert.equal(engineer(0, OHM_UNITS), '0 Ω');
  assert.deepEqual(
    F('ohms-law').fields.find((f) => f.key === 'r').units.map((u) => u.label),
    ['µΩ', 'mΩ', 'Ω', 'kΩ', 'MΩ', 'GΩ'],
  );
  assert.equal(parseNumber('4.7k'), 4700);
  assert.equal(parseNumber('1,000'), 1000);
  assert.equal(Number.isNaN(parseNumber('12V')), true);
  assert.equal(nextE24(1410), 1500);
  assert.equal(nextE24(1000), 1000);
});

test('Ohm\'s law: solve missing quantities and flag conflicts', () => {
  const tool = F('ohms-law');
  const res = run(tool);
  assert.equal(result(res, '电流 I').value, engineer(0.012, AMP_UNITS));
  assert.equal(result(res, '电阻 R').value, engineer(1000, OHM_UNITS));
  assert.equal(result(res, '功率 P').value, engineer(0.144, POWER_UNITS));
  assert.equal(res.results.find((r) => r.primary).label, '电流 I');

  const res2 = run(tool, { v: 10, i: 2, r: NaN, p: NaN });
  assert.equal(result(res2, '电阻 R').value, '5 Ω');
  assert.equal(result(res2, '功率 P').value, '20 W');

  const conflict = run(tool, { v: 12, i: 2, r: 5, p: NaN });
  assert.match(conflict.message, /不一致/);
  assert.deepEqual(conflict.usedKeys, ['v', 'i']);
  assert.deepEqual(conflict.ignoredKeys, ['r']);

  const conflictP = run(tool, { v: 12, i: 2, r: NaN, p: 100 });
  assert.match(conflictP.message, /不一致/);
  assert.deepEqual(conflictP.usedKeys, ['v', 'i']);
  assert.deepEqual(conflictP.ignoredKeys, ['p']);

  const conflictAll = run(tool, { v: 12, i: 2, r: 5, p: 100 });
  assert.deepEqual(conflictAll.usedKeys, ['v', 'i']);
  assert.deepEqual(conflictAll.ignoredKeys, ['r', 'p']);
  assert.equal(res.usedKeys, undefined);
});

test('voltage divider: open circuit, load, efficiency', () => {
  const tool = F('voltage-divider');
  const res = run(tool);
  assert.equal(result(res, '输出电压').value, '6 V');
  const loaded = run(tool, { r3: 1000 });
  assert.equal(result(loaded, '带载输出电压').value, '4 V');
  assert.match(result(loaded, '效率').value, /16\.67/);
});

test('resistor and capacitor networks', () => {
  const res = F('parallel-series-resistor');
  assert.equal(result(run(res), '并联总电阻').value, '500 Ω');
  assert.equal(result(run(res, { mode: 'series' }), '串联总电阻').value, '2 kΩ');

  const cap = F('series-parallel-capacitor');
  assert.equal(result(run(cap), '并联总电容').value, '200 nF');
  assert.equal(result(run(cap, { mode: 'series' }), '串联总电容').value, '50 nF');
});

test('filters: RC / RL / LC forward and reverse', () => {
  const tool = F('low-high-pass-filter');
  const rc = run(tool);
  const fc = 1 / (2 * Math.PI * 1000 * 100e-9);
  assert.equal(result(rc, '截止频率').value, engineer(fc, FREQ_UNITS));

  const reverse = run(tool, { c: NaN, f: 1000 });
  assert.equal(result(reverse, '电容 C').value, engineer(1 / (2 * Math.PI * 1000 * 1000), CAP_UNITS));

  const rl = run(tool, { circuit: 'RL', c: NaN, l: 1e-3, f: NaN });
  assert.equal(result(rl, '截止频率').value, engineer(1000 / (2 * Math.PI * 1e-3), FREQ_UNITS));

  const lc = run(tool, { circuit: 'LC', l: 1e-3, c: 1e-7, f: NaN });
  assert.equal(result(lc, '截止频率').value, engineer(1 / (2 * Math.PI * Math.sqrt(1e-10)), FREQ_UNITS));
  assert.equal(result(lc, '特征阻抗').value, engineer(Math.sqrt(1e-3 / 1e-7), OHM_UNITS));

  const conflict = run(tool, { f: 1000 });
  assert.match(conflict.message, /不一致/);
  assert.deepEqual(conflict.usedKeys, ['r', 'c']);
  assert.deepEqual(conflict.ignoredKeys, ['f']);
  assert.equal(rc.usedKeys, undefined);
});

test('555 timer: monostable and astable', () => {
  const tool = F('555-timer');
  const astable = run(tool);
  const period = 0.693 * (10000 + 10000) * 10e-9 + 0.693 * 10000 * 10e-9;
  assert.equal(result(astable, '输出频率').value, engineer(1 / period, FREQ_UNITS));
  assert.equal(result(astable, '高电平时间').value, engineer(0.693 * 20000 * 10e-9, TIME_UNITS));
  assert.match(result(astable, '占空比').value, /66\.67/);

  const mono = run(tool, { mode: 'monostable' });
  assert.equal(result(mono, '输出脉冲宽度').value, engineer(1.1 * 10000 * 10e-9, TIME_UNITS));
});

test('attenuator: pi, bridged-T, reflection and T formulas', () => {
  const tool = F('attenuator');
  const K = Math.pow(10, 6 / 20);
  const pi = run(tool);
  assert.equal(result(pi, 'R1').value, engineer(50 * (K + 1) / (K - 1), OHM_UNITS));
  assert.equal(result(pi, 'R2').value, engineer(50 * (K - 1 / K) / 2, OHM_UNITS));

  const tee = run(tool, { type: 'tee' });
  assert.equal(result(tee, 'R1').value, engineer(50 * (K - 1) / (K + 1), OHM_UNITS));
  assert.equal(result(tee, 'R2').value, engineer(2 * 50 * K / (K * K - 1), OHM_UNITS));

  const bridged = run(tool, { type: 'bridged' });
  assert.equal(result(bridged, 'R1').value, engineer(50 * (K - 1), OHM_UNITS));
  assert.equal(result(bridged, 'R2').value, engineer(50 / (K - 1), OHM_UNITS));

  const reflection = run(tool, { type: 'reflection' });
  assert.equal(result(reflection, 'R1').value, engineer(50 * (K + 1) / (K - 1), OHM_UNITS));
  assert.equal(result(reflection, 'R2').value, engineer(50 * (K - 1) / (K + 1), OHM_UNITS));

  assert.ok(run(tool, { db: 0 }).error);
});

test('battery life and LED series resistor', () => {
  const battery = run(F('battery-life'));
  assert.equal(result(battery, '预计电池续航时间').value, '100 小时');

  const led = run(F('led-series-resistor'));
  assert.equal(result(led, '所需串联电阻').value, '150 Ω');
  assert.equal(result(led, '电阻功耗').value, '60 mW');
  assert.equal(result(led, '最接近的 E24').value, '150 Ω');

  const twoLeds = run(F('led-series-resistor'), { count: 2 });
  assert.equal(result(twoLeds, '所需串联电阻').value, '50 Ω');
  assert.ok(run(F('led-series-resistor'), { vs: 3, count: 2 }).error);
});

test('capacitor safety discharge', () => {
  const tool = F('capacitor-safety-discharge');
  const res = run(tool);
  const expectedT = 1000 * 100e-6 * Math.log(24 / 5);
  assert.equal(result(res, '达到安全电压所需时间').value, engineer(expectedT, TIME_UNITS));
  assert.equal(result(res, '放电电阻').value, '1 kΩ');

  const reverse = run(tool, { mode: 'resistance', r: NaN });
  assert.equal(result(reverse, '所需的放电电阻').value, engineer(1 / (100e-6 * Math.log(24 / 5)), OHM_UNITS));
  assert.ok(run(tool, { v0: 5, vt: 5 }).error);
});

test('current divider: equivalent resistance and branch table', () => {
  const tool = F('current-divider');
  const res = run(tool);
  assert.equal(result(res, '等效并联电阻 R总').value, '500 Ω');
  assert.equal(res.table.rows.length, 2);
  assert.equal(res.table.rows[0][2], '500 mA');
});

test('PCB trace width follows the IPC-2221 fitting formula', () => {
  const tool = F('pcb-trace-width');
  const res = run(tool);
  const areaExt = Math.pow(3 / (0.048 * Math.pow(10, 0.44)), 1 / 0.725);
  const widthMm = (areaExt * 2.54 * 2.54 / 1e6) / 0.0035 * 10;
  assert.equal(result(res, '外层所需走线宽度').value, `${fmt(widthMm, 4)} mm`);
  assert.ok(res.table.rows.length >= 5);
  assert.ok(run(tool, { current: 0 }).error);
});

test('reactance: capacitive and inductive', () => {
  const tool = F('reactance');
  const cap = run(tool);
  assert.equal(result(cap, '容抗 |Xc|').value, engineer(1 / (2 * Math.PI * 1000 * 100e-9), OHM_UNITS));
  assert.equal(result(cap, '容性导纳 |Bc|').value, engineer(2 * Math.PI * 1000 * 100e-9, [{ factor: 1e-6, label: 'µS' }, { factor: 1e-3, label: 'mS' }, { factor: 1, label: 'S' }]));
  const ind = run(tool, { kind: 'inductor' });
  assert.equal(result(ind, '感抗 |XL|').value, engineer(2 * Math.PI * 1000 * 0.01, OHM_UNITS));
});

test('three-phase power: balances S, P, Q and phase quantities', () => {
  const tool = F('three-phase');
  const res = run(tool);
  const S = Math.sqrt(3) * 400 * 10;
  const Q = Math.sqrt(S * S - 6000 * 6000);
  assert.equal(result(res, '视在功率 S').value, engineer(S, [{ factor: 1, label: 'VA' }, { factor: 1e3, label: 'kVA' }, { factor: 1e6, label: 'MVA' }]));
  assert.match(result(res, '无功功率 Q').value, /3\.4641 kvar/);
  assert.equal(result(res, '相电压 V_ph').value, '400 V');
  assert.equal(result(res, '相电流 I_ph').value, engineer(10 / Math.sqrt(3), AMP_UNITS));
  assert.match(result(res, '功率因数').value, /0\.86603/);

  const noPF = run(tool, { p: NaN });
  assert.match(noPF.message, /再输入有功功率/);
  assert.ok(run(tool, { p: 10000 }).error);
});

test('RC time constant and stored energy', () => {
  const res = run(F('time-constant'));
  assert.equal(result(res, '时间常数').value, '1 s');
  assert.equal(result(res, '电容储能').value, '1.25 mJ');
});

test('PCB trace impedance: microstrip, stripline, coupled and width solve', () => {
  const tool = F('pcb-trace-impedance');
  const micro = run(tool);
  const z0 = (87 / Math.sqrt(4.4 + 1.41)) * Math.log((5.98 * 0.2) / (0.8 * 0.25 + 0.035));
  assert.equal(result(micro, '特性阻抗 Z0').value, engineer(z0, OHM_UNITS));

  const strip = run(tool, { type: 'stripline' });
  const zs = (60 / Math.sqrt(4.4)) * Math.log((1.9 * (2 * 0.2 + 0.035)) / (0.8 * 0.25 + 0.035));
  assert.equal(result(strip, '特性阻抗 Z0').value, engineer(zs, OHM_UNITS));

  const edge = run(tool, { type: 'edge-microstrip' });
  assert.ok(result(edge, '差分阻抗 Zd'));
  assert.ok(result(edge, '差分阻抗 Zd').value.endsWith('Ω'));

  const asym = run(tool, { type: 'asym-stripline' });
  assert.ok(result(asym, '特性阻抗 Z0'));

  const width = run(tool, { mode: 'w', w: NaN, zTarget: 50 });
  assert.equal(width.results.find((r) => r.primary).label, '所需走线宽度 w');
  const w = parseFloat(width.results.find((r) => r.primary).value);
  assert.ok(w > 0.05 && w < 1, `solved width ${w} not plausible`);
  const actual = result(width, '实际特性阻抗 Z0').value;
  assert.match(actual, /Ω/);
});

test('resistor colour code: 4/5/6 band', () => {
  const tool = F('resistor-color-code');
  const four = run(tool);
  assert.equal(result(four, '电阻值').value, '1 kΩ');
  assert.equal(result(four, '公差').value, '±5%');
  const five = run(tool, { bands: '5', b3: 'black' });
  assert.equal(result(five, '电阻值').value, '10 kΩ');
  assert.ok(result(five, '电阻值').value);
  const six = run(tool, { bands: '6', b3: 'black' });
  assert.equal(result(six, '温度系数').value, '100 ppm/K');
});

test('SMD resistor code: 3-digit, 4-digit, EIA-96 and R notation', () => {
  const tool = F('smd-resistor-code');
  assert.equal(result(run(tool), '电阻值').value, '10 kΩ');
  assert.equal(result(run(tool, { format: '4', code: '1001' }), '电阻值').value, '1 kΩ');
  assert.equal(result(run(tool, { format: 'e96', code: '01C' }), '电阻值').value, '10 kΩ');
  assert.equal(result(run(tool, { format: '3', code: '4R7' }), '电阻值').value, '4.7 Ω');
  assert.ok(run(tool, { format: '3', code: '12' }).error);
  assert.ok(run(tool, { format: 'e96', code: '01Q' }).error);
});

test('SMD capacitor code: EIA 3/4-digit, EIA-198 and tolerance letters', () => {
  const tool = F('smd-capacitor-code');
  assert.equal(result(run(tool), '电容值').value, '100 nF');
  assert.equal(result(run(tool, { format: '4', code: '1001' }), '电容值').value, '1 nF');
  assert.equal(result(run(tool, { format: '3', code: '4R7' }), '电容值').value, '4.7 pF');
  assert.equal(result(run(tool, { format: 'e198', code: 'A1' }), '电容值').value, '10 pF');
  assert.equal(result(run(tool, { format: 'e198', code: 'Z9' }), '电容值').value, engineer(9.1 * 0.1 * 1e-12, CAP_UNITS));
  const tol = run(tool, { code: '104K' });
  assert.equal(result(tol, '公差').value, '±10%');
  assert.ok(run(tool, { code: '9999' }).error);
});

test('frequency / wavelength and ITU band', () => {
  const tool = F('frequency-wavelength');
  const res = run(tool);
  assert.equal(result(res, '波长 λ').value, engineer(299792458 / 100e6, [{ factor: 1e-3, label: 'mm' }, { factor: 1, label: 'm' }, { factor: 1e3, label: 'km' }]));
  assert.equal(result(res, 'ITU 频段').value, 'VHF 甚高频');
  const reverse = run(tool, { f: NaN, lambda: 1 });
  assert.equal(result(reverse, '频率 f').value, engineer(299792458, FREQ_UNITS));

  const conflict = run(tool, { lambda: 5 });
  assert.match(conflict.message, /不一致/);
  assert.deepEqual(conflict.usedKeys, ['f']);
  assert.deepEqual(conflict.ignoredKeys, ['lambda']);
});

test('decimal / fraction conversion both directions', () => {
  const tool = F('fractions');
  assert.equal(result(run(tool), '最接近的分数').value, '3/8');
  assert.equal(result(run(tool, { decimal: 1.6 }), '最接近的分数').value, '1 3/5');
  const reverse = run(tool, { decimal: NaN, fraction: '3/8' });
  assert.equal(result(reverse, '小数').value, '0.375');
  assert.equal(result(run(tool, { decimal: 0.3333, maxDen: '16' }), '最接近的分数').value, '1/3');
  assert.ok(run(tool, { decimal: NaN, fraction: '3/0' }).error || run(tool, { decimal: NaN, fraction: 'abc' }).error);
});

test('number base conversion and bit shifts', () => {
  const tool = F('number-conversion');
  const res = run(tool);
  assert.equal(result(res, '十六进制').value, '0xFF');
  assert.equal(result(res, '二进制').value, '1111 1111');
  assert.equal(res.results.find((r) => r.primary).label, '二进制');
  const hexInput = run(tool, { dec: '', hex: 'FF', shift: 0 });
  assert.equal(result(hexInput, '十进制').value, '255');
  const left = run(tool, { shift: 4, direction: 'left' });
  assert.equal(result(left, '左移 4 位后的十进制').value, '4080');
  const right = run(tool, { shift: 4, direction: 'right' });
  assert.equal(result(right, '右移 4 位后的十进制').value, '15');
  assert.ok(run(tool, { dec: '12x', hex: '', oct: '', bin: '' }).error);
});

test('AWG wire size', () => {
  const tool = F('wire-size');
  const res = run(tool);
  const dIn = 0.005 * Math.pow(92, (36 - 24) / 39);
  const dMm = dIn * 25.4;
  assert.equal(result(res, '直径').value, `${fmt(dMm, 4)} mm`);
  assert.equal(result(res, '圆密耳面积').value, `${fmt(Math.pow(dIn * 1000, 2), 1)} CMA`);
  const dia = run(tool, { mode: 'diameter', diameter: 0.5 });
  assert.equal(result(dia, 'AWG（取整）').value, '24');
  const area = run(tool, { mode: 'area', area: 0.2 });
  assert.match(result(area, 'AWG（取整）').value, /\d/);
  assert.ok(run(tool, { awg: 50 }).error);
});

test('unit converters: units and round trips', () => {
  const cap = F('capacitance');
  const base = convertToBase(cap, 1, 'uF');
  assert.equal(base, 1e-6);
  assert.ok(Math.abs(convertFromBase(cap, base, 'nF') - 1000) < 1e-9);
  assert.ok(Math.abs(convertFromBase(cap, base, 'pF') - 1e6) < 1e-6);

  const len = F('length');
  assert.ok(Math.abs(convertFromBase(len, convertToBase(len, 1, 'm'), 'ft') - 3.280839895013123) < 1e-9);

  const temp = F('temperature');
  assert.equal(convertToBase(temp, 25, 'C'), 298.15);
  assert.equal(convertToBase(temp, 77, 'F'), 298.15);
  assert.ok(Math.abs(convertFromBase(temp, 298.15, 'C') - 25) < 1e-9);

  const dbm = F('dbm-watts');
  assert.ok(Math.abs(convertToBase(dbm, 0, 'dbm') - 0.001) < 1e-12);
  assert.ok(Math.abs(convertFromBase(dbm, 0.001, 'dbw') - -30) < 1e-9);
  assert.ok(Math.abs(convertFromBase(dbm, 1, 'dbm') - 30) < 1e-9);
});

test('all converters produce finite numbers for their defaults', () => {
  for (const tool of calculators.filter((t) => t.kind === 'convert')) {
    const base = convertToBase(tool, tool.defaultValue, tool.defaultUnit);
    assert.ok(Number.isFinite(base), `${tool.id} base not finite`);
    for (const unit of tool.units) {
      const v = convertFromBase(tool, base, unit.id);
      assert.ok(Number.isFinite(v) || Math.abs(v) === Infinity, `${tool.id}/${unit.id} not finite`);
    }
  }
});

test('getCalculator and related tools work', () => {
  const tool = getCalculator('ohms-law');
  assert.ok(tool);
  assert.equal(tool.categoryLabel, '电路计算');
  const rel = relatedCalculators(tool);
  assert.equal(rel.length, 3);
  assert.ok(rel.every((r) => r.id !== tool.id));
  assert.equal(getCalculator('missing'), undefined);
});

test('all 33 tools render clean visuals in default and alternate modes', () => {
  for (const tool of calculators) {
    assert.ok(VISUAL_META[tool.id], `${tool.id} missing VISUAL_META`);
    const html = fs.readFileSync(path.join(ROOT, 'calculators', `${tool.id}.html`), 'utf8');
    assert.ok(html.includes('id="tool-diagram"'), `${tool.id} HTML missing #tool-diagram`);

    const root = { innerHTML: '' };
    if (tool.kind === 'convert') {
      const unit = tool.units.find((u) => u.id === tool.defaultUnit);
      const base = convertToBase(tool, tool.defaultValue, tool.defaultUnit);
      const rows = tool.units.map((u) => ({
        unit: u, value: convertFromBase(tool, base, u.id), source: u.id === unit.id,
      }));
      renderConverterVisual(tool, root, { raw: tool.defaultValue, unit, base, rows });
    } else {
      const vals = defaultsFor(tool);
      const res = run(tool);
      renderToolVisual(tool, root, vals, res);
    }
    assert.ok(root.innerHTML && !root.innerHTML.includes('diagram-empty'), `${tool.id} rendered empty visual`);
    assert.ok(!/\bNaN\b|\bundefined\b/.test(root.innerHTML), `${tool.id} visual contains NaN/undefined`);
  }

  const variants = [
    ['parallel-series-resistor', { mode: 'series' }],
    ['series-parallel-capacitor', { mode: 'series' }],
    ['voltage-divider', { r3: 1000 }],
    ['low-high-pass-filter', { pass: 'high', circuit: 'RL', l: 1e-3 }],
    ['low-high-pass-filter', { pass: 'low', circuit: 'LC', l: 1e-3, c: 1e-7 }],
    ['555-timer', { mode: 'monostable' }],
    ['attenuator', { type: 'tee' }],
    ['attenuator', { type: 'bridged' }],
    ['attenuator', { type: 'reflection' }],
    ['capacitor-safety-discharge', { mode: 'resistance', r: NaN }],
    ['reactance', { kind: 'inductor', l: 0.01 }],
    ['three-phase', { connection: 'star' }],
    ['resistor-color-code', { bands: '5', b3: 'black' }],
    ['resistor-color-code', { bands: '6', b3: 'black' }],
    ['number-conversion', { shift: 4, direction: 'left' }],
    ['pcb-trace-impedance', { type: 'embedded-microstrip' }],
    ['pcb-trace-impedance', { type: 'edge-microstrip' }],
    ['pcb-trace-impedance', { type: 'stripline' }],
    ['pcb-trace-impedance', { type: 'asym-stripline' }],
    ['pcb-trace-impedance', { type: 'broadside-stripline' }],
    ['pcb-trace-impedance', { type: 'edge-stripline' }],
  ];
  for (const [id, ov] of variants) {
    const tool = F(id);
    const vals = { ...defaultsFor(tool), ...ov };
    const res = run(tool, ov);
    const root = { innerHTML: '' };
    renderToolVisual(tool, root, vals, res);
    assert.ok(root.innerHTML && !root.innerHTML.includes('diagram-empty'), `${id} variant rendered empty visual`);
    assert.ok(!/\bNaN\b|\bundefined\b/.test(root.innerHTML), `${id} variant visual contains NaN/undefined`);
  }
});
