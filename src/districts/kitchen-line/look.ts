// What Kitchen Line looks like: its shapes (shapes.ts), tables round the railway's pier, the kitchens' own stoves, woks and boilers from the art
// catalogue, the lamps in the wet paving, and the train.
import { openFronts } from '../../look/catalogue/fronts';
import { openKitchen } from '../../look/catalogue/kitchen-line';
import { openKitchenStreet, type KitchenStreetName } from '../../look/catalogue/kitchen-street';
import { streetThings } from '../../look/street/look';
import type { Asked, Looks } from '../../zone/city/district';
import { cut, shapesOf, TILE } from '../../zone/city/shapes';
import { card, FOOT } from './card';
import { PLAN, TOPS } from './plan';
import { Shine } from './shine';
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
    const [props, street, fronts] = await Promise.all([openKitchen(), openKitchenStreet(), openFronts()]); for (const f of NORTH) stood.put('north', fronts, f.name, [f.x, FOOT, f.z], f.turn); all.push(...await stationThings()); const cell = (y: number, z: number): string => (y > 260 ? 'roof' : z < -18 ? 'yard' : 'square'), stand = (name: KitchenStreetName, x: number, y: number, z: number, turn: number, paint?: string): void => stood.put(cell(y, z), street, name, [x, y, z], turn, paint ? { paint } : {});
    for (const s of STANDS) s.cooks.forEach((name, i) => { const n = s.cooks.length, deep = name === 'noodle-stove' ? 0.22 : 0.5, [x, y, z] = at(s, (i - (n - 1) / 2) * (s.wide / n), deep, 0.76); stand(name, x, y, z, s.turn); });
    // behind each cook what he needs, and before him low stools
    for (const [i, s] of STANDS.entries()) { const back = i < 4 ? -1.7 : 0; if (back) { const name = (['prep-counter', 'steamer-shelf', 'warm-cabinet', 'steel-sink'] as const)[i]!, [x, y, z] = at(s, -0.5, back - 0.6); stand(name, x, y, z, s.turn); const [u, v, w] = at(s, 1, back - 0.4); stand(i % 2 ? 'pot-trolley' : 'grocer-rack', u, v, w, s.turn - 8); } for (const [q, a] of [-0.95, 0, 0.95].entries()) { const [x, y, z] = stoolsOf(s, i)[q]!; stand('low-stool', x, y, z, i * 40 + a * 50, (['own', 'blue', 'green'] as const)[(i + Math.round(a)) % 3 || 0]); } }
    for (const [i, s] of STALLS.entries()) { s.cooks.forEach((name, k) => { const [x, y, z] = at(s, (k - 0.5) * s.wide / 2, name === 'noodle-stove' ? 0.22 : 0.5, 0.76); stood.put('north', street, name, [x, y, z], s.turn); }); for (const [q, [x, y, z]] of stoolsOf(s, i).entries()) stood.put('north', street, 'low-stool', [x, y, z], q * 50, { paint: (['own', 'blue', 'green'] as const)[(q + i) % 3]! }); }
    // the lift for bowls hangs from the trestle over the roof, a bowl window looks on to the square, and tables stand where the light falls
    stand('bowl-lift', -165.6, 272.4, -5.4, 0); stand('bowl-window', -173.2, FOOT + 1.05, 5.4, -90);
    for (const [x, z] of TABLES) { stand('round-table', x, FOOT, z, x * 20); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x; stand('low-stool', x + Math.cos(a) * 0.8, FOOT, z + Math.sin(a) * 0.8, a * 57, (['own', 'blue', 'green'] as const)[i]); } }
    for (const [x, z, turn] of ROOFS) for (const [a, name] of [[-0.8, 'boiler'], [0.7, 'steamer']] as const) stood.put('roof', props, name, [x + Math.cos(turn * RAD) * a + Math.sin(turn * RAD) * 0.5, TOPS.low + 0.78, z - Math.sin(turn * RAD) * a + Math.cos(turn * RAD) * 0.5], turn, { dirt: 0.6 });
    for (const s of STANDS.filter((_, i) => i % 2 === 0)) stood.put(cell(FOOT, s.z), props, 'barrel-stove', at(s, s.wide / 2 + 0.9, 0.5), s.turn + 20, { dirt: 0.7 });
    all.push(await stood.done());
  }
  const train = new Passing(), lock = new Lock(), shine = new Shine(cut(drawn.look.wet!, TILE.rest), drawn.lamps, phone); all.push(train.group, lock.group, shine.mesh);
  return { ...drawn, things: all, zone,
    shows(name, how) { if (name === 'train' && how === 'comes') train.comes(); else if (name === 'tap') lock.group.visible = how !== 'open'; else return false; return true; },
    draw: (dt, eye) => { train.step(dt); shine.draw(dt, eye); stood.see(eye); }, end: () => { train.end(); lock.end(); shine.end(); } };
}
