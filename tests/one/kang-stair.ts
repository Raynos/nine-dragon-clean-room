// Kang on his step (M3), on a stair of the same measure, and the people who are sent up to him: in m3-kang.test.ts and m3-kang-players.test.ts. No test is in here.
import * as THREE from 'three/webgpu';
import type { Cue, Game } from '../../pages/one/types';
import { Hand } from '../../src/combat/bot';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Rng } from '../../src/core/rng';
import { GridNav } from '../../src/foes/nav';
import { block, steps } from '../../src/kit/grey';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { Moves } from '../../src/moves/moves';
import type { School } from '../../src/moves/school';
import { kangOn, type Kang } from '../../src/one/m3/kang';
import { Doorway } from '../../src/one/m3/where';
import type { Solid } from '../../src/core/place';
import { yard } from '../move/hands';

const STAIR = [block(-3.8, 3.8, -1, 0, 0, 3.2, 'floor'), block(-3.8, 3.8, 0, 6, -0.4, 0), ...steps(0, -5.1, 3.2 + 30 * 0.34, '-z', 30, 0.17, 0.34, 3.8), block(-3.8, 3.8, -6.1, -5.1, 13.4, 20.4, 'floor'), block(-4.2, -3.8, -6, 6, -0.4, 20.4), block(3.8, 4.2, -6, 6, -0.4, 20.4)];
/** the red door as it hangs in the city, on five steps of its own before a flat terrace; turned as the wall is (tests/one/m3-where.test.ts asks the city's plan for both) */
export const RED = new Doorway({ x: 171.154, y: 192.7, z: 47.549 }, -47.194 * Math.PI / 180);
/** the ground before it in the city: a landing, five low steps, the terrace */
export const FRONT = [block(-8, 8, -1.2, -0.7, 0, 12, 'floor'), ...[0, 1, 2, 3, 4].map((i) => block(-1.6, 1.6, -0.8, -0.14 * i, 0, 1.16 + i * 0.36, 'floor')), block(-8, -1.15, -1, 5, -0.5, 0), block(1.15, 8, -1, 5, -0.5, 0), block(-1.15, 1.15, -1, 5, -0.6, -0.4)];
export const turned = (all: readonly Solid[], d: Doorway): Solid[] => all.map((b) => ({ ...b, ...d.to(b.x, b.y, b.z), rot: { x: 0, y: Math.sin(d.out / 2), z: 0, w: Math.cos(d.out / 2) } }));
const marks = (d: Doorway) => ({ kang: { at: d.to(0, 0, 0.62), facing: d.out }, 'before-kang': { at: d.at.y ? d.to(0, -0.65, 3.2) : { x: 0, y: 0, z: 2.4 }, facing: Math.PI + d.out } });
export type Now = { hand: Hand; t: number; n: number; /** to him (m) */ d: number; /** till his blow lands (s) */ left: number; /** it stands on the screen */ told: boolean; /** an empty breath */ breathes: boolean; tick: number };
export type Way = (s: Now) => void;
export async function fights(way: Way, o: { cap?: number; tries?: number; /** false: nobody lends him the Stop */ knows?: boolean; /** he came on foot through the city, where the school has set what he knows before Kang is there: nothing yet */ school?: School; door?: Doorway; each?: (k: Kang, says: string | null) => void } = {}) {
  const door = o.door ?? new Doorway(), MARKS = marks(door), place = await yard(o.door ? turned(FRONT, door) : STAIR), hero = new Climber(place, o.door ? door.to(0, -0.55, 3.2) : { x: 0, y: 0.05, z: 2.4 }, Math.PI + door.out), fight = new Fight({ level: 3, seed: 3, hero, place, nav: new GridNav(place.phys, o.door ? { min: { x: door.at.x - 12, y: door.at.y - 2, z: door.at.z - 4 }, max: { x: door.at.x + 4, y: door.at.y + 3, z: door.at.z + 12 } } : { min: { x: -4, y: -6, z: -1 }, max: { x: 4, y: 3, z: 21 } }) });
  if (o.school) fight.moves = new Moves(fight, o.school); const had = fight.moves;
  const shown: string[] = [], sounds: string[] = [], cues: string[] = [], hand = new Hand(), look = { yaw: 0, pitch: -0.12 };
  const game = { id: 'stair', scene: new THREE.Scene(), hero, fight, marks: MARKS, wears: () => {}, sound: (s: string) => sounds.push(s), cue: (s: string) => cues.push(s), show: (n: string, h: string) => { shown.push(`${n} ${h}`); return true; }, put: (m: keyof typeof MARKS) => { hero.teleport(MARKS[m].at as Vec, MARKS[m].facing); } } as unknown as Game;
  const { kang, playing } = kangOn({ game, fresh: true, tries: o.tries ?? 0 } as unknown as Cue, door); if (o.knows === false) fight.moves = new Moves(fight, { does: () => false }); let hurts = 0, least = 9, low = 0, began = -1; fight.on((e) => { if (e.type === 'hurt' || e.type === 'scathed') hurts++; });
  const end = (is: string, t: number) => { playing.stop(); return { is, t, heel: kang.heel, tried: kang.tried, hurts, hp: fight.fighter.hp / fight.fighter.maxHp, least, low, began, shown, cues, sounds, throws: sounds.filter((s) => s === 'land_heavy').length, left: fight.foes.length, /** what he knows is what he knew before */ back: fight.moves === had }; };
  for (let n = 0; n < (o.cap ?? 180) * 60; n++) {
    const f = kang.f, a = f.act, t = n / 60; hand.now += M.tick; hand.move.x = hand.move.y = 0;
    look.yaw = Math.atan2(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z) - Math.PI;
    way({ hand, t, n, d: Math.hypot(f.pos.x - hero.pos.x, f.pos.z - hero.pos.z), left: a && !a.tell.struck && !a.tell.attack.feint ? a.tell.strikeAt - fight.time : Infinity, told: !!playing.prompt, breathes: !!a?.tell.attack.feint, tick: n });
    fight.tick(hand, look); o.each?.(kang, playing.prompt?.text ?? null); const { z } = door.from(hero.pos); if (fight.fighter.alive) least = Math.min(least, z); low = Math.max(low, z); if (began < 0 && kang.strikes) began = t;
    const is = playing.tick(M.tick); if (is !== 'on') return end(is, t);
  }
  return end('on', o.cap ?? 180);
}
/** Somebody who has never seen him: he tries it three times with a look in between, gets out of the way of the first two, then stands there, and falls for it now and then */
/** (`again`: he has been beaten once, and does not have to find it out anew. `rng`: not every so many blows go wrong, but by chance one in so many) */
export const learns = (misses: number, again = false, rng: Rng | null = null): Way => {
  let blows = again ? 2 : 0, was = false, up = 0, next = 1.5, tries = again ? 3 : 0, wrong = false;
  return (s) => {
    const { hand } = s, comes = s.left < 9; if (comes && !was) { blows++; wrong = rng ? rng.next() < 1 / misses : blows % misses === 0; } was = comes;
    if (!comes && tries < 3) { near(s, 2); if (s.d < 2.6 && s.t > next) { hand.tap('attack'); next = s.t + 4.5; tries++; } return; }
    if (comes && (blows <= 2 || wrong)) { if (s.left < 0.45) { hand.move.x = 1; hand.tap('dodge'); } return; }
    if (comes && s.left < 0.5 && s.d < 3.4) { hand.press('parry'); up = s.t; return; }
    if (hand.isHeld('parry') && s.t - up > 0.25) hand.release('parry');
    if (!hand.isHeld('parry')) near(s, 2.3);
  };
};
/** Somebody who has never been told anything: he cuts, he dodges, he cuts again. Only when it has stood on the screen for a moment does he try standing still, and
 *  even then he sees late, one blow in four goes wrong, and an empty breath takes him in now and then */
