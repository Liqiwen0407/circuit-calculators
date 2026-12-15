import { CAP_UNITS, IND_UNITS } from '../lib.js';

/**
 * Unit-conversion tools. Each one exposes the same list of units to the UI, and the
 * UI shows the typed value in every unit at once.
 */

const factorUnits = (pairs) => pairs.map(([id, label, factor]) => ({ id, label, factor }));

export const convertTools = [
  {
    id: 'capacitance',
    title: '电容换算',
    category: 'conversion',
    hue: 168,
    badge: 'µF',
    summary: '在法拉、毫法、微法、纳法、皮法之间自由换算，并速查电容器上的三位数字标注。',
    keywords: ['电容', '法拉', '微法', '纳法', '皮法', '电容代码', '104', 'capacitance'],
    kind: 'convert',
    units: CAP_UNITS.map((u) => ({
      id: u.label.replace('µ', 'u'),
      label: u.label,
      factor: u.factor,
    })),
    defaultValue: 1,
    defaultUnit: 'uF',
    notes: `
      <p>电容器标注通常以 <strong>pF</strong> 为基准，用三位数字表示「有效数字 + 倍率」。例如 104 表示 10×10⁴ pF = 100 nF = 0.1 µF。</p>
      <table class="data-table">
        <thead><tr><th>标注</th><th>容量</th><th>标注</th><th>容量</th></tr></thead>
        <tbody>
          <tr><td>101</td><td>100 pF</td><td>474</td><td>470 nF</td></tr>
          <tr><td>102</td><td>1 nF</td><td>475</td><td>4.7 µF</td></tr>
          <tr><td>103</td><td>10 nF</td><td>684</td><td>680 nF</td></tr>
          <tr><td>104</td><td>100 nF</td><td>105</td><td>1 µF</td></tr>
          <tr><td>221</td><td>220 pF</td><td>106</td><td>10 µF</td></tr>
          <tr><td>472</td><td>4.7 nF</td><td>107</td><td>100 µF</td></tr>
        </tbody>
      </table>
      <p>带字母的贴片标注（例如 1R5、470K 等）可以在 <a href="smd-capacitor-code.html">SMD 电容器代码计算器</a> 中解码。</p>
    `,
  },
  {
    id: 'inductance',
    title: '电感换算',
    category: 'conversion',
    hue: 178,
    badge: 'µH',
    summary: '亨、毫亨、微亨、纳亨、皮亨之间的电感单位换算。',
    keywords: ['电感', '亨', '毫亨', '微亨', '纳亨', '皮亨', 'inductance', 'henry'],
    kind: 'convert',
    units: IND_UNITS.map((u) => ({
      id: u.label.replace('µ', 'u'),
      label: u.label,
      factor: u.factor,
    })),
    defaultValue: 10,
    defaultUnit: 'mH',
    notes: `
      <p>电感的 SI 单位是亨利（H）。实际元件值常常落在 µH、nH 量级，换算式为：</p>
      <div class="formula">1 H = 10³ mH = 10⁶ µH = 10⁹ nH = 10¹² pH</div>
      <p>与电容一样，电感值不随频率换算；电感的感抗则随频率升高而增大：<code>X<sub>L</sub> = 2πfL</code>。</p>
    `,
  },
  {
    id: 'length',
    title: '长度换算',
    category: 'conversion',
    hue: 195,
    badge: 'cm',
    summary: '公里、米、厘米、毫米、英里、码、英尺、英寸等公制与英制长度单位换算。',
    keywords: ['长度', '米', '英寸', '英尺', '英里', '千米', 'length', 'inch', 'feet'],
    kind: 'convert',
    units: factorUnits([
      ['km', '千米 km', 1000],
      ['m', '米 m', 1],
      ['cm', '厘米 cm', 0.01],
      ['mm', '毫米 mm', 0.001],
      ['um', '微米 µm', 1e-6],
      ['nm', '纳米 nm', 1e-9],
      ['mi', '英里 mi', 1609.344],
      ['yd', '码 yd', 0.9144],
      ['ft', '英尺 ft', 0.3048],
      ['in', '英寸 in', 0.0254],
      ['nmi', '海里 nmi', 1852],
      ['mil', '密耳 mil', 2.54e-5],
    ]),
    defaultValue: 1,
    defaultUnit: 'm',
    notes: `
      <p>英制单位的精确定义：1 in = 25.4 mm，1 ft = 12 in，1 yd = 3 ft，1 mi = 1760 yd；海里（nmi）等于 1852 m。</p>
      <div class="formula">1 in = 25.4 mm = 2.54 cm<br>1 mil = 0.001 in = 25.4 µm</div>
      <p>PCB 设计中常用的 <strong>mil</strong>（密耳）与 µm 的换算也列在上表中。</p>
    `,
  },
  {
    id: 'weight',
    title: '重量换算',
    category: 'conversion',
    hue: 152,
    badge: 'kg',
    summary: '千克、克、毫克、磅、盎司、吨等重量单位换算。',
    keywords: ['重量', '质量', '千克', '克', '磅', '盎司', '吨', 'weight', 'mass', 'pound'],
    kind: 'convert',
    units: factorUnits([
      ['t', '吨 t', 1000],
      ['kg', '千克 kg', 1],
      ['g', '克 g', 0.001],
      ['mg', '毫克 mg', 1e-6],
      ['lb', '磅 lb', 0.45359237],
      ['oz', '盎司 oz', 0.028349523125],
      ['st', '英石 st', 6.35029318],
      ['shortTon', '短吨（美吨）', 907.18474],
      ['longTon', '长吨（英吨）', 1016.0469088],
      ['ct', '克拉 ct', 0.0002],
    ]),
    defaultValue: 1,
    defaultUnit: 'kg',
    notes: `
      <p>以千克为基准：1 lb（常衡磅）精确等于 0.45359237 kg，1 oz = 1/16 lb。电子元件包装上常见的「磅」与「克」可以直接互换。</p>
      <div class="formula">1 kg = 2.20462 lb = 35.274 oz</div>
    `,
  },
  {
    id: 'volume',
    title: '体积换算',
    category: 'conversion',
    hue: 200,
    badge: 'L',
    summary: '升、毫升、立方米、加仑、品脱、盎司（液量）等体积与容量单位换算。',
    keywords: ['体积', '容量', '升', '毫升', '加仑', '品脱', '夸脱', 'volume', 'gallon', 'liter'],
    kind: 'convert',
    units: factorUnits([
      ['m3', '立方米 m³', 1000],
      ['L', '升 L', 1],
      ['mL', '毫升 mL', 0.001],
      ['cm3', '立方厘米 cm³', 0.001],
      ['in3', '立方英寸 in³', 0.016387064],
      ['ft3', '立方英尺 ft³', 28.316846592],
      ['gal', '美制加仑 gal', 3.785411784],
      ['qt', '美制夸脱 qt', 0.946352946],
      ['pt', '美制品脱 pt', 0.473176473],
      ['cup', '美制杯 cup', 0.2365882365],
      ['floz', '美制液量盎司 fl oz', 0.0295735295625],
      ['tbsp', '美制汤匙 tbsp', 0.01478676478125],
      ['tsp', '美制茶匙 tsp', 0.00492892159375],
      ['galUK', '英制加仑 gal (UK)', 4.54609],
      ['ptUK', '英制品脱 pt (UK)', 0.56826125],
      ['flozUK', '英制液量盎司 fl oz (UK)', 0.0284130625],
    ]),
    defaultValue: 1,
    defaultUnit: 'L',
    notes: `
      <p>美制与英制单位同名但数值不同，切换时请留意单位标签。以升为基准：</p>
      <div class="formula">1 美制加仑 = 3.78541 L<br>1 英制加仑 = 4.54609 L<br>1 m³ = 1000 L</div>
    `,
  },
  {
    id: 'temperature',
    title: '温度换算',
    category: 'conversion',
    hue: 24,
    badge: '°C',
    summary: '摄氏度、华氏度、开尔文、兰氏度之间的温度换算。',
    keywords: ['温度', '摄氏', '华氏', '开尔文', '兰氏', 'temperature', 'celsius', 'fahrenheit'],
    kind: 'convert',
    units: [
      { id: 'C', label: '摄氏度 °C', toBase: (v) => v + 273.15, fromBase: (k) => k - 273.15 },
      { id: 'F', label: '华氏度 °F', toBase: (v) => (v - 32) * 5 / 9 + 273.15, fromBase: (k) => (k - 273.15) * 9 / 5 + 32 },
      { id: 'K', label: '开尔文 K', toBase: (v) => v, fromBase: (k) => k },
      { id: 'R', label: '兰氏度 °R', toBase: (v) => v * 5 / 9, fromBase: (k) => k * 9 / 5 },
    ],
    defaultValue: 25,
    defaultUnit: 'C',
    notes: `
      <p>温度换算是带偏移量的线性变换，因此不能只靠乘一个系数：</p>
      <div class="formula">°F = °C × 9/5 + 32<br>K = °C + 273.15<br>°R = °F + 459.67</div>
      <p>绝对零度是 −273.15 °C、0 K、−459.67 °F。</p>
    `,
  },
  {
    id: 'pressure',
    title: '压力换算',
    category: 'conversion',
    hue: 210,
    badge: 'Pa',
    summary: '帕、千帕、兆帕、巴、大气压、psi、毫米汞柱、毫米水柱等压力单位换算。',
    keywords: ['压力', '压强', '帕', '巴', 'psi', '大气压', '毫米汞柱', 'pressure', 'bar', 'atm'],
    kind: 'convert',
    units: factorUnits([
      ['Pa', '帕 Pa', 1],
      ['hPa', '百帕 hPa', 100],
      ['kPa', '千帕 kPa', 1000],
      ['MPa', '兆帕 MPa', 1e6],
      ['bar', '巴 bar', 1e5],
      ['mbar', '毫巴 mbar', 100],
      ['atm', '标准大气压 atm', 101325],
      ['psi', '每平方英寸磅 psi', 6894.757293168],
      ['mmHg', '毫米汞柱 mmHg (torr)', 133.322387415],
      ['inHg', '英寸汞柱 inHg', 3386.388640341],
      ['mmH2O', '毫米水柱 mmH₂O', 9.80665],
      ['cmH2O', '厘米水柱 cmH₂O', 98.0665],
      ['inH2O', '英寸水柱 inH₂O', 249.08891],
      ['kgfcm2', '千克力/平方厘米 kgf/cm²', 98066.5],
      ['psf', '每平方英尺磅 psf', 47.88025898033584],
    ]),
    defaultValue: 1,
    defaultUnit: 'bar',
    notes: `
      <p>以帕斯卡（Pa）为基准。常用对照：</p>
      <div class="formula">1 atm = 101.325 kPa = 14.696 psi = 760 mmHg<br>1 bar = 100 kPa = 14.504 psi</div>
      <p><strong>psi</strong> 是美制单位「磅力每平方英寸」；<strong>kgf/cm²</strong> 常用于气压、水压表。</p>
    `,
  },
  {
    id: 'force',
    title: '力的换算',
    category: 'conversion',
    hue: 262,
    badge: 'N',
    summary: '牛顿、千牛、千克力、磅力、达因等机械力单位的换算。',
    keywords: ['力', '牛顿', '千牛', '千克力', '磅力', '达因', 'force', 'newton', 'lbf'],
    kind: 'convert',
    units: factorUnits([
      ['dyn', '达因 dyn', 1e-5],
      ['gf', '克力 gf', 0.00980665],
      ['N', '牛顿 N', 1],
      ['kgf', '千克力 kgf', 9.80665],
      ['ozf', '盎司力 ozf', 0.2780138509537812],
      ['lbf', '磅力 lbf', 4.4482216152605],
      ['kN', '千牛 kN', 1000],
      ['MN', '兆牛 MN', 1e6],
    ]),
    defaultValue: 1,
    defaultUnit: 'N',
    notes: `
      <p>力的 SI 单位是牛顿（N）。工程上常用的换算：</p>
      <div class="formula">1 kgf = 9.80665 N<br>1 lbf = 4.44822 N<br>1 N = 1 kg·m/s²</div>
    `,
  },
  {
    id: 'energy',
    title: '能量转换',
    category: 'conversion',
    hue: 38,
    badge: 'J',
    summary: '焦耳、千焦、卡路里、千瓦时、英热单位（BTU）、电子伏特等能量单位换算。',
    keywords: ['能量', '焦耳', '卡路里', '千瓦时', 'BTU', '英热单位', '电子伏特', 'energy', 'joule', 'calorie'],
    kind: 'convert',
    units: factorUnits([
      ['J', '焦耳 J', 1],
      ['kJ', '千焦 kJ', 1000],
      ['MJ', '兆焦 MJ', 1e6],
      ['cal', '卡路里 cal', 4.184],
      ['kcal', '千卡 kcal', 4184],
      ['Wh', '瓦时 Wh', 3600],
      ['kWh', '千瓦时 kWh', 3.6e6],
      ['BTU', '英热单位 BTU', 1055.05585262],
      ['eV', '电子伏特 eV', 1.602176634e-19],
      ['erg', '尔格 erg', 1e-7],
    ]),
    defaultValue: 1,
    defaultUnit: 'J',
    notes: `
      <p>能量的 SI 单位是焦耳（J）。电子与热工领域常用：</p>
      <div class="formula">1 Wh = 3600 J<br>1 BTU ≈ 1055.06 J<br>1 cal = 4.184 J<br>1 eV ≈ 1.602×10⁻¹⁹ J</div>
      <p>电池容量与能量之间的关系：能量 (Wh) = 容量 (Ah) × 标称电压 (V)。</p>
    `,
  },
  {
    id: 'dbm-watts',
    title: 'dBm 和瓦特转换',
    category: 'conversion',
    hue: 286,
    badge: 'dBm',
    summary: '射频功率在 dBm、dBW、瓦特、毫瓦与微瓦之间换算。',
    keywords: ['dBm', 'dBW', '瓦特', '瓦', '射频', '功率', '毫瓦', '微瓦', 'rf power'],
    kind: 'convert',
    units: [
      { id: 'w', label: '瓦特 W', factor: 1 },
      { id: 'mw', label: '毫瓦 mW', factor: 1e-3 },
      { id: 'uw', label: '微瓦 µW', factor: 1e-6 },
      { id: 'nw', label: '纳瓦 nW', factor: 1e-9 },
      { id: 'dbm', label: 'dBm（1 mW 基准）', toBase: (v) => 10 ** (v / 10) / 1000, fromBase: (w) => 10 * Math.log10(w * 1000) },
      { id: 'dbw', label: 'dBW（1 W 基准）', toBase: (v) => 10 ** (v / 10), fromBase: (w) => 10 * Math.log10(w) },
    ],
    defaultValue: 0,
    defaultUnit: 'dbm',
    notes: `
      <p>dBm 是以 1 mW 为参考的分贝值；dBW 以 1 W 为参考。换算关系为：</p>
      <div class="formula">P(dBm) = 10 · log₁₀(P / 1 mW)<br>P(dBm) = P(dBW) + 30</div>
      <p>常见值：0 dBm = 1 mW，30 dBm = 1 W，−30 dBm = 1 µW，+10 dBm = 10 mW。</p>
    `,
  },
];
