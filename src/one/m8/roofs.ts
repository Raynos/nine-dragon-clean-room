// Mission 8, step 5, "Over the roofs" (missions/m06-m10.md): the sun goes, the temple's gates are being chained, so he goes in at the top. Four roofs in a
// row, a guard or two on the ridge of each, and between the second and the third nothing but the great hall's wall to run along.
//
// Metres, y up, in the roofs' own measure: 0 is the great flat roof they stand on, and he runs to -z. The city has no such roofs over Temple Street, so they are a closed place of the
// mission's own (closed.ts), high in free air, there only while he is on them.
import type { Beat, Game, Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Foe } from '../../foes/foe';
import { CREW } from '../../foes/clips/crew';
import { send } from '../../foes/kinds';
import { steamMesh, type Steam } from '../../look/parts/steam';
import { dice } from '../../look/stand/street';
import { Set4 } from '../../look/hall/build';
import { P, type Paint, type V3 } from '../../look/hall/paints';
import { once } from '../m2/talks';
import type { Goes } from '../plain';
import { Standing } from '../standing';
import type { Nav } from '../../foes/nav';
import { Doorway } from '../m3/where';
import type { Built } from './closed';
import { clouds } from './yard';

const PI = Math.PI, at = (x: number, y: number, z: number, facing = PI): Mark => ({ at: { x, y, z }, facing });
/** a course of tiles: he goes up them as up a stair */
const RISE = 0.15, RUN = 0.46, HALF = 0.5;
/** A roof: its ridge runs along `along` through the middle (x, z), `n` courses fall off to each side, and it is `long` from end to end */
export interface Roof { x: number; z: number; along: 'x' | 'z'; long: number; n: number; ridge: number }
export const ROOFS = {
  first: { x: 0, z: -5.5, along: 'z', long: 18, n: 8, ridge: 6 }, second: { x: -2.4, z: -21, along: 'x', long: 11.2, n: 8, ridge: 5.9 },
  third: { x: -1.4, z: -42.9, along: 'z', long: 12.6, n: 8, ridge: 6 }, temple: { x: -1.4, z: -56.4, along: 'x', long: 15, n: 10, ridge: 7.9 },
} as const satisfies Record<string, Roof>;
export const wide = (r: Roof): number => HALF + r.n * RUN, eave = (r: Roof): number => r.ridge - r.n * RISE;
/** the great hall's wall: its face, from where to where, and how high */
export const WALL = { x: 3.2, from: -17, to: -40, high: 11.5 } as const;
/** the opening the smoke of the coils goes out by, and he in */
export const HATCH = { x: -1.4, y: ROOFS.temple.ridge, z: -56.4, half: 0.95 } as const;
/** Where he stands again after a fall: on the roof he had reached, more than two metres from every edge, and he looks where it goes on (from the second at the wall he is to run along) */
export const BACK: readonly Mark[] = [at(0, 6, 1.2), at(0.6, ROOFS.second.ridge - 3 * RISE, -19.2, Math.atan2(2, -5.4)), at(-1.4, 6, -39.4), at(-1.4, ROOFS.temple.ridge - 6 * RISE, -53.5)];
/** so many falls from one roof, and he gets up on the next: whoever doesn't find the way over a gap is not kept there */ export const FALLS = 3;
export const fell = (been: { roof: number; falls: number }): void => { if (++been.falls >= FALLS && been.roof < BACK.length - 1) { been.roof++; been.falls = 0; } };
/** the guards, and the roof each of them keeps */
export const GUARDS: readonly { kind: 'baton' | 'shield'; roof: number; at: Mark }[] = [
  { kind: 'baton', roof: 0, at: at(0, 6, -8.5, 0) }, { kind: 'shield', roof: 1, at: at(-0.6, 5.9, -21, 0) }, { kind: 'baton', roof: 1, at: at(-4, 5.9, -21, 0.5) }, { kind: 'baton', roof: 2, at: at(-1.4, 6, -45.5, 0) },
];
/** which of the four roofs is under this place */
export const roofOf = (p: { z: number }): number => (p.z > -15 ? 0 : p.z > -31 ? 1 : p.z > -50.4 ? 2 : 3);

