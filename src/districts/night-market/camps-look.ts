// What stands at the market's three gangs (camps.ts), and how one sees that they are beaten (after.json): the chain is off the tap, the lock-up's door stands open, a chair holds the gate's bar up.
// Put round the market's look, so that nothing of it is there before they are.
import * as THREE from 'three/webgpu';
import type { Solid } from '../../core/place';
import { LIES } from '../../kit/wreck-hall';
import { grille } from '../../look/kit/wreck';
import { Shape, type Lamp, type Paint } from '../../look/parts/shape';
import { stack } from '../../look/things/market';
import type { Looks } from '../../zone/city/district';
import { BAR, come, DICE, FLOOR, LIST, SHED, TROUGH } from './camps';
import { zoneNow } from './zone';

const STONE: Paint = { scan: 'concrete-stained', tint: [.62, .62, .58], grime: .9, wet: .7 }, PIPE: Paint = { scan: 'metal-green', tint: [.7, .95, .75], grime: .8, wet: .6 }, IRON: Paint = { scan: 'metal-flaking', tint: [.5, .52, .54], wet: .4, grime: .9 }, BOARDS: Paint = { scan: 'wood-planks', tint: [.62, .48, .34], wet: .2, grime: .8 };
const flat = (tint: Paint['tint'], more: Partial<Paint> = {}): Paint => ({ scan: 'plain', tint, ...more }), WATER = flat([.02, .06, .07], { wet: 1 }), BRASS = flat([.55, .38, .12], { metal: 1, wet: .5 }), RED = flat([.42, .04, .03], { wet: .3 }), CREAM = flat([.62, .56, .44], { wet: .3 }), FELT = flat([.03, .16, .09]), BONE = flat([.7, .66, .55]), PAPER = flat([.66, .6, .46]), GLOW = flat([1, .62, .28], { glow: .5 }), DARK = flat([.012, .012, .014]);
/** drawn in the city's metres */
const drawn = (f: (s: Shape) => void): Shape => { const s = new Shape(); s.at([-LIES.x, -LIES.y, -LIES.z], 0, () => { f(s); }); return s; };
const y = FLOOR;
/** a lantern that is not hung: on the ground or in somebody's crate */
const lantern = (s: Shape, x: number, h: number, z: number, r = .17): void => { s.tube([[x, h, z], [x, h + r * 1.7, z]], r, GLOW, 10, true); for (const k of [0, r * 1.7]) s.tube([[x, h + k - .02, z], [x, h + k + .02, z]], r * .7, BRASS, 8, true); };

