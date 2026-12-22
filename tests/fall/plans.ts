// Small plans to try the stand-or-fall check on: honest ones, and the ones that fooled an earlier check.
import { compile, type Made, type Rule } from '../../src/plan/compile';
import type { Building, Plan, Street, Void } from '../../src/plan/plan';

export const plan = (p: Partial<Plan>): Plan => ({ ground: () => 0, buildings: [], streets: [], spans: [], lifts: [], ...p });
export const house = (p: Partial<Building> & { id: string }): Building => ({ foot: [0, 0, 20, 20], on: 'ground', storeys: 4, mat: 'concrete', ...p });
export const lane: Street = { id: 'low lane', line: [[-60, 14, 0], [60, 14, 0]], wide: 8, on: 'ground' };

/** ten storeys that widen a bay a storey: foot 5 m deep, top 50 m. The prototype passed it */
export const widening = (mat = 'concrete', step = 5, storeys = 10): Plan => {
  const voids: Void[] = []; for (let s = 0; s < storeys; s++) if (s + 1 < storeys) voids.push({ bays: [s + 1, 0, storeys, 4], from: s, to: s + 1, why: 'it widens as it climbs' });
  return plan({ buildings: [house({ id: 'block', foot: [0, 0, storeys * step, 20], bay: step, storeys, mat, voids })] });
};
/** twelve houses, each on the roof of the last and a step further out. The prototype passed them, 55 m past the first */
export const stepping = (mat = 'concrete', step = 5, count = 12, wide = 20): Plan => plan({ buildings: Array.from({ length: count }, (_, i) => house({ id: `house ${i}`, foot: [i * step, 0, i * step + wide, 20], on: i ? `roof:house ${i - 1}` : 'ground', storeys: 1, mat })) });