const flat = (tint: readonly [number, number, number], glow = 0): Paint => ({ scan: 'plain', tint, wet: 0, ...(glow ? { glow } : {}) });
const GLAZE = { ...P.tiles, tint: [0.5, 0.62, 0.5] } as Paint, WARM = flat([1, 0.6, 0.28], 0.4);
/** a temple hall under its roof: red posts, plaster between them, and lit paper windows. `far`: nobody comes there, he only sees it */
export function hall(s: Set4, r: Roof, tiles: Paint, far = false): void {
  const { shape } = s, w = wide(r), l = r.long / 2, x = r.along === 'x', low = eave(r);
  // u goes along the ridge, v across it
  const box = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, p: Paint, ghost = far, bevel = 0): void => { if (x) s.box(r.x + u0, r.x + u1, y0, y1, r.z + v0, r.z + v1, p, { ghost, clear: ghost, bevel }); else s.box(r.x + v0, r.x + v1, y0, y1, r.z + u0, r.z + u1, p, { ghost, clear: ghost, bevel }); };
  const to = (u: number, y: number, v: number): V3 => (x ? [r.x + u, y, r.z + v] : [r.x + v, y, r.z + u]);
  box(-l, l, r.ridge - 0.34, r.ridge, -HALF, HALF, tiles, far, 0.05);
  for (const side of [-1, 1]) for (let i = 0; i < r.n; i++) { const a = side * (HALF + i * RUN - 0.06), b = side * (HALF + (i + 1) * RUN), top = r.ridge - (i + 1) * RISE; box(-l, l, top - 0.24, top, Math.min(a, b), Math.max(a, b), tiles, far, 0.04); }
  // (the round tiles run down over the courses: they are seen, and no foot meets them)
  if (!far) for (let u = -l + 0.3; u < l; u += 0.62) for (const side of [-1, 1]) shape.tube([to(u, r.ridge - RISE - 0.015, side * (HALF + 0.1)), to(u, low - 0.03, side * (w + 0.05))], 0.055, tiles, 6);
  // the ridge's ends turn up, and so do the corners of the eaves
  for (const e of [-1, 1]) { shape.tube([to(e * (l - 0.5), r.ridge + 0.02, 0), to(e * (l + 0.1), r.ridge + 0.2, 0), to(e * (l + 0.42), r.ridge + 0.72, 0), to(e * (l + 0.3), r.ridge + 0.98, 0)], 0.1, P.red, 8, true); for (const v of [-1, 1]) shape.tube([to(e * (l - 0.7), low + 0.02, v * (w - 0.1)), to(e * (l + 0.1), low + 0.06, v * (w + 0.12)), to(e * (l + 0.55), low + 0.42, v * (w + 0.5))], 0.075, P.red, 6, true); }
  // under it: walls set back, posts, a beam, and paper windows with the light of the hall behind them
  const wl = l - 0.7, wv = w - 0.95; box(-wl, wl, 0, low - 0.1, -wv, wv, P.plaster); box(-l + 0.15, l - 0.15, low - 0.42, low - 0.2, -w + 0.3, w - 0.3, P.red, true);
  for (const side of [-1, 1]) for (let u = -wl; u <= wl + 0.01; u += (2 * wl) / Math.max(2, Math.round(wl / 1.5))) { box(u - 0.13, u + 0.13, 0, low - 0.3, side * (w - 0.6) - 0.13, side * (w - 0.6) + 0.13, P.red, true); if (u + 1.4 < wl) { const f = side * wv; box(u + 0.7, u + 1.9, low - 2.4, low - 1.1, Math.min(f, f + side * 0.03), Math.max(f, f + side * 0.03), WARM, true); for (const k of [0.7, 1.1, 1.5, 1.9]) box(u + k - 0.025, u + k + 0.025, low - 2.4, low - 1.1, Math.min(f, f + side * 0.07), Math.max(f, f + side * 0.07), P.wood, true); } }
}

