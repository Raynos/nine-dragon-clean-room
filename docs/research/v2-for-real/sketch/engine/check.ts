// The six places the brief names, written in the plan format and put through the check; then the same with one thing broken in
// each, to see that the check says no; then what the solver costs at city size.
import { compile, solve, touched, type Building, type Plan, type Span, type Street } from './graph';

const flat = (): number => 0;
const hill = (x: number, z: number): number => Math.max(0, -z) * .35;
const plan = (p: Partial<Plan>): Plan => ({ ground: flat, buildings: [], streets: [], spans: [], lifts: [], ...p });
const lane: Street = { id: 'low lane', line: [[-60, 20, 0], [60, 20, 0]], wide: 8, on: 'ground' };

const examples: Record<string, Plan> = {
  'roof street': plan({
    streets: [lane, { id: 'high street', line: [[-20, 0], [20, 0]], wide: 8, on: 'roof:row' }],
    buildings: [{ id: 'row', foot: [-20, -10, 20, 10], on: 'ground', storeys: 6, mat: 'concrete', doors: [{ street: 'low lane' }] }, { id: 'shops', foot: [-20, -10, 20, -5], on: 'roof:row', storeys: 2, mat: 'brick', doors: [{ street: 'high street' }] }],
  }),
  'tower, two lobbies': plan({
    ground: hill,
    streets: [{ id: 'foot street', line: [[-60, 10, 0], [60, 10, 0]], wide: 9, on: 'ground' }, { id: 'terrace', line: [[-60, -40, 14], [60, -40, 14]], wide: 9, on: 'ground' }],
    buildings: [{ id: 'tower', foot: [-10, -30, 10, 0], on: 'ground', storeys: 30, mat: 'concrete', doors: [{ street: 'foot street' }, { street: 'terrace' }] }],
  }),
  'stacked flyover': plan({
    streets: [lane, { id: 'fly 1', line: [[-80, 0], [80, 0]], wide: 10, on: 'span:lower' }, { id: 'fly 2', line: [[-80, 0], [80, 0]], wide: 10, on: 'span:upper' }],
    buildings: [{ id: 'west', foot: [-100, -10, -80, 10], on: 'ground', storeys: 8, mat: 'concrete' }, { id: 'east', foot: [80, -10, 100, 10], on: 'ground', storeys: 8, mat: 'concrete' }],
    spans: [{ id: 'lower', from: 'west@3', to: 'east@3', axis: 'x', at: 0, wide: 10, mat: 'concrete', piers: { every: 15, on: 'ground' } }, { id: 'upper', from: 'west@6', to: 'east@6', axis: 'x', at: 0, wide: 10, mat: 'concrete', piers: { every: 15, on: 'pier:lower' } }],
  }),
  atrium: plan({
    streets: [lane], buildings: [{ id: 'mega', foot: [-25, -25, 25, 15], on: 'ground', storeys: 14, mat: 'steel', doors: [{ street: 'low lane' }], voids: [{ bays: [3, 2, 7, 6], from: 0, to: 13, why: 'atrium' }] }],
  }),
  'train through a tower': plan({
    streets: [lane], buildings: [{ id: 'tower', foot: [-10, -15, 10, 15], on: 'ground', storeys: 20, mat: 'concrete', voids: [{ bays: [0, 2, 4, 4], from: 7, to: 9, why: 'train' }] }, { id: 'stop', foot: [-60, -5, -40, 5], on: 'ground', storeys: 7, mat: 'concrete' }, { id: 'depot', foot: [40, -5, 60, 5], on: 'ground', storeys: 7, mat: 'concrete' }],
    spans: [{ id: 'track w', from: 'stop@6', to: 'tower@6', axis: 'x', at: 0, wide: 8, mat: 'steel' }, { id: 'track e', from: 'tower@6', to: 'depot@6', axis: 'x', at: 0, wide: 8, mat: 'steel' }],
  }),
  'public lift': plan({
    streets: [lane, { id: 'high street', line: [[-10, 0], [10, 0]], wide: 8, on: 'roof:block' }], buildings: [{ id: 'block', foot: [-10, -10, 10, 10], on: 'ground', storeys: 12, mat: 'concrete' }], lifts: [{ id: 'coin lift', in: 'block', bay: [3, 3], stops: ['low lane', '5', 'high street'] }],
  }),
};
const edit = (name: string, f: (p: Plan) => void): Plan => { const p = structuredClone({ ...examples[name], ground: undefined }) as unknown as Plan; p.ground = examples[name].ground; f(p); return p; };
const broken: Record<string, Plan> = {
  'street on a roof that is not there': edit('roof street', (p) => { p.streets[1].on = 'roof:nothing'; }),
  'building on air': edit('roof street', (p) => { p.buildings.push({ id: 'cloud', foot: [40, -10, 60, 10], on: 'air', storeys: 4, mat: 'brick' }); }),
  'street with its own height': edit('roof street', (p) => { p.streets[1].line[0] = [-20, 0, 45]; }),
  'two houses that hold each other up': edit('roof street', (p) => { p.buildings.push({ id: 'a', foot: [40, 0, 50, 10], on: 'roof:b', storeys: 2, mat: 'brick' }, { id: 'b', foot: [40, 0, 50, 10], on: 'roof:a', storeys: 2, mat: 'brick' }); }),
  'house wider than the roof it is on': edit('roof street', (p) => { p.buildings[1].foot = [-20, -30, 20, -5]; }),
  'flyover without its piers': edit('stacked flyover', (p) => { delete p.spans[0].piers; }),
  'pier that lands on a roof that is not under it': edit('stacked flyover', (p) => { p.spans[1].piers = { every: 15, on: 'roof:west' }; }),
  'atrium in concrete, too wide for it': edit('atrium', (p) => { p.buildings[0].mat = 'concrete'; }),
  'forty storeys of brick': edit('public lift', (p) => { p.buildings[0].mat = 'brick'; p.buildings[0].storeys = 40; }),
  'lift shaft through the atrium': edit('atrium', (p) => { p.lifts.push({ id: 'glass lift', in: 'mega', bay: [4, 3], stops: ['low lane', '9'] }); }),
};

