// The foot of the stairs under Red Door, on the gorge's floor: here the porters drink their tea before the hundred and twenty-eight metres up. Paving, a tea stall, their goods and carrying poles,
// red feet on the city's four grey pillars, lanterns from them to the houses, and washing. Measured along the street (m from its bend, + towards the Drowned Market) and across it (+ towards the houses).
import type { Solid } from '../../core/place';
import { lanterns } from '../../look/doors/fronts';
import { line } from '../../look/green/washing';
import { PARTS, type Block, type PartName } from '../../look/kit/block';
import type { Paint, Shape, V3 } from '../../look/parts/shape';
import type { People, Stands } from '../../zone/people';
import { GOLD, RED, WARM } from '../quarter';
import { measure, pave } from '../station-road/along';

const Y = 64.02, D = [.658, .753] as const, OUT = -48.85, ALONG = 41.15;
export const by = (s: number, q: number, up = 0): V3 => [125.39 + D[0] * s + D[1] * q, Y + up, 42.15 + D[1] * s - D[0] * q];
/** the city's pillars: along, across */ const PILLARS = [[2.14, -3.25], [-3.77, -3.4], [-4.66, -3.35], [-10.58, -3.29]] as const;
/** out of the kit: along, across, the way its front looks (degrees), its seed. (A stall stands with its back at the place) */
const GOODS: readonly (readonly [PartName, number, number, number, number])[] = [
  ['stall', -7.5, 2.4, OUT, 26], ['gas', -5.5, 2.15, OUT, 4], ['crates', -9.9, 2, OUT, 33], ['basket', -9.1, 1.75, 0, 8], ['basket', -4.7, 2.1, 0, 12], ['carton', -3.9, 2.1, OUT + 20, 5], ['cart', -7.6, -3.1, ALONG, 28], ['pot', -2.9, -3.3, 0, 46], ['pot', 1.1, -3.2, 0, 51], ['pot', -5.6, -3.2, 0, 57], ['crates', -9.4, -3, -OUT + 90, 41]];
const LINES: readonly (readonly [s0: number, q0: number, s1: number, q1: number, up: number])[] = [[2.1, -2.7, -3, 2.7, 4.2], [-3.8, -2.8, -5.4, 2.7, 4.1], [-4.7, -2.8, -9.8, 2.7, 4.3], [-10.3, -2.8, -4.9, -2.9, 3.9], [-3.5, -2.9, 1.8, -2.8, 3.9]];
/** the rack with the porters' poles: along, across */ const RACK = [-1.2, -3.1] as const;
const POLE: Paint = { scan: 'wood-planks', tint: [1.7, 1.3, .7], wet: .3, grime: .3 }, WOOD: Paint = { scan: 'wood-dark', tint: [1.1, .72, .46], wet: .4, grime: .5 }, ROPE: Paint = { scan: 'wood-planks', tint: [1.2, 1, .7], grime: .4 };

/** two posts and a bar, nine carrying poles that lean on it, and a coil of rope at each end */
function rack(s: Shape): void {
  s.at(by(...RACK), OUT, () => {
    for (const x of [-1.05, 1.05]) s.box([x - .05, 0, -.3], [x + .05, 1.45, -.2], WOOD, { bevel: .01 }); s.box([-1.15, 1.2, -.33], [1.15, 1.3, -.17], WOOD, { bevel: .01 });
    for (let i = 0; i < 9; i++) { const x = -.88 + i * .22, lean = (i * 7 % 5 - 2) * .05; s.tube([[x, .02, .22 + (i % 3) * .05], [x + lean, 1.32, -.13], [x + lean * 1.6, 2.1 + (i * 5 % 4) * .09, -.36]], .024, POLE, 6); }
    for (const x of [-1.05, 1.05]) for (const r of [.17, .13, .2]) s.tube(Array.from({ length: 13 }, (_, k) => { const a = k / 12 * Math.PI * 2; return [x + Math.sin(a) * r * .6, .98 - Math.cos(a) * r - .1, -.12] as V3; }), .018, ROPE, 5);
  });
}
export function foot(b: Block): void {
  const s = b.walls; rack(s);
  for (const [a, c] of PILLARS) s.at(by(a, c), ALONG, () => { s.box([-.57, -.1, -.57], [.57, 2.5, .57], RED, { bevel: .03, skip: 'y' }); s.box([-.6, 2.5, -.6], [.6, 2.62, .6], GOLD, { bevel: .02 }); s.box([-.62, -.1, -.62], [.62, .22, .62], WOOD, { bevel: .03, skip: 'y' }); });
  for (const [part, a, c, turn, seed] of GOODS) b.draw(part, by(a, c), turn, { seed, ...(part === 'stall' ? { wide: 2.6, out: 1.05 } : part === 'pot' ? { high: .8 } : {}) });
  for (const [i, [a, c, d, e, up]] of LINES.entries()) lanterns(s, by(a, c, up), by(d, e, up + .2), { seed: 340 + i, count: Math.max(3, Math.round(Math.hypot(d - a, e - c) / 1.35)) });
  line(b.washing, s, by(-4.2, -3.2, 5.1), by(-10.1, 2.6, 5.4), { seed: 61, near: 1, sag: .04 }); line(b.washing, s, by(-10.2, -3.1, 5.6), by(-5, -3.2, 5.4), { seed: 64, near: 1, sag: .04 });
  s.lamp({ at: by(-7.2, 1.1, 2.3), colour: WARM, power: 30, reach: 10, kind: 'lamp' }); s.lamp({ at: by(-1.6, -1.6, 3.1), colour: WARM, power: 26, reach: 10, kind: 'lamp' });
}
/** the street's own paving, a hair over the city's floor */
export const paved = (wet: Shape): void => { const a = by(-11.3, 0), b = by(3.2, 0); pave(wet, measure([a, b]), -2.5, 2.5); };
/** what is solid of it */
export const footSolids = (): Solid[] => [
  ...GOODS.map(([part, a, c, turn]): Solid => { const [w, d, h] = PARTS[part].size as readonly [number, number, number], t = turn * Math.PI / 180, back = part === 'stall' ? d / 2 : 0, [x, , z] = by(a, c); return { tone: 'wall', x: x + Math.sin(t) * back, y: Y + h / 2, z: z + Math.cos(t) * back, hx: w * .46, hy: h / 2, hz: d * .46, rot: { x: 0, y: Math.sin(t / 2), z: 0, w: Math.cos(t / 2) } }; }),
  ((): Solid => { const [x, , z] = by(...RACK), t = OUT * Math.PI / 360; return { tone: 'wall', x, y: Y + .7, z, hx: 1.1, hy: .7, hz: .3, rot: { x: 0, y: Math.sin(t), z: 0, w: Math.cos(t) } }; })()];

const one = (id: string, a: number, c: number, turn: number, does: Stands['does'], more: Partial<Stands>): Stands => { const [x, , z] = by(a, c); return { id, at: { x, y: Y + .03, z }, facing: turn * Math.PI / 180, does, role: 'watcher', ...more }; };
export const people: People = {
  stands: [one('tea', -7, .55, 180 + OUT, 'cup', { voice: 'porter' }), one('rests', -8.1, .5, 180 + OUT, 'tells', { voice: 'tiles' }), one('poles', -1.4, -2.2, 180 + OUT + 180, 'hip', { voice: 'porter' }), one('looks-up', -3.3, 1.7, OUT + 90, 'behind', { voice: 'granny' })],
  rounds: [],
};