/** The houses of the city round a place, with their floors, their windows and what stands on their roofs. It stands `mid.y` high, less two metres. `low`: in that direction (rad, from +z to +x) they are low */
export function skyline(shape: Set4['shape'], r: () => number, mid: Vec, low: (a: number) => boolean, WALLS: readonly Paint[] = [P.plaster, P.pink, P.teal, P.cast]): void {
  for (let i = 0; i < 58; i++) {
    const a = (i / 58) * 2 * PI + r() * 0.08, west = low(a), d = 54 + (i % 3) * 16 + r() * 6, x = mid.x + Math.sin(a) * d, z = mid.z + Math.cos(a) * d * 1.15, w = 3 + r() * 4, h = west ? 4 + r() * 4 : 12 + (i % 3) * 9 + r() * 14, paint = WALLS[Math.floor(r() * WALLS.length)]!, sx = -Math.sign(x - mid.x), sz = -Math.sign(z - mid.z);
    shape.box([x - w, mid.y - 2, z - w], [x + w, h, z + w], paint); shape.box([x - w - 0.2, h, z - w - 0.2], [x + w + 0.2, h + 0.35, z + w + 0.2], P.cast); shape.box([x - w * 0.6, h, z - w * 0.5], [x + w * 0.2, h + 2.2, z + w * 0.4], paint); shape.tube([[x + w * 0.55, h + 0.3, z], [x + w * 0.55, h + 2, z]], 0.85, P.iron, 12, true); for (const m of [-0.5, 0.35]) shape.tube([[x + w * m, h, z + w * 0.7], [x + w * m, h + 3 + r() * 3, z + w * 0.7]], 0.05, P.iron, 5);
    for (let y = mid.y < -5 ? 2.6 - 2.9 * 5 : 2.6; y < h - 1.6; y += 2.9) {
      // a ledge at every floor, windows in rows, and here and there a cage or a balcony before one
      shape.box([x - w - 0.09, y - 0.55, z - w - 0.09], [x + w + 0.09, y - 0.4, z + w + 0.09], P.cast);
      const face = (u: number, out: number, y0: number, y1: number, wide: number, p: Paint, on: 'x' | 'z'): void => { if (on === 'x') shape.box([x + Math.min(sx * w, sx * (w + out)), y0, z + u], [x + Math.max(sx * w, sx * (w + out)), y1, z + u + wide], p); else shape.box([x + u, y0, z + Math.min(sz * w, sz * (w + out))], [x + u + wide, y1, z + Math.max(sz * w, sz * (w + out))], p); };
      for (const on of ['x', 'z'] as const) for (let u = -w + 0.7; u < w - 1.3; u += 1.75) { const k = r(); face(u, 0.04, y, y + 1.35, 1.1, k < 0.4 ? WARM : P.dark, on); if (k > 0.72) face(u - 0.15, 0.6, y - 0.4, y + 0.35, 1.4, k > 0.86 ? P.iron : P.planks, on); }
    }
  }
}

