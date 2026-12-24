// Mission 20, the last street before the tower: twelve front doors, all lit, and one big screen at its end. Nobody believes the screen; then somebody asks it a
// question that only a sister can answer. After that it needs two people who switch off together, and a click.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import type { GangRole } from '../../hero/gang';
import { once } from '../m2/talks';
import { PUBLIC } from '../m4/folk';
import type { Goes } from '../plain';
import { Lit } from '../roof/lit';
import { Standing } from '../standing';
import type { Hill } from './hill';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z });
export const STREET = {
  /** half its width (m), how many pairs of doors, where the first lies and how far apart they are */ half: 4.4, pairs: 6, first: 3.5, apart: 6.4, /** the doors open when the screen is done, and at the latest after so long (s) */ listens: 100,
  /** the dark goes from the first pair to the last in so long (s), and it stays so long before he goes on */ runs: 9, stays: 3,
} as const;
const doorZ = (i: number): number => STREET.first - i * STREET.apart, END = doorZ(STREET.pairs - 1) - 7;
interface Made { doors: Lit; screen: Lit; hill: Hill }
const made: { now: Made | null } = { now: null };
/** Where its doors and its end are: pair by pair from the first, and which way along z it goes on is no matter. The old level's, until a story says the city's (city.ts) */
export interface Lane { readonly doors: readonly (readonly [west: Vec, east: Vec])[]; /** the screen, and the way out under it */ readonly end: Vec }
const OLD: Lane = { doors: Array.from({ length: STREET.pairs }, (_, i) => [V(-STREET.half, 0, doorZ(i)), V(STREET.half, 0, doorZ(i))] as const), end: V(0, 0, END) }; let lane = OLD;
export const setsStreet = (l: Lane | null, m: Made): void => { lane = l ?? OLD; made.now = m; };
/** the middle between that pair's doors */ const between = (i: number): Vec => { const [w, e] = lane.doors[i]!; return V((w.x + e.x) / 2, 0, (w.z + e.z) / 2); };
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