export const good: Record<string, () => Plan> = {
  'an honest tower': () => plan({ buildings: [house({ id: 'tower', storeys: 30 })] }),
  'a house on a roof': () => plan({ buildings: [house({ id: 'row', storeys: 6 }), house({ id: 'shop', foot: [0, 0, 20, 10], on: 'roof:row', storeys: 2, mat: 'brick' })] }),
  'roof street': () => plan({
    streets: [lane, { id: 'high street', line: [[-20, 0], [20, 0]], wide: 8, on: 'roof:row' }],
    buildings: [house({ id: 'row', foot: [-20, -10, 20, 10], storeys: 6, doors: [{ street: 'low lane' }] }), house({ id: 'shops', foot: [-20, -10, 20, -5], on: 'roof:row', storeys: 2, mat: 'brick', doors: [{ street: 'high street' }] })],
  }),
  'tower, two lobbies': () => plan({
    ground: (_, z) => Math.max(0, -z) * .35,
    streets: [{ id: 'foot street', line: [[-60, 5, 0], [60, 5, 0]], wide: 9, on: 'ground' }, { id: 'terrace', line: [[-60, -36], [60, -36]], wide: 9, on: 'ground' }],
    buildings: [house({ id: 'tower', foot: [-10, -30, 10, 0], storeys: 30, doors: [{ street: 'foot street' }, { street: 'terrace' }] })],
  }),
  'stacked flyover': () => plan({
    streets: [lane, { id: 'fly 1', line: [[-80, 0], [80, 0]], wide: 10, on: 'span:lower' }, { id: 'fly 2', line: [[-80, 0], [80, 0]], wide: 10, on: 'span:upper' }],
    buildings: [house({ id: 'west', foot: [-100, -10, -80, 10], storeys: 8 }), house({ id: 'east', foot: [80, -10, 100, 10], storeys: 8 })],
    spans: [{ id: 'lower', from: 'west@3', to: 'east@3', line: [[-80, 0], [80, 0]], wide: 10, mat: 'concrete', piers: { every: 16, on: 'ground' } }, { id: 'upper', from: 'west@6', to: 'east@6', line: [[-80, 0], [80, 0]], wide: 10, mat: 'concrete', piers: { every: 16, on: 'pier:lower' } }],
  }),
  atrium: () => plan({ streets: [lane], buildings: [house({ id: 'mega', foot: [-25, -25, 25, 10], storeys: 14, mat: 'steel', doors: [{ street: 'low lane' }], voids: [{ bays: [3, 1, 7, 5], from: 0, to: 13, why: 'atrium' }] })] }),
  'train through a tower': () => plan({
    buildings: [house({ id: 'tower', foot: [-10, -15, 10, 15], storeys: 20, voids: [{ bays: [0, 2, 4, 4], from: 7, to: 9, why: 'train' }] }), house({ id: 'stop', foot: [-60, -5, -40, 5], storeys: 7 }), house({ id: 'depot', foot: [40, -5, 60, 5], storeys: 7 })],
    spans: [{ id: 'track w', from: 'stop@roof', to: 'tower@7', line: [[-40, 0], [-10, 0]], wide: 8, mat: 'steel' }, { id: 'track e', from: 'tower@7', to: 'depot@roof', line: [[10, 0], [40, 0]], wide: 8, mat: 'steel' }],
  }),
  'public lift': () => plan({ streets: [lane, { id: 'high street', line: [[-10, 0], [10, 0]], wide: 8, on: 'roof:block' }], buildings: [house({ id: 'block', foot: [-10, -10, 10, 10], storeys: 12 })], lifts: [{ id: 'coin lift', in: 'block', bay: [3, 3], stops: ['low lane', '5', 'high street'] }] }),
};
const edit = (name: string, f: (p: Plan) => void): (() => Plan) => () => { const p = good[name](); f(p); return p; };
/** each broken plan, and the rule that must refuse it */
export const broken: Record<string, [Rule, () => Plan]> = {
  'street on a roof that is not there': ['rest', edit('roof street', (p) => { p.streets[1].on = 'roof:nothing'; })],
  'building on air': ['rest', edit('roof street', (p) => { p.buildings.push(house({ id: 'cloud', foot: [40, -10, 60, 10], on: 'air:30' })); })],
  'roof street that says its own height': ['street', edit('roof street', (p) => { p.streets[1].line[0] = [-20, 0, 45]; })],
  'two houses that hold each other up': ['circle', edit('roof street', (p) => { p.buildings.push(house({ id: 'a', foot: [40, 0, 50, 10], on: 'roof:b', storeys: 2 }), house({ id: 'b', foot: [40, 0, 50, 10], on: 'roof:a', storeys: 2 })); })],
  'house wider than the roof it is on': ['reach', edit('roof street', (p) => { p.buildings[1].foot = [-20, -30, 20, -5]; })],
  'flyover without its piers': ['reach', edit('stacked flyover', (p) => { delete p.spans[0].piers; })],
  'pier on a roof that is not under it': ['rest', edit('stacked flyover', (p) => { p.spans[1].piers = { every: 16, on: 'roof:west' }; })],
  'atrium too wide for concrete': ['reach', edit('atrium', (p) => { p.buildings[0].mat = 'concrete'; })],
  'forty storeys of brick': ['load', edit('public lift', (p) => { p.buildings[0].mat = 'brick'; p.buildings[0].storeys = 40; })],
  'lift shaft through the atrium': ['lift', edit('atrium', (p) => { p.lifts.push({ id: 'glass lift', in: 'mega', bay: [4, 3], stops: ['low lane', '9'] }); })],
  'ground street in the air': ['air', edit('roof street', (p) => { p.streets[0].line = [[-60, 14, 45], [60, 14, 45]]; })],
  'door on a street that does not pass it': ['door', edit('roof street', (p) => { p.streets[0].line = [[-60, 90, 0], [60, 90, 0]]; })],
};
export const why = (m: Made): string => m.faults.map((f) => `${f.what} [${f.rule}]: ${f.why}`).join('\n');
export const rules = (p: Plan): Rule[] => compile(p).faults.map((f) => f.rule);
