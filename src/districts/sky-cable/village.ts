// The Hanging Village as one sees it from the lantern car. Its two streets go on up the cliff, row over row to the edge, as plain houses of the city among a thousand others; and the Golden Carp hides
// all that lies lower. So the upper rows are lit along their galleries, dyed cloth hangs down from the edge, and up there two of them wave at whoever rides by. It belongs to the car and not to the
// village (../hanging-village), whose look is given back 130 m away, in the middle of the ride. City metres, measured on the city's own floors.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { GangRole } from '../../hero/gang';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { hung, painted, plain } from '../../look/things/make';
import { Standing } from '../../one/standing';
import { partsOf } from '../../yard/parts';
import { plain as dressed } from '../../zone/shops/stand';

type Run = readonly [from: number, to: number, x: number];
/** each gallery's floor, and its front edge piece by piece: from z, to z, x. (Before them, x -175.5 to -172 at y 374.5 to 388.5, mission 15 has its way: nothing hangs there) */
export const ROWS: readonly (readonly [floor: number, runs: readonly Run[]])[] = [
  [375, [[-155.9, -146.3, -175.7], [-142.1, -139.9, -175.6], [-139.6, -134.9, -175.5]]], [381.3, [[-155.9, -146.3, -176], [-142.1, -139.9, -176], [-139.6, -134.9, -175.9]]],
  [387.5, [[-155.9, -146.3, -176.3], [-142.1, -139.9, -176.3], [-139.6, -134.9, -175.9]]], [393.8, [[-155.9, -146.3, -176.7], [-142.1, -139.9, -176.7], [-139.6, -134.9, -176.1]]],
  [377.1, [[-126, -113.9, -176.8], [-113.6, -108.3, -175.7], [-107.9, -101, -176], [-100.8, -92.1, -178.2], [-91.9, -87.7, -179.4]]], [383.4, [[-126, -116.8, -177.2], [-116.5, -111.2, -176.4], [-110, -104.7, -176], [-103.1, -97.8, -177.1], [-97.1, -91.8, -178.7], [-91.6, -88, -180.2]]],
  [389.6, [[-126, -113.7, -177.6], [-113.4, -108.1, -176.2], [-106.9, -101.6, -177.1], [-100, -94.7, -177.5], [-94.5, -89.6, -180.1]]], /* (the wheel makers' lower walk goes along here: outside its rail, or they hang before his face) */ [395.9, [[-122.8, -116.5, -175.7], [-116.2, -110.9, -175.7], [-109.4, -104.1, -175.7], [-102.8, -97.5, -175.7]]],
];
/** how high over a floor they hang, how far before its edge, and how far apart */
const HIGH = 2.35, OUT = .22, APART = 1.45;
export const LANTERNS: readonly V3[] = ROWS.flatMap(([y, runs]) => runs.flatMap(([a, b, x]) => { const n = Math.max(1, Math.round((b - a) / APART)); return Array.from({ length: n }, (_, i): V3 => { const t = (i + .5) / n; return [x + OUT, y + HIGH - .22 * Math.sin(t * Math.PI), a + (b - a) * t]; }); }));
const AMBER = plain([1, .46, .1], { glow: .62 }), RED = plain([1, .14, .05], { glow: .62 }), GILT = plain([.74, .5, .16]), CORD = plain([.05, .045, .04]);
export function lanterns(s: Shape): void {
  for (const [y, runs] of ROWS) for (const [a, b, x] of runs) s.tube(Array.from({ length: 5 }, (_, i): V3 => [x + OUT, y + HIGH + .36 - .22 * Math.sin(i / 4 * Math.PI), a + (b - a) * i / 4]), .012, CORD, 3);
  LANTERNS.forEach(([x, y, z], i) => { const r = .24; s.tube([[x, y - r, z], [x, y - r * .45, z], [x, y + r * .45, z], [x, y + r, z]], r, i % 5 === 2 ? RED : AMBER, 8, true); for (const k of [-1, 1]) s.tube([[x, y + k * r, z], [x, y + k * r * 1.28, z]], r * .5, GILT, 6, true); });
  // (where the two stand)
  for (const e of [-.4, 1.8]) s.lamp({ at: [FLAG[0] + .1, FLAG[1] + 2.5, FLAG[2] + e], colour: [1, .7, .4], power: 40, reach: 7, kind: 'lamp' });
}