export function run() {
  const out: string[] = [];
  for (const [name, p] of Object.entries(examples)) {
    const { graph: g, faults } = compile(p), st = solve(g, new Uint8Array(g.pieces.length));
    out.push(`${faults.length ? 'REFUSED' : 'stands '}  ${name.padEnd(24)} ${String(g.pieces.length).padStart(5)} pieces, most loaded ${Math.max(...st.load).toFixed(0)} t; ${[...g.levels].map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', ')}${faults.map((f) => `\n          ${f.what}: ${f.why}`).join('')}`);
  }
  out.push('');
  for (const [name, p] of Object.entries(broken)) { const { faults } = compile(p); out.push(`${faults.length ? 'refused' : 'PASSED!'}  ${name}${faults.slice(0, 2).map((f) => `\n          ${f.what}: ${f.why}`).join('')}`); }
  // ---- cost: a district and a city of 20-storey houses, every third joined to the next by a bridge
  out.push('');
  for (const [w, d] of [[5, 5], [10, 12], [40, 40]]) {
    const buildings: Building[] = [], spans: Span[] = [];
    for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) { buildings.push({ id: `h${i},${k}`, foot: [i * 30, k * 30, i * 30 + 20, k * 30 + 20], on: 'ground', storeys: 12 + (i * 7 + k * 5) % 14, mat: 'concrete' }); if (i && (i + k) % 3 === 0) spans.push({ id: `b${i},${k}`, from: `h${i - 1},${k}@8`, to: `h${i},${k}@8`, axis: 'x', at: k * 30 + 10, wide: 4, mat: 'steel' }); }
    let t = performance.now(); const { graph: g, faults } = compile(plan({ buildings, spans })), made = performance.now() - t, n = g.pieces.length;
    const dead = new Uint8Array(n), st = solve(g, dead); t = performance.now(); for (let r = 0; r < 5; r++) solve(g, dead, st); const all = (performance.now() - t) / 5;
    for (const i of g.owners.get('h2,2')!) if (g.pieces[i].s === 0 && g.pieces[i].i < 2) dead[i] = 1;
    t = performance.now(); const only = touched(g, ['h2,2']), look = performance.now() - t; t = performance.now(); for (let r = 0; r < 20; r++) solve(g, dead, st, only); const one = (performance.now() - t) / 20; let k = 0; for (const l of only) k += g.layers[l].length;
    out.push(`${w * d} houses: ${n} pieces, ${faults.length} faults, compile ${made.toFixed(0)} ms, solve all ${all.toFixed(2)} ms, one blast looks at ${k} pieces in ${one.toFixed(3)} ms (finding them ${look.toFixed(1)} ms), overloaded ${st.over.length}`);
  }
  return out.join('\n');
}
