// Mission 20, the last street before the tower: twelve front doors, all lit, and one big screen at its end. Nobody believes the screen; then somebody asks it a
// question that only a sister can answer. After that it needs two people who switch off together, and a click.
import * as THREE from 'three/webgpu';
import type { Beat, BuildPlace, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { GangRole } from '../../hero/gang';
import { Shape, type Paint, type V3 } from '../../look/parts/shape';
import { once } from '../m2/talks';
import { Set4 } from '../../look/hall/build';
import { PUBLIC } from '../m4/folk';
import type { Goes } from '../plain';
import { Lit } from '../roof/lit';
import { Standing } from '../standing';
import { hillside, type Hill } from './hill';
import { WEATHER } from './stairs';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const STREET = {
  /** half its width (m), how many pairs of doors, where the first lies and how far apart they are */ half: 4.4, pairs: 6, first: 3.5, apart: 6.4, /** the doors open when the screen is done, and at the latest after so long (s) */ listens: 100,
  /** the dark goes from the first pair to the last in so long (s), and it stays so long before he goes on */ runs: 9, stays: 3,
} as const;
const doorZ = (i: number): number => STREET.first - i * STREET.apart, END = doorZ(STREET.pairs - 1) - 7;
const PAVE: Paint = { scan: 'paving-granite', tint: [0.55, 0.54, 0.52], wet: 0.8, grime: 0.3 }, WALL: Paint = { scan: 'concrete-plain', tint: [0.5, 0.46, 0.4], wet: 0.4, grime: 0.35 }, WOOD: Paint = { scan: 'wood-planks', tint: [0.4, 0.2, 0.13], wet: 0.4, grime: 0.3 }, IRON: Paint = { scan: 'plain', tint: [0.14, 0.13, 0.12], metal: 0.6, wet: 0.5, grime: 0.3 }, HOT: Paint = { scan: 'plain', tint: [1, 0.7, 0.4], glow: 1 };
interface Made { doors: Lit; screen: Lit; hill: Hill }
const made: { now: Made | null } = { now: null };
/** Where its doors and its end are: pair by pair from the first, and which way along z it goes on is no matter. The old level's, until a story says the city's (city.ts) */
export interface Lane { readonly doors: readonly (readonly [west: Vec, east: Vec])[]; /** the screen, and the way out under it */ readonly end: Vec }
const OLD: Lane = { doors: Array.from({ length: STREET.pairs }, (_, i) => [V(-STREET.half, 0, doorZ(i)), V(STREET.half, 0, doorZ(i))] as const), end: V(0, 0, END) }; let lane = OLD;
export const setsStreet = (l: Lane | null, m: Made): void => { lane = l ?? OLD; made.now = m; };
/** the middle between that pair's doors */ const between = (i: number): Vec => { const [w, e] = lane.doors[i]!; return V((w.x + e.x) / 2, 0, (w.z + e.z) / 2); };
export const street: BuildPlace = () => {
  const s = new Set4(), panes = new Shape(), face = new Shape(), doors = new Lit(), screen = new Lit(), { half, pairs, apart } = STREET, z0 = 11, nn = (n: number): readonly (readonly [number, number])[] => [[n, n], [n, n], [n, n], [n, n]];
  s.floor(-half - 1, half + 1, 0, END, z0, PAVE, 0.5, { wet: true }); s.box(-half, half, 0, 4, z0, z0 + 0.4, WALL);
  for (let i = 0; i < pairs; i++) for (const e of [-1, 1]) {
    const z = doorZ(i), a = z - apart / 2, b = z + apart / 2, x = e * half, high = 6.2 + ((i * 3 + (e > 0 ? 1 : 0)) % 3) * 1.3, wall = (q0: number, q1: number, y0: number, y1: number): void => s.box(Math.min(x, x + e * 1), Math.max(x, x + e * 1), y0, y1, q0, q1, WALL); wall(a, z - 0.55, 0, high); wall(z + 0.55, b, 0, high); wall(z - 0.55, z + 0.55, 2.25, high); s.box(Math.min(x + e * 0.12, x + e * 0.22), Math.max(x + e * 0.12, x + e * 0.22), 0, 2.25, z - 0.55, z + 0.55, WOOD);
    // (its windows go out together, and the lamp over the door with them)
    const n = (i + 0.5) / pairs, at = (q: number, y: number, w: number, h: number): void => { const X = x - e * 0.02, c: [V3, V3, V3, V3] = e < 0 ? [[X, y, q + w], [X, y, q - w], [X, y + h, q - w], [X, y + h, q + w]] : [[X, y, q - w], [X, y, q + w], [X, y + h, q + w], [X, y + h, q - w]]; panes.quad(...c, HOT, { uv: nn(n) }); };
    at(z - 1.75, 1.05, 0.55, 1.15); at(z + 1.75, 1.05, 0.55, 1.15); at(z, 2.42, 0.34, 0.3); for (const q of [-1.6, 0.2, 1.9]) at(z + q, 3.5, 0.42, 1.2); s.shape.box([Math.min(x, x - e * 0.5), 2.86, z - 0.8], [Math.max(x, x - e * 0.5), 2.94, z + 0.8], IRON); if (e < 0 === (i % 2 === 0)) s.lamp([x - e * 0.3, 2.7, z], [1, 0.72, 0.42], 17, 8);
  }
  // the screen over the end of the street, and the way through under it to the tower's stair
  s.box(-half - 1, -1.5, 0, 9.5, END - 0.8, END, WALL); s.box(1.5, half + 1, 0, 9.5, END - 0.8, END, WALL); s.box(-1.5, 1.5, 3, 9.5, END - 0.8, END, WALL); s.shape.box([-3.3, 4, END], [3.3, 8.1, END + 0.14], IRON); face.quad([-3.1, 4.15, END + 0.16], [3.1, 4.15, END + 0.16], [3.1, 7.95, END + 0.16], [-3.1, 7.95, END + 0.16], HOT);
  s.shape.lamp({ at: [0, 5.6, END + 1.6], colour: [0.6, 0.8, 1], power: 34, reach: 14, kind: 'lamp' }); const hill = hillside(V(6, 15, -10)); made.now = { doors, screen, hill };
  return {
    look: { shapes: { all: s.shape } }, ground: { solids: s.solids }, solids: s.light, lamps: s.shape.lamps, wet: 0.005, things: typeof document === 'undefined' ? [] : [doors.mesh(panes, [1.5, 0.95, 0.46], 'the lit windows', true), screen.mesh(face, [0.75, 1.05, 1.3], 'the screen'), ...hill.things], lights: WEATHER, gone: -8,
    marks: { start: { at: V(0, 0.02, 9), facing: Math.PI }, door: { at: V(-half + 1.5, 0.02, doorZ(0)), facing: -Math.PI / 2 }, end: { at: V(0, 0.02, END + 1.5), facing: Math.PI } }, box: { min: V(-half, -1, END), max: V(half, 3, z0) },
  };
};
/** who stands before the doors: two by two */
export const people = once((game: Game) => Array.from({ length: STREET.pairs * 2 }, (_, i) => { const e = i % 2 ? 1 : -1, r = PUBLIC[(i * 5 + 2) % PUBLIC.length]!, at = lane.doors[i >> 1]![i % 2]!, s = new Standing(game.scene, { ...r, seed: 2010 + i } as GangRole, { x: at.x - e * 0.55, z: at.z + 0.75 * (i % 4 < 2 ? 1 : -1) * e, facing: (-e * Math.PI) / 2 }); s.idle = game.camera; game.extras.add(s); return s; }));
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

/** The street stands with its arms folded and listens, and so may he. When she has said her last, the first door is his */
export const screenBeat: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('start'); game.light.reset(); const { doors, screen, hill } = made.now!, all = people(game), look = V(lane.end.x, 3.6, lane.end.z), door = game.marks.door!.at; doors.gone.value = -1; screen.power.value = 1; hill.lit.gone.value = 0; for (const p of all) p.looks = () => look; let t = 0, quiet = 0, done = false;
  const open = (): boolean => quiet > 1.6 || t > STREET.listens, playing: Goes & Playing = {
    hands: 'walk', get to() { return open() ? door : null; }, get prompt() { return open() && flat(game.hero.pos, door) < 1.6 ? { press: 'interact' as const, text: 'Knock' } : null; }, skip() { done = true; },
    draw() { screen.power.value = 0.86 + 0.14 * Math.sin(t * 7.3) * Math.sin(t * 2.1); }, tick(dt) { t += dt; quiet = t > 6 && !game.saying ? quiet + dt : 0; if (playing.prompt && game.hand.consume('interact')) { done = true; game.sound('table_tap', door); } return done ? 'done' : 'on'; }, stop() { /* they go on standing there */ },
  };
  return playing;
};
/** Two doors, facing. He holds up Kang's counter: click. After that nobody waits for him */
export const click: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('door'); game.light.reset(); const { doors, hill } = made.now!, all = people(game), { hero } = game; let talk: Playing | null = game.talk('click'), t = 0, dark = -1, out = false, lamps = false; doors.gone.value = -1; for (const [i, p] of all.entries()) { const at = i < 2 ? all[1 - i]!.pos : between(0); p.looks = () => at; }
  const press = (): void => { dark = 0; game.sound('lever', hero.pos); }, playing: Goes & Playing & { readonly dark: number } = {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get dark() { return doors.gone.value; }, get to() { return dark > STREET.runs ? game.marks.end!.at : null; }, get prompt() { return !talk && dark < 0 ? { press: 'interact' as const, text: 'Click' } : null; }, skip() { if (talk) talk.skip?.(); else { if (dark < 0) press(); out = true; } },
    lens: (dt) => talk?.lens?.(dt) ?? null, draw(dt, b) { talk?.draw?.(dt, b); }, body: (dt) => talk?.body?.(dt) ?? null,
    tick(dt) {
      t += dt; if (talk) { if (talk.tick(dt) === 'done') { talk.stop(); talk = null; } return 'on'; } if (dark < 0) { if (game.hand.consume('interact')) press(); return 'on'; }
      const was = dark, k = (dark += dt) / STREET.runs, on = Math.max(1 / STREET.pairs, clamp(k * k * 0.35 + k * 0.65, 0, 1)), had = doors.gone.value; doors.gone.value = on; for (let i = 0; i < STREET.pairs; i++) { const n = (i + 0.5) / STREET.pairs; if (had < n && on >= n) game.sound('hit_metal', { ...between(i), y: 1.5 }); }
      if (!lamps && k > 0.55) { lamps = true; game.light.blackout(); } hill.lit.gone.value = 0.03 * clamp(k, 0, 1); if (was < STREET.runs && dark >= STREET.runs) game.sound('blackout_down', { ...lane.end, y: 2 });
      return out || dark > STREET.runs + STREET.stays ? 'done' : 'on';
    }, stop() { talk?.stop(); },
  };
  return playing;
};