const stands = (): Shape => drawn((s) => {
  // the water post: a trough along the column, two spouts, a wheel to turn, buckets that wait, and a box with a slot
  const { x0, x1, z0, z1 } = TROUGH, m = (z0 + z1) / 2; s.box([x0, y, z0], [x0 + .13, y + .5, z1], STONE, { bevel: .02 }); s.box([x1 - .1, y, z0], [x1, y + .5, z1], STONE, { bevel: .02 }); for (const z of [z0, z1 - .13]) s.box([x0 + .13, y, z], [x1 - .1, y + .5, z + .13], STONE, { bevel: .02 }); s.box([x0 + .13, y, z0 + .13], [x1 - .1, y + .36, z1 - .13], WATER);
  for (const z of [m - .55, m + .55]) s.tube([[x1, y + 1.1, z], [x1 - .4, y + 1.12, z], [x1 - .5, y + 1.02, z]], .035, BRASS, 8, true); s.tube([[x1 - .06, y + 1.1, z0 + .2], [x1 - .06, y + 1.1, z1 - .2]], .06, PIPE, 8, true); s.tube([[x1 - .06, y + 1.1, m], [x1 - .06, y + 2.9, m]], .06, PIPE, 8); s.tube([[x1 - .14, y + 1.5, m], [x1 - .1, y + 1.5, m]], .16, RED, 12, true);
  for (const [x, z, p] of [[-21.4, 116.7, RED], [-21, 117.2, PIPE], [-21.9, 117.3, CREAM]] as const) { s.tube([[x, y, z], [x, y + .3, z]], .16, p, 10); s.tube([[x, y + .24, z], [x, y + .25, z]], .15, DARK, 10, true); }
  s.box([-21.5, y, 111.6], [-21, y + .85, 112.1], BOARDS, { bevel: .01 }); s.box([-21.45, y + .85, 111.65], [-21.05, y + 1.05, 112.05], RED, { bevel: .015 }); s.box([-21.32, y + 1.05, 111.83], [-21.18, y + 1.056, 111.87], DARK);
  // the lock-up: a shed of planks against the column, its door a grille; before it a table with dice, and the ladder he was taken from
  const h = SHED, top = y + h.high; s.box([h.x0, y, h.z0], [h.x1, top, h.z0 + .08], BOARDS); s.box([h.x0, y, h.z1 - .08], [h.x1, top, h.z1], BOARDS); s.box([h.x0, top, h.z0 - .15], [h.x1 + .3, top + .08, h.z1 + .15], IRON); s.box([h.x0, y, h.z0 + .08], [h.x0 + .03, top, h.z1 - .08], DARK);
  for (const [a, b] of [[h.z0, h.z0 + .7], [h.z1 - .7, h.z1]] as const) s.box([h.x1 - .08, y, a], [h.x1, top, b], BOARDS); s.box([h.x1 - .08, y + 2.2, h.z0 + .7], [h.x1, top, h.z1 - .7], BOARDS); for (const z of [h.z0 + .7, h.z1 - .7]) s.box([h.x1 - .1, y, z - .05], [h.x1 + .04, y + 2.25, z + .05], IRON);
  s.box([h.x0 + .2, y, h.z0 + .2], [h.x0 + .8, y + .42, h.z1 - .2], BOARDS, { bevel: .01 });
  const { x, z } = DICE; s.tube([[x, y, z], [x, y + .72, z]], .06, IRON, 8); s.tube([[x, y + .72, z], [x, y + .76, z]], .48, BOARDS, 16, true); s.tube([[x, y + .76, z], [x, y + .766, z]], .42, FELT, 16, true); for (const [a, b] of [[-.08, .05], [.06, -.04], [.02, .14]] as const) s.box([x + a, y + .766, z + b], [x + a + .035, y + .801, z + b + .035], BONE); s.tube([[x - .22, y + .766, z - .1], [x - .22, y + .86, z - .1]], .05, RED, 10, true);
  for (const e of [-.22, .22]) s.tube([[22.6 + e, y, h.z0 - .62], [22.6 + e, y + 2.95, h.z0 - .06]], .03, BOARDS, 6, true); for (let i = 1; i < 9; i++) { const k = i / 9.4; s.tube([[22.38, y + 2.95 * k, h.z0 - .62 + .56 * k], [22.82, y + 2.95 * k, h.z0 - .62 + .56 * k]], .018, BOARDS, 5); }
  // the company gate: two posts, a rail to either side, the table with the list, and the lanterns they carry off
  for (const q of [BAR.z0, BAR.z1]) { s.box([BAR.x - .14, y, q - .14], [BAR.x + .14, y + 1.25, q + .14], IRON, { bevel: .02 }); s.box([BAR.x - .17, y, q - .17], [BAR.x + .17, y + .1, q + .17], STONE); }
  for (const [a, b] of [[66.1, BAR.z0 - .14], [BAR.z1 + .14, 74.5]] as const) for (const k of [.5, 1.05]) s.tube([[BAR.x, y + k, a], [BAR.x, y + k, b]], .03, IRON, 6, true); for (const q of [66.1, 74.5]) s.tube([[BAR.x, y, q], [BAR.x, y + 1.05, q]], .035, IRON, 6, true);
  const { x: u, z: v } = LIST; s.box([u - .35, y + .7, v - .6], [u + .35, y + .75, v + .6], BOARDS, { bevel: .008 }); for (const a of [-.28, .28]) for (const b of [-.52, .52]) s.box([u + a - .03, y, v + b - .03], [u + a + .03, y + .7, v + b + .03], IRON); s.box([u - .16, y + .75, v - .2], [u + .2, y + .765, v + .22], PAPER); s.box([u - .165, y + .75, v - .01], [u + .205, y + .772, v + .005], RED); lantern(s, u - .15, y + .77, v + .42, .1);
  s.at([-45.4, y, 67.4], 12, () => { stack(s, 'crates', { seed: 5, count: 3 }); }); for (const [a, b, r] of [[-44.7, 67.1, .19], [-44.9, 67.9, .16], [-44.2, 67.6, .17]] as const) lantern(s, a, y + .02, b, r);
});
/** the chain over the wheel, with its lock */
const chain = (): Shape => drawn((s) => { const x = TROUGH.x1 - .2, m = (TROUGH.z0 + TROUGH.z1) / 2; for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, b = (k + .8) / 12 * Math.PI * 2; s.tube([[x, y + 1.5 + Math.cos(a) * .2, m + Math.sin(a) * .2], [x, y + 1.5 + Math.cos(b) * .2, m + Math.sin(b) * .2]], .024, IRON, 5, true); } s.box([x - .05, y + 1.08, m - .09], [x + .03, y + 1.27, m + .09], BRASS, { bevel: .01 }); s.tube([[x, y + 1.25, m - .05], [x, y + 1.33, m], [x, y + 1.25, m + .05]], .014, IRON, 6); });
const wide = SHED.z1 - SHED.z0 - 1.4;
/** the lock-up's door, its hinge at zero */
const door = (): Shape => { const s = new Shape(); s.at([0, 0, wide / 2], 90, () => { grille(s, { seed: 12, wide, high: 2.18 }); }); return s; };
/** the bar, its hinge at zero; and the chair that holds it up */
const LONG = BAR.z1 - BAR.z0, arm = (): Shape => { const s = new Shape(), n = 8; for (let i = 0; i < n; i++) s.box([-.05, -.06, .1 + i * (LONG - .2) / n], [.05, .06, .1 + (i + 1) * (LONG - .2) / n], i % 2 ? CREAM : RED); s.box([-.12, -.16, -.55], [.12, .16, -.1], IRON, { bevel: .02 }); return s; };
const chair = (): Shape => drawn((s) => { const x = BAR.x - .1, z = BAR.z0 + .55; for (const a of [-.19, .19]) for (const b of [-.19, .19]) s.box([x + a - .02, y, z + b - .02], [x + a + .02, y + (a < 0 ? .95 : .45), z + b + .02], BOARDS); s.box([x - .22, y + .43, z - .22], [x + .22, y + .47, z + .22], RED, { bevel: .01 }); s.box([x - .21, y + .72, z - .2], [x - .17, y + .93, z + .2], BOARDS); });

