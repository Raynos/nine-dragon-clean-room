// Under the garden (missions/m16-m20.md, M17, 5): a stair down into the dark, a gallery of iron grating, two doors side by side, and at its end the long cell where
// eleven people have not seen the sun for months. Its own metres: the stair comes down at +z, he goes to -z, the doors are at -x.
import type { Beat, BuildPlace, Game, Lens, Mark, Playing } from '../../../pages/one/types';
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { among } from '../among';
import { flat, once, shot } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { FEI, YUN } from '../m4/folk';
import { Shape, type Paint } from '../../look/hall/paints';
import { headed, type Standing } from '../standing';
import { onHerBack } from './garden';
import { COOK_BODY, cookThings, LONG_BEARS, LONG_CELL } from './folk';
import { stands } from './people';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), PI = Math.PI;
/** half the gallery, how high; the two doors (their middles, half their width); the last door, and the long cell behind it */
export const CELLS = { hx: 1.5, high: 3, from: 7, yun: -1.6, fei: -5, half: 0.55, deep: 2.6, end: -9, long: { hx: 2.6, to: -20 } } as const;
/** 0 shut to 1 open: Yun's, Fei's, the last one */
export const OPEN = [0, 0, 0];
export const cells: BuildPlace = () => {
  const s = new Set4(), { shape } = s, { hx, high: H, from, yun, fei, half, deep, end, long } = CELLS, WALL: Paint = { scan: 'concrete-boards', tint: [0.5, 0.52, 0.5], wet: 0.6, grime: 0.8 }, IRON: Paint = { scan: 'metal-flaking', tint: [0.34, 0.33, 0.31], wet: 0.5, grime: 0.7 }, GRATE: Paint = { scan: 'metal-sheet', tint: [0.24, 0.24, 0.24], wet: 0.6, grime: 0.6 }, DARK: Paint = { scan: 'plain', tint: [0.01, 0.01, 0.012] }; OPEN.fill(0);
  s.floor(-hx, hx, 0, end - 0.3, from, DARK, 0.4); for (let z = end; z < from; z += 0.16) shape.box([-hx, 0, z], [hx, 0.02, z + 0.035], GRATE); for (let x = -hx; x <= hx; x += 0.5) shape.box([x - 0.012, 0, end], [x + 0.012, 0.022, from], GRATE);
  s.stair(-hx, hx, 0, from, 1, 12, 0.19, 0.3, WALL); s.box(-hx, hx, 0, 7, from + 3.6, from + 3.9, WALL); s.box(hx, hx + 0.3, 0, 7, end - 0.3, from + 3.9, WALL); shape.box([-hx, H, end], [hx, H + 0.2, from], WALL);
  // the wall with the two doors, and a cell behind each
  for (const [a, b] of [[end - 0.3, fei - half], [fei + half, yun - half], [yun + half, from + 3.9]] as const) s.box(-hx - 0.3, -hx, 0, a > 0 || b > 6 ? 7 : H, a, b, WALL);
  for (const z of [fei, yun]) { s.box(-hx - 0.3, -hx, 2.1, H, z - half, z + half, WALL); s.floor(-hx - deep, -hx, 0, z - 1.3, z + 1.3, WALL, 0.4); s.box(-hx - deep - 0.3, -hx - deep, 0, H, z - 1.3, z + 1.3, WALL); for (const k of [-1, 1]) s.box(-hx - deep, -hx - 0.3, 0, H, z + k * 1.3 - 0.08, z + k * 1.3 + 0.08, WALL); shape.box([-hx - deep, H - 0.4, z - 1.3], [-hx, H, z + 1.3], WALL); s.box(-hx - deep, -hx - deep + 0.7, 0.36, 0.44, z - 1.1, z + 1.1, IRON); shape.lamp({ at: [-hx - 1.1, 2.3, z], colour: [0.8, 0.9, 1], power: 7, reach: 5, kind: 'lamp' }); shape.box([-hx - 1.25, 2.5, z - 0.1], [-hx - 0.95, 2.58, z + 0.1], { scan: 'plain', tint: [0.8, 0.9, 1], glow: 0.6 }); }
  // the last door and the long cell: benches, and one high slit with the grey morning in it
  s.box(-hx, -0.7, 0, H, end - 0.3, end, WALL); s.box(0.7, hx, 0, H, end - 0.3, end, WALL); s.box(-0.7, 0.7, 2.2, H, end - 0.3, end, WALL); const { hx: w, to } = long; s.floor(-w, w, 0, to, end - 0.3, WALL, 0.4, { wet: true }); for (const k of [-1, 1]) { s.box(k < 0 ? -w - 0.3 : w, k < 0 ? -w : w + 0.3, 0, H, to, end - 0.3, WALL); s.box(k < 0 ? -w : w - 0.5, k < 0 ? -w + 0.5 : w, 0.38, 0.46, to + 0.4, end - 1, IRON); s.box(k < 0 ? -w : hx, k < 0 ? -hx : w, 0, H, end - 0.35, end - 0.05, WALL); }
  s.box(-w, w, 0, H, to - 0.3, to, WALL); shape.box([-w, H, to], [w, H + 0.2, end - 0.3], WALL); shape.box([-1.5, 2.45, to - 0.02], [1.5, 2.7, to + 0.02], { scan: 'plain', tint: [0.75, 0.86, 1], glow: 0.7 }); shape.lamp({ at: [0, 2.4, to + 0.7], colour: [0.75, 0.86, 1], power: 26, reach: 10, kind: 'lamp' }); s.lamp([1.2, 2.7, end - 2], [1, 0.78, 0.5], 9, 7); s.lamp([1.35, 2.5, 3.4], [1, 0.76, 0.46], 12, 8); s.lamp([1.35, 2.5, -3.3], [1, 0.76, 0.46], 14, 8);
  // three leaves of iron with a slot in each; what is shut is solid too, until the beat takes it away (`walls`)
  const leaf = (wide: number): Shape => { const l = new Shape(); l.box([-0.035, 0, 0], [0.035, 2.1, wide], IRON, { bevel: 0.012 }); for (const y of [0.35, 1.7]) l.box([-0.06, y, 0.02], [0.06, y + 0.09, wide - 0.02], IRON); l.box([-0.045, 1.42, wide * 0.32], [0.045, 1.52, wide * 0.68], DARK); return l; };
  const doors = [yun, fei].map((z, i) => ({ shape: leaf(half * 2), at: (_t: number, m: THREE.Matrix4) => { m.makeRotationY(1.75 * OPEN[i]!).setPosition(-hx - 0.12, 0, z - half); } })), last = { shape: leaf(1.4), at: (_t: number, m: THREE.Matrix4) => { m.makeRotationY(PI / 2 + 1.6 * OPEN[2]!).setPosition(-0.7, 0, end - 0.12); } };
  const mark = (x: number, z: number, facing = PI): Mark => ({ at: V(x, 0.05, z), facing });
  return { look: { shapes: { all: shape }, wet: s.wet, movers: [...doors, last] }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, lights: { clock: 5.4, open: 0.05, faces: 1.1 }, gone: -3, marks: { start: mark(0, 5.6), doors: mark(0.55, -3.2, -PI / 2), long: mark(0, end + 1.6), in: mark(0, end - 2.2) }, box: { min: V(-hx - deep, -0.5, to), max: V(w, 2.4, from + 3) } };
};
const cast = once((game: Game) => {
  const { hx, yun, fei, end, long } = CELLS, add = (r: Parameters<typeof stands>[1], x: number, z: number, facing: number): Standing => stands(game, r, { x, y: 0, z, facing }), y = add(YUN, -hx - 1.5, yun, PI / 2), f = add(FEI, -hx - 1.5, fei, PI / 2), eleven = [COOK_BODY, ...LONG_CELL].map((r, i) => add(r, i ? (i % 2 ? -1 : 1) * (0.7 + (i % 3) * 0.55) : 0.2, i ? end - 5 - Math.floor(i / 2) * 1.05 : end - 4.1, 0)); void long;
  LONG_BEARS.forEach((b, i) => { eleven[i + 1]!.bears = b; }); cookThings(eleven[0]!.body); if (typeof document !== 'undefined') { void headed(y.body, 'yun'); void headed(f.body, 'fei'); } return { yun: y, fei: f, eleven };
});
const opens = (i: number, dt: number): boolean => { OPEN[i] = Math.min(1, OPEN[i]! + dt / 0.8); return OPEN[i]! >= 1; };
/** Yun's first, then Fei's */
export const doors: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const c = cast(game), { hero } = game, { hx, yun, fei } = CELLS, at = [V(-hx, 1.1, yun), V(-hx, 1.1, fei)]; let n = 0, going = -1, left = false; c.yun.looks = c.fei.looks = () => hero.pos;
  return {
    hands: 'walk', get to() { return n < 2 ? V(-hx + 0.8, 0, at[n]!.z) : null; }, skip() { left = true; }, use: () => (n < 2 && going < 0 && Math.hypot(hero.pos.x + hx, hero.pos.z - at[n]!.z) < 1.8 ? { at: at[n]!, word: 'Unlock the door', press() { going = n; game.sound('hatch', at[n]!); } } : null),
    tick(dt: number) { if (left) { OPEN[0] = OPEN[1] = 1; return 'done'; } if (going >= 0 && opens(going, dt)) { const w = going ? c.fei : c.yun; w.goes(-0.55, at[going]!.z + (going ? 0.4 : -0.6), going ? 0 : PI, 1.1); going = -1; n++; } return n >= 2 && !c.fei.walking ? 'done' : 'on'; }, stop() { c.yun.looks = c.fei.looks = null; },
  } as unknown as Playing;
};
/** They have taken Fei's boots. Yun looks at her feet, turns round and crouches; and when she stands up with her she stops. Fei is lighter than she was */
export const onHerBackBeat: Beat = ({ game }) => {
  OPEN[0] = OPEN[1] = 1; game.put('doors'); const c = cast(game); c.yun.put(-0.55, -2.7, PI); c.fei.put(-0.55, -4.1, 0); const talk = among(game, 'm17/cells', { yun: c.yun, fei: c.fei }, 'fei', 'yun'); let line: string | null = null, up = false; const lifts = (): void => { if (up) return; up = true; c.yun.st.mode = 'move'; onHerBack(c.yun, c.fei); };
  return { hands: 'none', skip: () => talk.skip?.(), draw: (dt: number, k: number) => talk.draw?.(dt, k), lens: (dt: number) => talk.lens?.(dt) ?? null, tick(dt: number) { if (game.line !== line) { line = game.line; if (line?.endsWith('on')) { c.yun.put(-0.55, -3.3, 0); c.yun.st.mode = 'cower'; } else if (line?.endsWith('eat')) lifts(); } return talk.tick(dt); }, stop() { talk.stop(); lifts(); } } as unknown as Playing;
};
/** Then the long cell at the end: eleven people, grey from no sun, already standing */
export const longCell: Beat = ({ game, fresh }) => {
  OPEN[0] = OPEN[1] = 1; if (fresh) game.put('long'); const c = cast(game), { hero } = game, door = V(0, 1.1, CELLS.end), cook = c.eleven[0]!; if (!c.yun.st.load) onHerBack(c.yun, c.fei); c.yun.goes(1, CELLS.end + 2.6, PI, 1.2); for (const s of c.eleven) s.looks = () => hero.pos; let going = false, talk: Playing | null = null; const begins = (): void => { OPEN[2] = 1; game.put('in'); talk = among(game, 'm17/long-cell', { 'm17-cook': cook }, 'm17-cook'); };
  return {
    get hands() { return talk || going ? 'none' as const : 'walk' as const; }, get to() { return talk || going ? null : V(0, 0, CELLS.end + 1.1); }, skip() { if (talk) talk.skip?.(); else begins(); }, use: () => (!talk && !going && flat(hero.pos, door) < 2 ? { at: door, word: 'Unlock the door', press() { going = true; game.sound('hatch', door); } } : null),
    draw: (dt: number, k: number) => talk?.draw?.(dt, k), tick(dt: number) { if (talk) return talk.tick(dt); if (going && opens(2, dt)) begins(); return 'on'; }, lens(dt: number): Lens | null { return talk ? talk.lens?.(dt) ?? null : going ? shot(V(0.8, 1.7, CELLS.end + 2.6), V(0, 1.2, CELLS.end - 3), 50) : null; }, stop() { talk?.stop(); for (const s of c.eleven) s.looks = null; },
  } as unknown as Playing;
};