export const isNew = (seed: number): Way => {
  const rng = new Rng(seed); let next = 1.5, read = 0, blow = false, how: 'dodge' | 'cut' | 'stand' = 'cut', at = 0, up = -1, breath = false, falls = false, does = false, rest = 0;
  return (s) => {
    const { hand } = s, comes = s.left < 9; if (s.told) read += M.tick; const knows = read > 1.5;
    if (comes && !blow) { how = knows ? (rng.next() < 0.75 ? 'stand' : 'dodge') : rng.next() < 0.6 ? 'dodge' : 'cut'; at = knows ? rng.range(0.15, 0.6) : rng.range(0.1, 0.5); does = false; } blow = comes;
    if (s.breathes && !breath) { falls = rng.next() < (knows ? 0.25 : 0.6); rest = 0.3; } breath = s.breathes;
    if (up >= 0) { hand.press('parry'); if (s.t - up > 0.7) { hand.release('parry'); up = -1; } return; }
    if (s.breathes) { rest -= M.tick; if (falls && rest < 0) { hand.move.x = 1; hand.tap('dodge'); falls = false; } return; }
    if (comes) { if (s.left < at && !does) { does = true; if (how === 'stand') up = s.t; else if (how === 'dodge') { hand.move.x = rng.next() < 0.5 ? 1 : -1; hand.tap('dodge'); } else hand.tap('attack'); } return; }
    near(s, 2.1); if (!knows && s.d < 2.6 && s.t > next) { hand.tap('attack'); next = s.t + rng.range(1.5, 4); }
  };
};
export const near = (s: Now, to: number): void => { s.hand.move.y = s.d > to ? 1 : 0; };
/** he tries what anybody would, and once Kang swings he stands there and holds his blade up. `late`: only when so little is left (s); `slips`: and every so many blows he moves too early instead */
export const stands = (late: number, slips = 0): Way => {
  let blows = 0, was = false, up = 0, struck = false;
  return (s) => {
    const { hand } = s, comes = s.left < 9; if (comes) struck = true; if (comes && !was) blows++; was = comes;
    if (!struck) { near(s, 2); if (s.d < 2.6 && s.n % 25 === 0) hand.tap('attack'); return; }
    if (comes && slips && blows % slips === 0) { if (s.left < 0.5) { hand.move.x = 1; } return; }
    if (comes && s.left < late) { hand.press('parry'); up = s.t; return; }
    if (hand.isHeld('parry') && s.t - up > 0.25) hand.release('parry');
    if (!hand.isHeld('parry')) near(s, 2.3);
  };
};
let rests = 0;
export const every = (s: Now, n: number, what: 'attack' | 'heavy' | 'jump' | 'grapple', at = 0): void => { if (s.n % n === at) s.hand.tap(what); };
const out = (x: number, y: number, how: 'dodge' | 'parry' = 'dodge'): Way => (s) => { rests--; s.hand.release('parry'); if (s.left < 0.2 && s.d < 4.5) { s.hand.move.x = x; s.hand.move.y = y; if (rests <= 0) { s.hand.tap(how); rests = 36; } return; } near(s, 1.9); if (s.d < 2.6) every(s, 14, 'attack'); };
export const WAYS: Record<string, Way> = {
  'cuts without a pause': (s) => { near(s, 1.6); if (s.d < 3) every(s, 7, 'attack'); }, 'heavy ones only': (s) => { near(s, 1.6); every(s, 30, 'heavy'); },
  'round to the right': (s) => { near(s, 1.7); s.hand.move.x = 1; every(s, 24, 'attack'); }, 'round to the left': (s) => { near(s, 1.7); s.hand.move.x = -1; every(s, 24, 'attack'); },
  'dodge right, cut': out(1, 0), 'dodge left, cut': out(-1, 0), 'dodge back, cut': out(0, -1), 'dodge at him, cut': out(0, 1),
  'dashes past him': (s) => { s.hand.move.y = 1; every(s, 40, 'jump', 20); if (s.n % 40 === 0) s.hand.tap('dodge'); },
  'jump and cut': (s) => { s.hand.move.y = 1; every(s, 50, 'jump'); every(s, 50, 'attack', 18); }, 'hook, then cut': (s) => { near(s, 1.6); every(s, 60, 'grapple'); if (s.d < 3) every(s, 20, 'attack', 10); },
  'holds it up and walks': (s) => { near(s, 0.4); s.hand.move.x = Math.sin(s.t * 3) * 0.6; s.hand.press('parry'); },
};
