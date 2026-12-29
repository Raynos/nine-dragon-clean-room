// What Kitchen Line looks like: its shapes (shapes.ts), tables round the railway's pier, the kitchens' own stoves, woks and boilers from the art
// catalogue, the lamps in the wet paving, and the train.
import { openFronts } from '../../look/catalogue/fronts';
import { openKitchen } from '../../look/catalogue/kitchen-line';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { openPosters } from '../../look/catalogue/posters';
import { lines } from '../../look/light/lines';
import type { Lamp } from '../../look/parts/shape';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { shapesOf } from '../../zone/city/shapes';
import { card, FOOT } from './card';
import { PLAN, TOPS } from './plan';
import { stationThings } from './station';
import { Stood } from './stood';
import { Lock } from './tap';
import { Passing } from './train';
import { at, NORTH, ROOFS, STALLS, STANDS, stoolsOf, TABLES } from './where';
import { zone } from './zone';

const RAD = Math.PI / 180;
export async function load({ phone }: Pick<Asked, 'phone'>): Promise<Looks> {
  const { prints, ...drawn } = await shapesOf(card.id, { phone }), all = [...streetThings(PLAN, prints)], stood = new Stood();
  if (typeof document !== 'undefined') {
    const [props, street, fronts, posters] = await Promise.all([openKitchen(), openKitchenStreet(), openFronts(), openPosters()]); for (const f of NORTH) stood.put('north', fronts, f.name, [f.x, FOOT, f.z], f.turn); all.push(...await stationThings()); const cell = (y: number, z: number): string => (y > 260 ? 'roof' : z < -18 ? 'yard' : 'square'), stand = (name: KitchenStreetName, x: number, y: number, z: number, turn: number, paint?: string): void => stood.put(cell(y, z), street, name, [x, y, z], turn, paint ? { paint } : {});
    for (const s of STANDS) s.cooks.forEach((name, i) => { const n = s.cooks.length, deep = name === 'noodle-stove' ? 0.22 : 0.5, [x, y, z] = at(s, (i - (n - 1) / 2) * (s.wide / n), deep, 0.76); stand(name, x, y, z, s.turn); });
    // behind each cook what he needs, and before him low stools
    for (const [i, s] of STANDS.entries()) { const back = i < 4 ? -1.7 : 0; if (back) { const name = (['prep-counter', 'steamer-shelf', 'warm-cabinet', 'steel-sink'] as const)[i]!, [x, y, z] = at(s, -0.5, back - 0.6); stand(name, x, y, z, s.turn); const [u, v, w] = at(s, 1, back - 0.4); stand(i % 2 ? 'pot-trolley' : 'grocer-rack', u, v, w, s.turn - 8); } for (const [q, a] of [-0.95, 0, 0.95].entries()) { const [x, y, z] = stoolsOf(s, i)[q]!; stand('low-stool', x, y, z, i * 40 + a * 50, (['own', 'blue', 'green'] as const)[(i + Math.round(a)) % 3 || 0]); } }
    for (const s of STALLS) { s.cooks.forEach((name, k) => { const [x, y, z] = at(s, (k - 0.5) * s.wide / 2, name === 'noodle-stove' ? 0.22 : 0.5, 0.76); stood.put('north', street, name, [x, y, z], s.turn); }); }
    // the lift for bowls hangs from the trestle over the roof, a bowl window looks on to the square, and tables stand where the light falls
    /* (the lift he works himself hangs beside it: src/zone/open/hoists.ts) */ stand('bowl-lift', -168.1, 272.4, -5.4, 0); stand('bowl-window', -173.2, FOOT + 1.05, 5.4, -90);
    for (const [x, z] of TABLES) { stand('round-table', x, FOOT, z, x * 20); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; stand('low-stool', x + Math.cos(a) * 0.8, FOOT, z + Math.sin(a) * 0.8, a * 57, (['own', 'blue', 'green'] as const)[i]); } }
    for (const [x, z, turn] of ROOFS) for (const [a, name] of [[-0.8, 'boiler'], [0.7, 'steamer']] as const) stood.put('roof', props, name, [x + Math.cos(turn * RAD) * a + Math.sin(turn * RAD) * 0.5, TOPS.low + 0.78, z - Math.sin(turn * RAD) * a + Math.cos(turn * RAD) * 0.5], turn, { dirt: 0.6 });
    for (const s of STANDS.filter((_, i) => i % 2 === 0)) stood.put(cell(FOOT, s.z), props, 'barrel-stove', at(s, s.wide / 2 + 0.9, 0.5), s.turn + 20, { dirt: 0.7 });
    // a faded painting on the blank wall of the cliff's homes, where the road north ends
    stood.put('north', posters, 'painting-rice', [-153, FOOT + 1.6, -66.07], 56, { dirt: 0.5 });
    all.push(await stood.done());
  }
  /* (six draws, and from across the terrace nobody reads the station's clock) */ const hands = all.find((o) => o.name === 'clock hands');
  const train = new Passing(), lock = new Lock(); all.push(train.group, lock.group);
  // (the paving is damp under every roof, and the cooks' lamps draw their lines in it: 16 of them, first those of the stalls)
  const cooks = [...STALLS, ...STANDS].map((s) => at(s, 0, 1, 2)), near = (l: Lamp): number => Math.min(...cooks.map(([x, , z]) => Math.hypot(l.at[0] - x, l.at[2] - z))) + (l.at[1] > 254 ? 99 : 0), damp = lines(drawn.lamps.filter((l) => l.kind === 'lamp').sort((a, b) => near(a) - near(b)).slice(0, 16).map((l) => ({ ...l, colour: [l.colour[0], l.colour[1] * 0.68, l.colour[2] * 0.45] as const, power: l.power * 0.25, wide: 0.1 })));
  // (the bracket lamp before the painting and the white one beside it washed it out)
  const lamps = drawn.lamps.map((l) => (l.kind === 'lamp' && Math.abs(l.at[1] - 252.7) < 0.2 && Math.hypot(l.at[0] + 153.4, l.at[2] + 64.5) < 1.8 ? { ...l, power: l.power * 0.35 } : /* (the leaves on the wall across the food counter hang right before it) */ l.kind === 'lamp' && Math.hypot(l.at[0] + 175, l.at[2] - 8) < 0.6 ? { ...l, power: l.power * 0.45 } : l)); lamps.push(/* over whoever takes the bowls from the lift */ { at: [-165.1, 279.9, -5.3], colour: [1, 0.72, 0.42], power: 9, reach: 5, kind: 'lamp' });
  return { ...drawn, look: { ...drawn.look!, damp }, lamps, things: all, zone,
    begin: game => train.rail.attend(game.hero),
    shows(name, how) { if (name === 'train' && how === 'comes') train.comes(); else if (name === 'tap') lock.group.visible = how !== 'open'; else return false; return true; },
    draw: (dt, eye) => { train.step(dt); stood.see(eye); if (hands) hands.visible = Math.hypot(eye.x - hands.position.x, eye.z - hands.position.z) < 28; }, end: () => { train.end(); lock.end(); } };
}