const block = (x0: number, y1: number, z0: number, x1: number, z1: number): Solid => ({ tone: 'wall', x: (x0 + x1) / 2 - LIES.x, y: y + y1 / 2 - LIES.y, z: (z0 + z1) / 2 - LIES.z, hx: (x1 - x0) / 2, hy: y1 / 2, hz: (z1 - z0) / 2 });
export const solids = (): Solid[] => [
  block(TROUGH.x0, 1, TROUGH.z0, TROUGH.x1, TROUGH.z1), block(-21.5, 1.05, 111.6, -21, 112.1), block(SHED.x0, SHED.high, SHED.z0, SHED.x1, SHED.z1), block(DICE.x - .42, .8, DICE.z - .42, DICE.x + .42, DICE.z + .42),
  ...[BAR.z0, BAR.z1].map((q) => block(BAR.x - .15, 1.25, q - .15, BAR.x + .15, q + .15)), block(BAR.x - .05, 1.1, 66.1, BAR.x + .05, BAR.z0), block(BAR.x - .05, 1.1, BAR.z1, BAR.x + .05, 74.5), block(LIST.x - .35, .8, LIST.z - .6, LIST.x + .35, LIST.z + .6), block(-45.75, 1, 67, -45, 67.8),
];
const lamp = (x: number, h: number, z: number, colour: Lamp['colour'], power: number): Lamp => ({ at: [x - LIES.x, h, z - LIES.z], colour, power, reach: 7, kind: 'lamp' }), WARM = [1, .7, .4] as const;
const LAMPS: readonly Lamp[] = [lamp(-21.3, 2.7, 114, [.6, 1, .85], 16), lamp(25.4, 2.6, 134.6, WARM, 18), lamp(-42.8, 2.4, 70.6, WARM, 18)];

/** the market with its gangs, once they are there */
export function withCamps(l: Looks): Looks {
  const zone = zoneNow(); if (!come()) return { ...l, zone };
  const open: Record<string, boolean> = { 'water-post': false, 'lock-up': false, 'company-gate': false }, far = new THREE.Matrix4().makeTranslation(0, -900, 0), here = new THREE.Matrix4(), turn = new THREE.Matrix4(), seen = (yes: () => boolean) => (_: number, m: THREE.Matrix4): void => { m.copy(yes() ? here : far); };
  let bar: { is(shut: boolean): void } | null = null, swing = 0, up = 0, was = 0; const step = (s: number): number => { const dt = Math.min(.1, Math.max(0, s - was)); was = s; return dt; };
  const movers = [
    { shape: stands(), at: (s: number, m: THREE.Matrix4) => { const dt = step(s); swing += ((open['lock-up'] ? 1 : 0) - swing) * Math.min(1, dt * 4); up += ((open['company-gate'] ? 1 : 0) - up) * Math.min(1, dt * 3); m.identity(); } }, { shape: chain(), at: seen(() => !open['water-post']) }, { shape: chair(), at: seen(() => open['company-gate']!) },
    { shape: door(), at: (_: number, m: THREE.Matrix4) => { m.makeTranslation(SHED.x1 - LIES.x, 0, SHED.z0 + .7 - LIES.z).multiply(turn.makeRotationY(swing * 1.9)); } }, { shape: arm(), at: (_: number, m: THREE.Matrix4) => { m.makeTranslation(BAR.x - LIES.x, 1.02, BAR.z0 - LIES.z).multiply(turn.makeRotationX(-up * 1.2)); } },
  ];
  return {
    ...l, zone, look: { ...l.look!, movers: [...l.look!.movers ?? [], ...movers] }, lamps: [...l.lamps ?? [], ...LAMPS], ground: { ...l.ground, solids: [...l.ground?.solids ?? [], ...solids()] },
    shows(name, how) { if (!(name in open)) return l.shows?.(name, how) ?? false; open[name] = how === 'open'; if (name === 'company-gate') bar?.is(how !== 'open'); return true; },
    async begin(game) {
      const own = await l.begin?.(game), { phys } = game.fight, z = (BAR.z0 + BAR.z1) / 2, body = phys.addStatic([{ x: BAR.x, y: y + .55, z, hx: .06, hy: .55, hz: LONG / 2 - .16 }]); bar = { is(shut) { body.collider(0).setEnabled(shut); } }; bar.is(!open['company-gate']);
      return { ...own, stop() { bar = null; phys.world.removeRigidBody(body); own?.stop?.(); } };
    },
  };
}