export function tops(s: Set4, out: (x: number, y: number, z: number) => V3 = (x, y, z) => [x, y, z]): Built {
  const { shape } = s, r = dice(881), { first, second, third, temple } = ROOFS;
  s.floor(-60, 60, 0, -110, 40, P.paving, 1); for (const h of [first, second, third]) hall(s, h, P.tiles); hall(s, temple, GLAZE);
  // the great hall's wall. Soles have left their marks along it: he is not the first who runs here
  s.box(WALL.x, WALL.x + 1.2, 0, WALL.high, WALL.to, WALL.from, P.pink); s.box(WALL.x - 0.3, WALL.x + 1.5, WALL.high, WALL.high + 0.2, WALL.to - 0.2, WALL.from + 0.2, P.tiles, { ghost: true, clear: true }); shape.box([WALL.x - 0.03, 0, WALL.to], [WALL.x, 1.2, WALL.from], P.stone);
  for (let z = -25.6; z > -36.5; z -= 0.62 + r() * 0.3) { const y = 5 + r() * 0.45, l = 0.16 + r() * 0.3; shape.box([WALL.x - 0.004, y, z - l], [WALL.x, y + 0.05 + r() * 0.05, z + l], { ...P.pink, tint: [0.5, 0.42, 0.38] }); } for (let z = WALL.from - 2; z > WALL.to; z -= 4.4) shape.box([WALL.x - 0.12, 0, z - 0.14], [WALL.x, WALL.high, z + 0.14], P.red);
  // a bell on the second roof's end
  { const x = second.x - 4.6, y = second.ridge, z = second.z, bronze = flat([0.3, 0.24, 0.13]); for (const d of [-0.62, 0.62]) shape.tube([[x, y - 0.2, z + d], [x, y + 1.9, z + d]], 0.07, P.red, 10, true); shape.box([x - 0.1, y + 1.85, z - 0.85], [x + 0.1, y + 2.02, z + 0.85], P.red); for (const [y0, y1, a] of [[1.55, 1.68, 0.15], [1.4, 1.55, 0.25], [0.95, 1.4, 0.3], [0.75, 0.95, 0.35]] as const) shape.tube([[x, y + y0, z], [x, y + y1, z]], a, bronze, 18, true); s.box(x - 0.36, x + 0.36, y, y + 2, z - 0.7, z + 0.7, P.red, { unseen: true, clear: true }); }
  // the opening over the coils: a low frame, red light in it
  { const { x, y, z, half: h } = HATCH; for (const [x0, x1, z0, z1] of [[-h, h, h - 0.12, h], [-h, h, -h, -h + 0.12], [-h, -h + 0.12, -h, h], [h - 0.12, h, -h, h]] as const) s.box(x + x0, x + x1, y - 0.2, y + 0.42, z + z0, z + z1, P.red, { clear: true }); shape.box([x - h + 0.1, y + 0.01, z - h + 0.1], [x + h - 0.1, y + 0.03, z + h - 0.1], flat([1, 0.3, 0.1], 0.55)); shape.lamp({ at: [x, y + 0.7, z], colour: [1, 0.5, 0.24], power: 46, reach: 9, kind: 'lamp' }); }
  // down on the left the gates, shut, with the chain across them, and the lantern of the men who did it
  { const z = -33, x = -13; s.box(x - 5, x + 5, 0, 4.4, z - 1, z, P.pink, { ghost: true }); shape.box([x - 5.3, 4.4, z - 1.3], [x + 5.3, 4.6, z + 0.3], P.tiles); for (const k of [-1, 1]) { shape.box([x + Math.min(0.03 * k, 1.7 * k), 0, z], [x + Math.max(0.03 * k, 1.7 * k), 3.4, z + 0.09], P.red); shape.tube([[x + k * 1.2, 1.9, z + 0.12], [x + k * 0.5, 1.45, z + 0.17], [x, 1.35, z + 0.18]], 0.045, P.iron, 6); } s.lamp([x + 2.3, 2.7, z + 0.4], [1, 0.72, 0.42], 26, 9); }
  // lanterns along his way, under the eaves and on the ridge
  for (const [x, y, z] of [[0, 4.2, -15.1], [-5.8, 4, -16.2], [2.6, 7.2, -24], [2.6, 7.2, -37.6], [-1.4, 6.2, -50.2]] as const) { s.lamp([x, y, z], [1, 0.62, 0.3], 16, 8); if (y > 7) { shape.tube([[WALL.x, y + 0.42, z], [x, y + 0.42, z]], 0.025, P.iron); shape.tube([[x, y + 0.42, z], [x, y + 0.1, z]], 0.01, P.iron, 5); } }
  // more halls on both sides, and behind them the houses of the city with their windows
  for (const [x, z, along, long, n, ridge] of [[-13, -8, 'z', 14, 7, 4.8], [11.5, -4, 'z', 16, 8, 6.4], [-15, -22, 'x', 9, 6, 4.4], [14, -28, 'z', 20, 9, 10.5], [-15, -47, 'z', 15, 8, 5.4], [13, -52, 'z', 14, 8, 6.2], [-24, -30, 'z', 18, 8, 6.8], [2, 14, 'x', 16, 8, 5.2]] as const) hall(s, { x, z, along, long, n, ridge }, n === 9 ? GLAZE : P.tiles, true);
  // (to the west they are low: from there the last sun comes over the roofs)
  skyline(shape, r, { x: 0, y: 0, z: -28 }, (a) => Math.sin(a) < -0.45);
  const smoke: Steam[] = [{ at: [HATCH.x, HATCH.y + 0.2, HATCH.z], high: 5, wide: 1, thick: 0.8 }, { at: [-13, 4.8, -10], high: 4, wide: 0.7, thick: 0.5 }, { at: [14, 10.5, -30], high: 5, wide: 0.9, thick: 0.5 }, { at: [-15, 5.4, -46], high: 4, wide: 0.7, thick: 0.5 }], wisps = steamMesh(smoke.map((q) => ({ ...q, at: out(...q.at as [number, number, number]) })), shape.lamps.map((l) => ({ ...l, at: out(...l.at as [number, number, number]) })), clouds());
  return { things: [], city: [wisps.mesh], lamps: shape.lamps, draw(dt) { wisps.time.value += dt; } };
}
export const MARKS: Readonly<Record<string, Mark>> = { start: BACK[0]!, hatch: at(HATCH.x, HATCH.y, HATCH.z) };
/** where he may be, down to the court he falls into */ export const BOX = { min: { x: -30, y: -1, z: -80 }, max: { x: 24, y: 24, z: 20 } } as const;
/** and where those walk who fight on them */ export const WAYS = { min: { x: -8.5, y: 2, z: -62 }, max: { x: WALL.x, y: 10, z: 4 } } as const;
/** m: under this he has fallen, on to the court, and has lost the roof he fell from */ const FALLEN = 2.4;
/** the last of the sun, low in the west (-x), and the sky it leaves */
export const AIR = { sky: [0.5, 0.44, 0.5], ground: [0.1, 0.085, 0.08], sun: { colour: [2.6, 1.25, 0.55], way: [-1, 0.24, 0.35] } } as const, SKY = [[1.05, 0.46, 0.2], [0.2, 0.2, 0.3], [0.06, 0.08, 0.15]] as const;

