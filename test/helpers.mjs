import { parseNumber } from '../assets/js/lib.js';

/** Build the parsed `values` object a compute() would receive for a tool's default inputs. */
export function defaultsFor(tool) {
  const values = {};
  for (const field of tool.fields || []) {
    const key = field.key;
    switch (field.type) {
      case 'number':
        values[key] = field.default === '' || field.default === undefined ? NaN : parseNumber(field.default);
        break;
      case 'unitNumber': {
        const unit = field.units.find((u) => u.id === field.defaultUnit) || field.units[0];
        values[key] = field.default === '' || field.default === undefined ? NaN : parseNumber(field.default) * unit.factor;
        break;
      }
      case 'list':
        values[key] = (field.default || []).map((item) => {
          const unit = field.units.find((u) => u.id === item.unit) || field.units[0];
          return parseNumber(item.value) * unit.factor;
        });
        break;
      case 'text':
        values[key] = field.default ?? '';
        break;
      default:
        values[key] = field.default;
    }
  }
  return values;
}

/** Call compute() with defaults merged with overrides. */
export function run(tool, overrides = {}) {
  return tool.compute({ ...defaultsFor(tool), ...overrides });
}

export function result(res, label) {
  return (res.results || []).find((r) => r.label === label) || (res.results || []).find((r) => r.label.includes(label));
}

export function convertToBase(tool, value, unitId) {
  const unit = tool.units.find((u) => u.id === unitId);
  if (!unit) throw new Error('unknown unit ' + unitId);
  return unit.toBase ? unit.toBase(value) : value * unit.factor;
}

export function convertFromBase(tool, base, unitId) {
  const unit = tool.units.find((u) => u.id === unitId);
  if (!unit) throw new Error('unknown unit ' + unitId);
  return unit.fromBase ? unit.fromBase(base) : base / unit.factor;
}