/** lengths of dyed cloth that hang from the edge to dry: x, the top, the middle's z, how long, and the dye. (Lamps burn behind them, or they hung there like black boards) */
const madder = plain([.72, .05, .03], { glow: .07, grime: .3 }), saffron = plain([.85, .33, .04], { glow: .055, grime: .3 }), indigo = plain([.05, .13, .5], { glow: .075, grime: .3 });
export const LENGTHS: readonly { at: V3; long: number; dye: Paint }[] = [
  { at: [-176.5, 399, -132], long: 13, dye: madder }, { at: [-176.4, 399.2, -129.8], long: 11.6, dye: saffron }, { at: [-176.5, 399, -127.6], long: 12.6, dye: indigo },
  { at: [-177.2, 399.4, -165.4], long: 12, dye: saffron }, { at: [-177.2, 399.2, -163.1], long: 13, dye: madder },
];
const WIDE = 1.85, turn = new THREE.Euler();
/** a flag on a long pole, and who stands beside it */
export const FLAG: V3 = [-177.75, 395.95, -118.4];
export interface Moves { shape: Shape; at(s: number, m: THREE.Matrix4): void }
export function moving(): Moves[] {
  const cloths = LENGTHS.map(({ at: [x, y, z], long, dye }, i): Moves => {
    const s = new Shape(); hung(s, [-WIDE / 2, WIDE / 2], 0, long, 0, dye, { folds: 3, deep: .13, seed: i * 3 + 1, fine: .5 }); s.tube([[-WIDE / 2 - .2, .03, 0], [WIDE / 2 + .2, .03, 0]], .045, CORD, 5);
    // (long cloth swings slowly, and twists a little as it does)
    return { shape: s, at: (t, m) => { const gust = .5 + .5 * Math.sin(t * .31 + i * .7) * Math.sin(t * .19 + 1.1); m.makeRotationFromEuler(turn.set(-.012 - .055 * gust * (1 + Math.sin(t * .87 + i * 1.3)) / 2, Math.PI / 2 + .1 * gust * Math.sin(t * .6 + i), .012 * Math.sin(t * .8 + i * 2), 'YXZ')).setPosition(x, y, z); } };
  });
  const s = new Shape(); s.tube([[0, 0, 0], [0, 5, 0]], .04, painted([.4, .28, .12]), 6, true); for (const e of [0, 1]) s.box([.03, 2.9 + e * .95, -.012], [3.3, 3.85 + e * .95, .012], e ? plain([1, .45, .06], { glow: .14 }) : plain([.95, .08, .04], { glow: .16 }));
  return [...cloths, { shape: s, at: (t, m) => { /* (leaning out over the drop, and swung from side to side) */ m.makeRotationFromEuler(turn.set(.62 * Math.sin(t * 2.3), .5 * Math.sin(t * 2.3 + .9), -.45, 'YXZ')).setPosition(...FLAG); } }];
}

/** m from the lens: further off nobody sees them */
const SEEN = 135;
export const WAVERS: readonly { role: GangRole; x: number; z: number }[] = [
  { role: { seed: 3011, params: { sex: 0, age: 57, height: 1.7, build: .2, muscle: .2, skin: .5 }, outfit: dressed([.62, .1, .05], { trousers: [.08, .08, .11], hair: { col: [.3, .29, .28], style: 'short' } }) }, x: FLAG[0] - .4, z: FLAG[2] + .5 },
  { role: { seed: 3022, params: { height: 1.3, build: -.6, muscle: -.3, sex: 1, age: 10, skin: .45, headScale: 1.14 }, outfit: dressed([.75, .5, .1], { trousers: [.1, .13, .24], hair: { col: [.02, .017, .015], style: 'bun' } }) }, x: FLAG[0] - .35, z: FLAG[2] + 1.5 },
];
/** They look at the car as long as it goes, and their hands go with it */
export function wavers(game: Game, car: () => { x: number; y: number; z: number }): { tick(dt: number): void; draw(dt: number): void; stop(): void } {
  const group = new THREE.Group(), all: Standing[] = []; let over = false, asked = false; group.name = 'who waves from the village'; group.visible = false;
  const near = (): boolean => { const { x, y, z } = game.camera.position; return Math.hypot(x - FLAG[0], y - FLAG[1], z - FLAG[2]) < SEEN; };
  const comes = (): void => { asked = true; game.scene.add(group); void Promise.all(WAVERS.map((w) => partsOf(w.role).catch(() => undefined))).then(async (parts) => { for (const [i, w] of WAVERS.entries()) { const p = parts[i], make = await Standing.making(group, w.role, { x: w.x, y: FLAG[1], z: w.z, facing: Math.PI / 2 }, p ? { parts: p } : {}); if (over) return; const s = make(); s.looks = car; s.speaks = () => true; game.light.edge?.on(s.body.group); all.push(s); } }); };
  return {
    tick(dt) { if (group.visible) for (const s of all) s.tick(dt); },
    draw(dt) { if (typeof document === 'undefined') return; const on = group.visible = near(); if (!on) return; if (!asked) comes(); for (const s of all) s.draw(dt); },
    stop() { over = true; for (const s of all) s.stop(); group.removeFromParent(); },
  };
}