/** how far he had come: a fall costs him the roof he fell from and not the way */
const far = once((_: Game) => ({ roof: 0, falls: 0, out: new Set<number>() }));
/** down at the gates: one still has the chain in his hands, the other looks out over the court. Neither looks up */
const chainers = once((game: Game) => ([[CREW[1], -12.8, -32.45, PI, 'before'], [CREW[2], -10.9, -31.3, 0.7, 'hip']] as const).map(([role, x, z, facing, how]) => { const s = new Standing(game.scene, role, { x, z, facing }); s.bears = how; game.extras.add(s); return s; }));
/** `door`: the guards are the city's, the roofs are told in their own metres */
export const roofs = (door = new Doorway(), nav: () => Nav | null = () => null): Beat => ({ game, fresh, tries }) => {
  const ways = nav(), his = (f: Foe): Vec => door.from(f.pos);
  const been = far(game), { hero } = game; if (fresh && !tries) { been.roof = been.falls = 0; been.out.clear(); } if (fresh || tries) game.put(BACK[been.roof]); game.light.reset();
  const men = GUARDS.map((g, i): Foe | null => { if (been.out.has(i)) return null; const f = send(game.fight, g.kind, game.fight.fighter.level, door.to(g.at.at.x, g.at.at.y, g.at.at.z), { facing: g.at.facing + door.out, committed: true, ...(ways ? { nav: ways } : {}) }); f.falls = 'his'; return f; });
  const gone = (f: Foe): boolean => !f.alive || f.gone || f.yielded, near = (p: Vec, d: number): boolean => Math.hypot(p.x - hero.pos.x, p.z - hero.pos.z) < d; let inside = false, toll = 2, chain = 1.5; chainers(game);
  return {
    hands: 'all',
    get to() { const k = roofOf(hero.pos); return k === 3 ? HATCH : k === 0 ? { x: 0, y: 6, z: -21 } : k === 1 ? { x: 1.6, y: 6, z: -38 } : { x: -1.4, y: 6.6, z: -51 }; },
    use: () => (near(HATCH, 2.3) && hero.grounded && hero.pos.y > HATCH.y - 0.7 ? { at: HATCH, word: 'Go in at the top', press: () => { inside = true; game.sound('cloth', HATCH); } } : null),
    tick(dt) {
      if (game.fight.fighter.down || hero.dead) return 'lost'; if (hero.pos.y < FALLEN) { fell(been); return 'lost'; } if ((toll -= dt) < 0) { toll = 17; game.sound('bell', { x: ROOFS.second.x - 4.6, y: 7, z: -21 }); }
      if ((chain -= dt) < 0) { chain = 2.6 + 2 * Math.random(); game.sound('rattle', { x: -12.8, y: 1.3, z: -32.8 }); }
      if (hero.grounded && roofOf(hero.pos) > been.roof) { been.roof = roofOf(hero.pos); been.falls = 0; }
      for (const [i, f] of men.entries()) { if (!f) continue; if (gone(f)) { been.out.add(i); continue; } if (his(f).y < FALLEN) { game.fight.remove(f); been.out.add(i); } else if (GUARDS[i].roof === roofOf(hero.pos) && near(his(f), 9)) f.wake(); }
      return inside ? 'done' : 'on';
    },
    stop() { for (const f of men) if (f && !gone(f)) game.fight.remove(f); },
  } as Goes;
};
