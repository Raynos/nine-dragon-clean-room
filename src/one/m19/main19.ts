// Mission 19, step 7, "The water main" (missions/m16-m20.md, M19): behind the wheels lies the pipe that feeds them, as wide as a cart. All six are open, so it is full, and it
// shakes. He runs along the top of it under the street, and climbs beside it, by bracket and ladder, through the steam it blows after three knocks. On every landing is a grille,
// and through each comes the show. Near the top Shing says goodnight; then the storm doors shut below his feet, and the pipe stops shaking.
//
// A closed place in the free air by Hum Street (closed.ts). Metres, y up: he starts on the pipe at z 0 and runs to -z; the shaft goes up from there, 8 m wide and 30 m high.
import type * as THREE from 'three/webgpu';
import type { Beat, Extra, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { type Cue, type Hazard, Hazards, heroOf, Steam } from '../../kit/hazards';
import { HazardView } from '../../kit/hazard-view';
import type { Set4 } from '../../look/hall/build';
import { P, type Paint, type Shape } from '../../look/hall/paints';
import type { V3 } from '../../look/parts/shape';
import { dice } from '../../look/stand/street';
import type { HoldFace } from '../../move/catches';
import type { Tools } from '../../zone/stories/story';
import { Doorway } from '../m3/where';
import type { Goes } from '../plain';
import { Closed } from './closed';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const MAIN_AT = new Doorway({ x: 47, y: 207, z: -87 }, PI / 2);
export const MAIN = {
  /** the pipe: how thick, how high its middle lies, how high its top is to walk on, and where it goes up */ pipe: { r: 1.1, y: 0.9, top: 2, up: -28.4 },
  /** the tunnel, the shaft, its top */ tunnel: { x: 3, z0: -22, z1: 3, high: 5.2 }, shaft: { x: 4, z0: -30, z1: -22, high: 35 },
  /** the brackets: their middles and tops, half as wide */ brackets: [V(3.3, 3.2, -23.6), V(3.3, 5.3, -26.6), V(3.3, 7.4, -29.2), V(-3.3, 28.6, -25.75)], half: 0.65,
  /** the landings: from, to (x, z), and how high */ landings: [{ x: [-4, 2.6], z: [-27, -22.4], y: 9.5 }, { x: [2.6, 4], z: [-30, -22], y: 18 }, { x: [-4, -2.6], z: [-28.2, -22], y: 18 }, { x: [-4, -1.3], z: [-30, -28.2], y: 26.5 }, { x: [0, 4], z: [-27, -22.4], y: 30.6 }],
  /** the ladders: the block each hangs on, and its face */ ladders: [{ x: [2.6, 4], z: [-25.5, -23.5], y: [9.5, 18], at: V(2.6, 0, -24.5), n: [-1, 0] }, { x: [-4, -2.6], z: [-30, -28.2], y: [18, 26.5], at: V(-3.3, 0, -28.2), n: [0, 1] }], wide: 0.5,
  /** where it blows, which way, how far, and its beat (s) */ steam: [
    { from: V(-2.9, 2.9, -7), dir: V(1, 0, 0), len: 5.6, on: 1.1, off: 1.7, first: 0.8 }, { from: V(2.9, 2.9, -14.5), dir: V(-1, 0, 0), len: 5.6, on: 1.1, off: 1.7, first: 2 },
    { from: V(2.15, 14, -22.1), dir: V(0, 0, -1), len: 3.8, on: 1, off: 2.8, first: 1.5 }, { from: V(-3.9, 22.6, -27.8), dir: V(1, 0, 0), len: 3.2, on: 1, off: 2.8, first: 0.6 },
  ], hatch: V(3, 30.6, -23.1), /** he is put back on his last landing when he is so far under it (m) */ falls: 5.5, /** after the goodnight the doors shut; and so long later the hatch opens (s) */ doors: 2.2,
} as const;
type Leg = { readonly to: Vec; /** 'climb': up the face there; 'leap': he jumps for it */ readonly by: 'run' | 'leap' | 'climb' };
/** the way up, leg by leg: the mark on the screen leads along it, and the hands of the walk go by it */
export const WAY: readonly Leg[] = [
  { to: V(0.35, 2, -23.4), by: 'run' }, { to: V(3.3, 3.2, -23.6), by: 'leap' }, { to: V(3.3, 5.3, -26.6), by: 'leap' }, { to: V(3.3, 7.4, -29.2), by: 'leap' }, { to: V(1.7, 9.5, -26), by: 'leap' }, { to: V(2, 9.5, -24.5), by: 'run' }, { to: V(3.2, 18, -24.5), by: 'climb' },
  { to: V(3.5, 18, -23.4), by: 'run' }, { to: V(-3.4, 18, -23.4), by: 'leap' }, { to: V(-3.3, 18, -27.5), by: 'run' }, { to: V(-3.3, 26.5, -28.9), by: 'climb' }, { to: V(-3.3, 28.6, -25.75), by: 'leap' }, { to: V(0.9, 30.6, -25.4), by: 'leap' }, { to: MAIN.hatch, by: 'run' },
];
const mark = (x: number, y: number, z: number, facing = PI): Mark => ({ at: V(x, y + 0.05, z), facing });
/** the start, and each landing: where he is put after a fall */
export const MAIN_MARKS: Readonly<Record<string, Mark>> = { start: mark(0, 2, 0), /* the pipe's end, before the first leap */ l0: mark(0.3, 2, -22.6), l1: mark(0.5, 9.5, -24.6, PI / 2), l2: mark(3.4, 18, -24.2, -PI / 2), l3: mark(-3.3, 18, -24.4), l4: mark(-3.2, 26.5, -28.9, 0), l5: mark(1.4, 30.6, -25.2, PI / 2) };
const PUTS = ['l1', 'l2', 'l3', 'l4', 'l5'] as const;
/** 1 while it is full and shakes */ export const PIPE = { shakes: 1, t: 0 };

const RUST: Paint = { scan: 'metal-flaking', tint: [0.42, 0.26, 0.18], wet: 0.6, grime: 0.6 }, STEEL: Paint = { scan: 'metal-flaking', tint: [0.42, 0.43, 0.45], wet: 0.7, grime: 0.5 }, SHOW: Paint = { scan: 'plain', tint: [0.5, 0.75, 1], glow: 0.28 };
function pipe(l: Shape): void {
  const { r, y, up } = MAIN.pipe, bend: V3[] = Array.from({ length: 7 }, (_, i) => { const a = (i / 6) * (PI / 2); return [0, y + 1.6 * (1 - Math.cos(a)), up + 1.6 - 1.6 * Math.sin(a)]; }); l.tube([[0, y, 3], ...bend, [0, 35, up]], r, RUST, 28);
  for (let z = 1.5; z > -26; z -= 3.4) l.tube([[0, y, z], [0, y, z - 0.22]], r + 0.07, STEEL, 28, true); for (let h = 4.5; h < 34; h += 3.4) l.tube([[0, h, up], [0, h + 0.22, up]], r + 0.09, STEEL, 28, true);
}
function builds(s: Set4): THREE.Object3D[] {
  const { shape } = s, r = dice(1907), { pipe: { top, up }, tunnel: t, shaft: f, brackets, half: b, landings, ladders, wide, steam, hatch } = MAIN, ROCK: Paint = { scan: 'rock-dark', tint: [1.05, 1, 0.98], wet: 0.6, grime: 0.5 }, DARK = P.dark;
  // the tunnel under the street
  s.floor(-t.x, t.x, 0, t.z0, t.z1, P.stone, 0.5, { wet: true }); for (const k of [-1, 1]) s.box(k < 0 ? -t.x - 1 : t.x, k < 0 ? -t.x : t.x + 1, 0, t.high, t.z0, t.z1, ROCK); s.box(-t.x - 1, t.x + 1, t.high, t.high + 0.8, t.z0, t.z1, ROCK); s.box(-t.x - 1, t.x + 1, -0.5, t.high + 0.8, t.z1, t.z1 + 0.5, DARK);
  for (let z = -2; z > t.z0; z -= 4) { shape.box([-t.x, 0, z - 0.2], [-t.x + 0.25, t.high, z + 0.2], P.iron); shape.box([t.x - 0.25, 0, z - 0.2], [t.x, t.high, z + 0.2], P.iron); shape.box([-t.x, t.high - 0.3, z - 0.2], [t.x, t.high, z + 0.2], P.iron); }
  // the shaft in the rock
  s.floor(-f.x, f.x, 0, f.z0, f.z1, P.stone, 0.5, { wet: true }); for (const k of [-1, 1]) { s.box(k < 0 ? -f.x - 0.6 : f.x, k < 0 ? -f.x : f.x + 0.6, 0, f.high, f.z0 - 0.6, f.z1 + 0.6, ROCK); s.box(k < 0 ? -f.x : t.x, k < 0 ? -t.x : f.x, 0, t.high, f.z1, f.z1 + 0.6, ROCK); }
  s.box(-f.x, f.x, 0, f.high, f.z0 - 0.6, f.z0, ROCK); s.box(-f.x, f.x, t.high, f.high, f.z1, f.z1 + 0.6, ROCK); s.box(-f.x - 0.6, f.x + 0.6, f.high, f.high + 0.6, f.z0 - 0.6, f.z1 + 0.6, DARK);
  for (let i = 0; i < 46; i++) { const e = i % 3, y = 5 + r() * 28, z = f.z0 + r() * 8, x = -3.6 + r() * 7.2, q = 0.25 + r() * 0.45; if (e === 2) shape.box([x - q, y - q, f.z0], [x + q, y + q, f.z0 + q * 0.4], ROCK, { bevel: 0.1 }); else shape.box([e ? f.x - q * 0.35 : -f.x, y - q, z - q], [e ? f.x : -f.x + q * 0.35, y + q, z + q], ROCK, { bevel: 0.1 }); }
  // the pipe is drawn by itself, for it shakes: here it is what he runs on, and what is in his way
  s.box(-0.75, 0.75, 0, top, up + 1, t.z1, RUST, { unseen: true, tone: 'floor' }); s.box(-1, 1, 0, f.high, up - 1, up + 1, RUST, { unseen: true });
  for (const { x, y, z } of brackets) { s.box(x - b, x + b, y - 0.14, y, z - b, z + b, STEEL, { tone: 'floor', bevel: 0.02 }); const w = Math.sign(x) * f.x; for (const e of [-0.45, 0.45]) shape.tube([[x - Math.sign(x) * 0.45, y - 0.12, z + e], [w, y - 1, z + e]], 0.045, P.iron, 8); shape.box([x - b, y - 0.02, z - b], [x + b, y + 0.012, z - b + 0.07], P.brass); shape.box([x - b, y - 0.02, z + b - 0.07], [x + b, y + 0.012, z + b], P.brass); }
  for (const { x: [x0, x1], z: [z0, z1], y } of landings) { s.floor(x0, x1, y, z0, z1, STEEL, 0.18); shape.box([x0, y - 0.32, z0], [x1, y - 0.18, z0 + 0.14], P.iron); shape.box([x0, y - 0.32, z1 - 0.14], [x1, y - 0.18, z1], P.iron); }
  for (const { x: [x0, x1], z: [z0, z1], y: [y0, y1], at, n: [nx, nz] } of ladders) {
    s.box(x0, x1, y0, y1, z0, z1, P.cast); const rung = (a: number, c: number, h0: number, h1: number, d: number): void => { const p = (u: number, o: number): [number, number] => [at.x + nx * o + nz * u, at.z + nz * o + nx * u], [ax, az] = p(a, 0), [bx, bz] = p(c, d); shape.box([Math.min(ax, bx), h0, Math.min(az, bz)], [Math.max(ax, bx), h1, Math.max(az, bz)], P.brass); };
    rung(-wide, -wide + 0.06, y0, y1, 0.1); rung(wide - 0.06, wide, y0, y1, 0.1); for (let h = y0 + 0.3; h < y1; h += 0.32) rung(-wide, wide, h, h + 0.05, 0.08);
  }
  // the mouths that blow, red round the lip, and rust under them
  for (const { from: a, dir: d } of steam) { shape.tube([[a.x - d.x * 0.25, a.y, a.z - d.z * 0.25], [a.x + d.x * 0.12, a.y, a.z + d.z * 0.12]], 0.13, RUST, 16); shape.tube([[a.x + d.x * 0.1, a.y, a.z + d.z * 0.1], [a.x + d.x * 0.2, a.y, a.z + d.z * 0.2]], 0.17, P.red, 16, true); }
  // a grille on every landing, and behind it the show
  const grille = (x: number, y: number, z: number, side: 'x' | 'z', way: 1 | -1): void => {
    const w = 0.75, h = 0.5, q = (u: number, v: number, o: number): V3 => (side === 'x' ? [x + way * o, y + v, z + u] : [x + u, y + v, z + way * o]), box = (u0: number, u1: number, v0: number, v1: number, o0: number, o1: number, p: Paint): void => { const a = q(u0, v0, o0), c = q(u1, v1, o1); shape.box([Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.min(a[2], c[2])], [Math.max(a[0], c[0]), Math.max(a[1], c[1]), Math.max(a[2], c[2])], p); };
    box(-w, w, -h, h, 0, 0.02, SHOW); for (let u = -w; u <= w + 0.01; u += 0.15) box(u - 0.015, u + 0.015, -h, h, 0.03, 0.06, P.iron); box(-w - 0.08, w + 0.08, h, h + 0.08, 0, 0.09, P.iron); box(-w - 0.08, w + 0.08, -h - 0.08, -h, 0, 0.09, P.iron); const l = q(0, 0, 1.5); s.lamp(l, [0.5, 0.75, 1], 9, 10);
  };
  grille(-f.x, 11.2, -24.7, 'x', 1); grille(-f.x, 19.8, -24.4, 'x', 1); grille(-2.4, 28.3, f.z0, 'z', 1); grille(f.x, 32.3, -25.6, 'x', -1);
  for (const [x, y, z, p] of [[-2.5, 4.3, -2.5, 26], [2.5, 4.3, -10.5, 26], [-2.5, 4.3, -18.5, 26], [3.2, 7.6, -22.7, 34], [-2.9, 4.4, -26.4, 30], [0.4, 15.2, -22.6, 24], [3.2, 21, -29, 24], [-2.8, 24.6, -23, 22], [hatch.x, 33.4, -23.2, 40]] as const) s.lamp([x, y, z], [1, 0.62, 0.3], p, 10);
  // the hatch, for the fountain in the show
  shape.box([hatch.x - 0.75, hatch.y, f.z1 - 0.1], [hatch.x + 0.75, hatch.y + 2.1, f.z1], P.red, { bevel: 0.02 }); shape.tube([[hatch.x, hatch.y + 1.1, f.z1 - 0.14], [hatch.x, hatch.y + 1.1, f.z1 - 0.2]], 0.24, P.brass, 20, true); return [];
}
/** the faces he climbs by, in the city's metres */
export const grips = (door = MAIN_AT): HoldFace[] => MAIN.ladders.map(({ at, y: [y0, y1], n: [nx, nz] }, i) => { const p = door.to(at.x, y0, at.z), n = door.dir(nx, nz); return { id: `water main ${i}`, x: p.x, z: p.z, nx: n.x, nz: n.z, half: MAIN.wide, y0: p.y, y1: p.y + y1 - y0 }; });
export const blows = (door = MAIN_AT): Steam[] => MAIN.steam.map(({ from: a, dir: d, len, on, off, first }) => { const w = door.dir(d.x, d.z); return new Steam({ from: door.to(a.x, a.y, a.z), dir: V(w.x, 0, w.z), len, r: 0.55, beat: { on, off, first } }); });
export { builds as mainBuilds };

/** the shaft, its ladders and its steam; while he is in it the city's border leaves him alone */
export class WaterMain extends Closed {
  readonly steam = new Hazards(blows()); private readonly view: HazardView; private readonly follows: Extra;
  constructor(t: Tools, private readonly own: Game) {
    const { catches } = own.hero as unknown as { catches: { grips(n: string, f: readonly HoldFace[]): void; loose(n: string): void } };
    super(t, own, {
      id: 'the water main', at: MAIN_AT, marks: MAIN_MARKS, builds, burns: 0.8, air: () => ({ sky: [0.06, 0.07, 0.09], ground: [0.05, 0.04, 0.035] }),
      movers: [{ draw: pipe, at: (o) => { const { shakes: k, t: u } = PIPE; o.makeTranslation(0.012 * k * Math.sin(u * 71), 0.012 * k * Math.sin(u * 83 + 1), 0); } }],
      holds: (q) => q.x > -6 && q.x < 6 && q.z > -32 && q.z < 5 && q.y > -3 && q.y < 38, turned: (on) => { if (on) catches.grips('the water main', grips()); else catches.loose('the water main'); },
    });
    this.view = new HazardView(this.steam, own.scene, own.fight); this.follows = { draw: (dt) => { if (this.room.on) { PIPE.t += dt; this.view.draw(dt, own.hero.pos, own.camera); } }, stop: () => undefined }; own.extras.add(this.follows);
  }
  override stop(): void { this.own.extras.delete(this.follows); super.stop(); }
}

const HEARD: Partial<Record<Cue['what'], string>> = { knock: 'hit_metal', on: 'blackout_down', hit: 'slap' };
/** which of the landings that is, or -1 */
const landing = (p: Vec): number => MAIN.landings.findIndex(({ x: [x0, x1], z: [z0, z1], y }) => Math.abs(p.y - y) < 0.4 && p.x > x0 - 0.2 && p.x < x1 + 0.2 && p.z > z0 - 0.2 && p.z < z1 + 0.2);
export type Climbs = Goes & { /** the leg he is on (WAY) */ readonly leg: number; readonly steam: readonly Hazard[] };
export const waterMain = (main: Pick<WaterMain, 'steam'>): Beat => ({ game }) => {
  const { hero, fight } = game; let leg = 0, best = -1, word: (() => void) | null = null, said = 0, shut = -1, out = false, over = false; PIPE.shakes = 1; const says = (id: string): void => { word?.(); word = game.says(`m19/water-main.${id}`); };
  main.steam.onCue((c) => { const s = HEARD[c.what]; if (!over && s) (game.sound as (id: string, at?: Vec) => void)(s, MAIN_AT.from(c.at)); });
  const play: Climbs = {
    get leg() { return leg; }, steam: main.steam.all, get to() { return WAY[leg]!.to; },
    use: () => (shut > MAIN.doors && !out && Math.hypot(hero.pos.x - MAIN.hatch.x, hero.pos.z - MAIN.hatch.z) < 1.6 && Math.abs(hero.pos.y - MAIN.hatch.y) < 1 ? { at: V(MAIN.hatch.x, MAIN.hatch.y + 1.1, MAIN.hatch.z), word: 'Open the hatch', press: () => { out = true; game.sound('hatch'); } } : null),
    skip() { if (shut < 0) { best = 4; game.put('l5'); leg = WAY.length - 1; } else out = true; },
    tick(dt) {
      if (fight.fighter.down || hero.dead) return 'lost'; main.steam.tick(dt, [heroOf(fight)]); const p = hero.pos, on = hero.grounded ? landing(p) : -1;
      if (on > best) { best = on; if (said < 1) { said = 1; says('pang'); } else if (said < 2 && on >= 2) { said = 2; says('doors'); } else if (said < 3 && on >= 3) { said = 3; says('goodnight'); } }
      if (best >= 0 && p.y < MAIN.landings[best]!.y - MAIN.falls) { game.put(PUTS[best]!); leg = [5, 7, 9, 11, 13][best]!; return 'on'; }
      // (before the first landing as well: under the brackets it is dark, and there is no way up from there but back over the pipe)
      if (best < 0 && leg >= 1 && hero.grounded && p.y < 0.6) { game.put('l0'); leg = 1; return 'on'; }
      // (the leg after the farthest one whose end he has come to, but never one beyond a landing he has not stood on)
      for (let i = WAY.length - 2; i >= leg; i--) { const { to } = WAY[i]!; if (hero.grounded && Math.abs(p.y - to.y) < 0.5 && Math.hypot(p.x - to.x, p.z - to.z) < 0.75) { leg = i + 1; break; } }
      if (best === 4) { if (shut < 0) { shut = 0; game.sound('groan'); game.sound('wall_fall'); } shut += dt; PIPE.shakes = Math.max(0, 1 - shut / 1.2); }
      return out ? 'done' : 'on';
    },
    stop() { over = true; word?.(); },
  };
  return play;
};
