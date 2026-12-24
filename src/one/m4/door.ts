// The fourth mission at the red door: he minds it for an evening. Eighty-eight go in, he stops one guard, and eighty-eight come out.
//
// One button is the counter. People come up to the mat and wait for it; then they go in, and the next ones come. Whoever does not press for a
// long time loses nothing: they wait. He may look round as he likes, and stays on his mat (kit/stand.ts, fence).
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import favour from '../../../story/talks/m4/favour.json';
import eightyEight from '../../../story/talks/m4/eighty-eight.json';
import lateTalk from '../../../story/talks/m4/late.json';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { CREW } from '../../foes/clips/crew';
import type { GangRole } from '../../hero/gang';
import { Stand } from '../../kit/stand';
import { walks, type Goes } from '../plain';
import { TAKEN } from '../../look/hall/stock';
import { shot } from '../standing';
import { Cast, atHim, far, pictured, speaks, type Views } from './cast';
import { Crowd4, type Sits } from './crowd';
import { Party } from './fights';
import { AboveBox } from '../../game/above-box';
import { COATED, COLD_LADY, GUEST, HO, KANG, LATE, MOTHER, PUBLIC, SERGEANT, YUN } from './folk';
import { RED_DOOR } from '../../districts/red-door/doorway';
import { DOOR, high, LOW } from './where';
import { SEAT } from './rooms';
import { linesOf } from './roofs';

const PI = Math.PI;
export const ALL = 88;

/** he stands beside the mat, and stays there until it is given back */
function posted(game: Game, fresh: boolean): () => void {
  if (fresh || far(game, DOOR.stands) > 1.4) game.put('beside');
  const stand = new Stand(game.fight, { at: RED_DOOR.to(DOOR.stands.x, 0, DOOR.stands.z), out: RED_DOOR.out, wide: 0.5 }), undo = stand.fence(0.6); return () => { undo(); stand.end(); };
}
/** people on their way: everybody's feet are on the ground there is */
function walkers(game: Game, ground: (x: number, z: number) => number = high): { goes(name: string, role: GangRole, from: { x: number; z: number }, to: { x: number; z: number }, facing: number, speed?: number): void; tick(): void } {
  const cast = Cast.in(game), on = new Set<string>();
  return { goes(name, role, from, to, facing, speed) { const s = cast.has(name) ?? cast.put(name, role, { ...from, y: ground(from.x, from.z), facing }); s.goes(to.x, to.z, facing, speed); on.add(name); }, tick() { for (const n of on) { const s = cast.has(n); if (s) s.pos.y = ground(s.pos.x, s.pos.z); } } };
}

/** The queue in the street: two and two along the houses, and fewer of them the more have gone in. From the regulars until the bell */
const lines = new WeakMap<Game, Crowd4>(), QUEUE = 24;
function queue(game: Game): Crowd4 {
  let q = lines.get(game); if (q) return q;
  const POSES = ['pockets', 'talk', 'listen', 'fold', 'bag', 'hip', 'behind', 'proud'] as const, sits = Array.from({ length: QUEUE }, (_, i): Sits => { const n = i >> 1, x = 3.3 + n, z = 5.1 + 0.75 * (i % 2) + 0.2 * hash2(i, 4); return { at: { x: x + 0.2 * hash2(i, 9), y: LOW, z }, facing: -PI / 2 + 0.7 * (hash2(i, 7) - 0.5), pose: POSES[Math.floor(hash2(i, 11) * 8)], holds: hash2(i, 5) < 0.25 ? ['bag'] : [] }; });
  lines.set(game, (q = new Crowd4(game, sits, false))); game.extras.add(q); return q;
}
function noQueue(game: Game): void { const q = lines.get(game); if (!q) return; q.stop(); game.extras.delete(q); lines.delete(game); }

/** one party at the door: who of it is seen, and how many it counts for */
interface Group { who: readonly (readonly [name: string, role: GangRole])[]; by: number; word?: string; here?(): void; pressed?(): void; /** the counter goes back by one after a moment */ back?: boolean; /** s after which they go on by themselves */ waits?: number; /** nothing to click yet, by how long (s) they have stood here: they are still talking */ talks?(t: number): boolean }
const PACE = 2.1, publicOf = (i: number, n: number): Group['who'] => Array.from({ length: n }, (_, k) => [`goer ${i}.${k}`, PUBLIC[(i * 3 + k) % PUBLIC.length]] as const);
/** a string of them, one after another: `way` in or out */
function counting(game: Game, fresh: boolean, groups: readonly Group[], from: number, way: 'in' | 'out', more: Partial<Playing> & { each?(dt: number, i: number, here: boolean): void; ends?(): void; /** it is not over yet, whoever has gone in */ busy?(): boolean } = {}): Playing & { n(): number } {
  const undo = posted(game, fresh), cast = Cast.in(game), walk = walkers(game); let n = from, i = -1, here = false, t = 0, pressed = 0, back = -1; const gone: { name: string; t: number }[] = [];
  const spot = (k: number): { x: number; z: number } => ({ x: 0.45 + 0.55 * (k % 2), z: way === 'in' ? 1 + 0.55 * k : 0.3 + 0.3 * k });
  const next = (): void => { i++; here = false; t = 0; groups[i]?.who.forEach(([name, role], k) => { const s = cast.has(name), a = s ? { x: s.pos.x, z: s.pos.z } : way === 'in' ? { x: 1.2 + 0.9 * k, z: 7 + 0.7 * k } : { x: 0.2 + 0.3 * k, z: -2.6 - 0.6 * k }; walk.goes(name, role, a, spot(k), way === 'in' ? PI : 0, PACE); const w = cast.has(name)!; w.looks = atHim(game); }); };
  const press = (): void => {
    const g = groups[i]; if (!g || !here || pressed > 0 || g.talks?.(t)) return; pressed = 0.25; n += g.by; if (g.back) back = 1.1; game.sound('lever'); g.pressed?.();
    g.who.forEach(([name, role], k) => { const to = way === 'in' ? { x: 0.1 - 0.3 * (k % 2), z: -3.4 } : { x: 2 + 3 * (k % 3), z: 8.2 }; walk.goes(name, role, spot(k), to, way === 'in' ? PI : 0, PACE); cast.has(name)!.looks = null; gone.push({ name, t: 2.6 + 0.2 * k }); }); next();
  };
  next();
  const playing: Playing = { hands: 'walk', ...more,
    tick(dt) {
      t += dt; pressed -= dt; walk.tick(); if (back > 0 && (back -= dt) <= 0) n--; for (const g of [...gone]) if ((g.t -= dt) <= 0) { cast.away(g.name); gone.splice(gone.indexOf(g), 1); }
      const g = groups[i]; if (g && !here && g.who.every(([name]) => !cast.has(name)!.walking)) { here = true; t = 0; g.here?.(); } if (g?.waits && here && t > g.waits) press();
      more.each?.(dt, i, here); return i >= groups.length && back <= 0 && !gone.length && !more.busy?.() ? 'done' : 'on';
    },
    use: () => (groups[i] && here && pressed <= 0 && !groups[i].talks?.(t) ? { at: { ...DOOR.mat }, word: groups[i].word ?? 'Click', press } : null),
    get count() { return `${n}`; },
    stop() { undo(); for (const g of gone) cast.away(g.name); more.ends?.(); },
  };
  return Object.assign(Object.create(null, Object.getOwnPropertyDescriptors(playing)) as Playing, { n: () => n });
}

// ---------------------------------------------------------------- the favour
/** the old man and he on the mat; then a face each, the red house behind the one and the lit street behind the other */
const FAVOUR: Views = { all: [1.9, 1.5, 3, -0.1, 1.3, 0.3, 38], kang: [0.55, 1.5, 1.2, 0, 1.46, -0.35, 30], tao: [0.5, 1.45, -0.3, 0, 1.48, 1, 34] };
export const theFavour: Beat = ({ game }) => { const c = Cast.in(game); c.clear('goer'); game.put('steps'); const s = c.put('kang', KANG, { x: 0, z: -0.35, facing: 0 }); s.looks = atHim(game); s.speaks = speaks(game, linesOf(favour), 'kang'); return pictured(game, 'favour', linesOf(favour), FAVOUR); };
export const home: Beat = (c) => { const k = Cast.in(c.game); if (!k.has('kang')) k.put('kang', KANG, { x: 0, z: -1.1, facing: 0 }).looks = atHim(c.game); if (c.fresh) c.game.put('start'); return walks('steps', 'Knock', { within: 1.7 })(c); };

/** he is out of the red coat, and the player's thumb is on the counter */
export const coatOff: Beat = ({ game, fresh }) => {
  const c = Cast.in(game); c.away('kang'); const s = c.put('guest', GUEST, { x: 1, z: 0.9, facing: PI / 2 }); s.looks = () => DOOR.grille;
  return counting(game, fresh, [{ who: [['guest', GUEST]], by: 1, back: true, waits: 14, pressed: () => game.cue('kang-clicked') }], 0, 'in');
};
export const regulars: Beat = ({ game, fresh }) => {
  let ho = -1; queue(game); Cast.in(game).away('guest'); return counting(game, fresh, [
    ...[0, 1, 4].map((k, i): Group => ({ who: [[`goer r${i}`, PUBLIC[k]]], by: 1 })),
    { who: [['ho', HO], ['ho-mother', MOTHER]], by: 2, word: 'Click, twice', here: () => { ho = 0; game.cue('ho-at-the-door'); }, talks: (t) => t < 14 && !game.said('regulars', 'told') },
    // (what those two say to each other, and what he answers, is heard to its end)
  ], 0, 'in', { each(dt) { if (ho >= 0) ho += dt; }, busy: () => ho < 20 && !game.said('regulars') });
};
/** then they stream, and across the street the screen is on */
const STREAM = [9, 10, 9, 11, 10, 11, 11, 11] as const;
const lensAt = (eye: Vec, at: Vec, fov: number): Lens => { const x = at.x - eye.x, y = at.y - eye.y, z = at.z - eye.z; return { eye, look: { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) }, fov, hero: true }; };
export const stream: Beat = ({ game, fresh }) => {
  let looks = 2.4; const q = queue(game); q.sees = { ...DOOR.screen };
  const all = counting(game, fresh, STREAM.map((by, i) => ({ who: publicOf(i, 3), by })), 5, 'in', { each(dt, i) { looks -= dt; q.here = Math.round(QUEUE * Math.max(0, 1 - i / STREAM.length)); } });
  // (the whole queue turns to look, once)
  Object.defineProperty(all, 'lens', { get: () => (looks > 0 ? () => lensAt({ x: -2.7, y: 2.1, z: 1.2 }, { x: 0.4, y: 3.2, z: 10.4 }, 50) : undefined) }); return all;
};
/** beside the mat: both of them, then a face each. He has the lit street behind him, Tao the wall and the coats, Kang the red door */
const BESIDE = { all: [0.5, 1.55, 4.2, -0.35, 1.2, 0.95, 38], 'm4-late-man': [-0.7, 1.5, 0.75, 0.75, 1.42, 1.35, 32], tao: [0.15, 1.5, 1.9, -1.5, 1.46, 0.8, 32] } as const satisfies Views, AFTER: Views = { all: [0.7, 1.6, 4, -0.3, 1.2, 0.7, 40], 'm4-late-man': [-0.6, 1.5, 1.45, 0.85, 1.42, 1.1, 32], tao: BESIDE.tao, kang: [-1.3, 1.5, 1.4, -0.1, 1.46, 0.1, 32] };
export const late: Beat = ({ game, fresh }) => { noQueue(game); if (fresh) game.put('beside'); const s = Cast.in(game).put('late', LATE, { x: 0.75, z: 1.05, facing: PI }); s.looks = atHim(game); s.speaks = () => game.line === 'late'; const talk = pictured(game, 'late', linesOf(lateTalk), BESIDE), above = new AboveBox(); return { ...talk, lens: (dt) => { const l = talk.lens!(dt); return l && above.over(dt, l, [{ x: s.pos.x, y: s.pos.y + s.eyes, z: s.pos.z }]); } }; };

/** eight in the rain, one of them comes, and one is stopped */
export const squad: Beat = ({ game, fresh }) => {
  const c = Cast.in(game), undo = posted(game, fresh), walk = walkers(game), party = new Party(game, RED_DOOR), waits = game.chose('late') === 'yes'; noQueue(game); let t = 0, n = ALL - 1, end = -1, sent = false, asked = 0;
  if (!c.has('late')) c.put('late', LATE, { x: 0.75, z: 1.05, facing: PI });
  const lets = (): void => { if (n === ALL) return; n = ALL; game.sound('lever'); walk.goes('late', LATE, { x: 0.75, z: 1.05 }, { x: 0.1, z: -3.4 }, PI, 1.7); };
  if (waits) { const s = c.has('late')!; s.goes(2.5, 1.2, 0); s.looks = null; } else lets();
  const men = Array.from({ length: 7 }, (_, i) => [`squad ${i}`, i === 0 ? SERGEANT : CREW[i % CREW.length], { x: i === 0 ? 0.4 : -3.2 + 1.15 * i, z: i === 0 ? 5.6 : 6.6 + 0.8 * (i % 2) }] as const); for (const [name, role, to] of men) { walk.goes(name, role, { x: to.x + 9, z: 8 }, to, PI, 3.2); c.has(name)!.looks = atHim(game); }
  const playing: Playing = {
    // (first one sees who comes, over the whole street)
    get lens() { return t < 3.4 ? () => lensAt({ x: -2.4, y: 2.1, z: 1.2 }, { x: 1.7, y: 0.5, z: 8 }, 48) : undefined; },
    tick(dt) {
      t += dt; walk.tick(); party.tick(dt); if (game.fight.fighter.down) return 'lost'; if (n === ALL && (c.has('late')?.pos.z ?? 0) < -3) c.away('late');
      if (!sent && t > 6.5) { sent = true; const f = party.comes('baton', { x: 1.2, y: LOW, z: 5.4 }, PI, CREW[2]); f.hp = Math.round(f.maxHp * 0.8); }
      if (sent && end < 0 && !party.up.length) { end = 0; if (!waits) game.sound('lever'); game.cue('squad-leaves'); for (const [name, role, to] of men) walk.goes(name, role, to, { x: 15, z: 7.2 + 0.5 * (men.findIndex((m) => m[0] === name) % 3) }, PI / 2, 2.6); }
      if (end >= 0) { end += dt; if (n < ALL && (asked += dt) > 12) lets(); }
      return end > 6 && n === ALL && (end > 16 || game.said('squad')) ? 'done' : 'on';
    },
    use: () => (n < ALL && end >= 0 ? { at: { ...DOOR.mat }, word: 'Let him in. Click', press: lets } : null), get count() { return `${n}`; },
    stop() { undo(); party.clear(); c.clear('squad'); c.away('late'); },
  };
  return playing;
};
/** Yun is on the mat already */
/** The way to the grille has corners, and the mark goes over them: straight at it he walked in at the open door, and stood before the house's side wall. Out at the door,
 *  down the steps, and along the front to the rail before the gap */
const BY = { out: { x: -0.6, y: 0, z: 1.1 }, steps: { x: -0.6, y: LOW, z: 3.9 }, corner: { x: 7.4, y: LOW, z: 3.8 } } as const;
export const byGrille = ({ x, z }: Vec): keyof typeof BY | 'there' => (x > 5.8 && z < 4.6 ? 'there' : z < -0.05 ? 'out' : x < 2.2 && z < 3.2 ? 'steps' : 'corner');
export const passage: Beat = (c) => { const k = Cast.in(c.game); if (c.fresh) c.game.put('beside'); k.put('yun', YUN, { x: 0, z: 0.75, facing: 0 }).looks = atHim(c.game);
  const goes = walks('grille', 'Go in by the grille', { within: 1.9 })(c) as Goes, { hero } = c.game, end = goes.to!; return Object.defineProperty(goes, 'to', { get: () => { const by = byGrille(hero.pos); return by === 'there' ? end : BY[by]; } }); };

// ---------------------------------------------------------------- the coat
/** the grey-brown coat on the rail, until he takes it down for her */
export const hangs = (game: Game, on: boolean): void => { const it = game.scene.getObjectByName(TAKEN); if (it) it.visible = on; };
/** The door opens a hand's width: he comes out for a coat, and a woman waits for it. Nobody says a word */
export const theCoat: Beat = ({ game }) => {
  const c = Cast.in(game); game.put('beside'); hangs(game, true); c.away('kang'); c.put('yun', YUN, { x: 3.7, y: LOW, z: 1.9, facing: -PI / 2 }).looks = atHim(game);
  const walk = walkers(game); let t = 0, left = false; const at = (s: number, dt: number): boolean => t >= s && t - dt < s, { rack } = DOOR;
  return { hands: 'none', lens: () => ({ ...shot({ x: 1.9, y: 1.7, z: 7 }, { x: -1.6, y: 0.75, z: 0.6 }, 42), hero: true }), skip() { left = true; }, stop() { c.away('lady'); c.put('guest', GUEST, { x: 0.35, z: 0.75, facing: PI }); c.clear('lady'); },
    tick(dt) {
      t += dt; walk.tick();
      if (at(1, dt) || t === dt) walk.goes('guest', GUEST, { x: 0.3, z: -1.6 }, { x: 0.5, z: 1 }, -PI / 2, 1.1);
      // (down the steps, round their low wall to the rail, and back the same way)
      if (at(3.4, dt)) walk.goes('guest', GUEST, { x: 0.5, z: 1 }, { x: -0.4, z: 3.3 }, PI, 1.7);
      if (at(4.4, dt)) walk.goes('lady', COLD_LADY, { x: 0.1, z: -2 }, { x: 0.1, z: -0.3 }, 0, 1);
      if (at(5, dt)) walk.goes('guest', GUEST, { x: -0.4, z: 3.3 }, { x: rack.x + 0.7, z: 1.35 }, PI, 1.8);
      if (at(7.8, dt)) hangs(game, false);
      if (at(8.4, dt)) walk.goes('guest', GUEST, { x: rack.x + 0.7, z: 1.35 }, { x: -0.4, z: 3.3 }, 0, 1.8);
      if (at(10.7, dt)) walk.goes('guest', GUEST, { x: -0.4, z: 3.3 }, { x: 0.55, z: 0.5 }, PI, 1.7);
      if (at(12.9, dt)) { c.away('lady'); walk.goes('lady coat', COATED, { x: 0.1, z: -0.3 }, { x: 0.1, z: -0.3 }, 0, 1); }
      if (at(14.3, dt)) walk.goes('lady coat', COATED, { x: 0.1, z: -0.3 }, { x: 0.1, z: -3 }, PI, 1);
      return left || t > 16.2 ? 'done' : 'on';
    },
  };
};
/** Three knocks, from the inside. He is on the mat before he has thought about it. Then they clap */
export const knock: Beat = ({ game, fresh }) => {
  const c = Cast.in(game); if (fresh) game.put('beside'); const s = c.has('guest') ?? c.put('guest', GUEST, { x: 0.35, z: 0.75, facing: PI }); s.put(0.35, 0.75, PI); let t = 0, left = false, clap = Infinity; const ends: (() => void)[] = [], once = new Set<string>(), says = (id: string): void => { if (!once.has(id)) { once.add(id); ends.push(game.says(`m4/coat.${id}`)); } };
  return { hands: 'none', lens: () => ({ ...shot({ x: -2.9, y: 1.65, z: 3.3 }, { x: 0.1, y: 1.35, z: 0.1 }, 40), hero: true }), skip() { left = true; }, stop() { for (const e of ends) e(); }, tick(dt) { t += dt; for (const k of [0.1, 0.55, 1]) if (t >= k && t - dt < k) game.sound('step_wood', { x: 0, y: 1.3, z: -0.5 }); 
    // (he asks, she says her name, and only then they clap)
    if (t > 1.6) says('who'); if (t > 2.6 && (t > 6 || game.said('coat', 'who'))) says('su-wan'); if (clap === Infinity && once.has('su-wan') && (t > 10 || game.said('coat', 'su-wan'))) { clap = t + 0.5; game.sound('clapping', { x: 0, y: 1.5, z: -8 }); }
    return left || t > clap + 4 ? 'done' : 'on'; } };
};
const OUT = [11, 12, 10, 13, 9, 11, 10, 11] as const;
export const countOut: Beat = ({ game, fresh }) => {
  hangs(game, false);
  const c = Cast.in(game); (c.has('guest') ?? c.put('guest', GUEST, { x: -0.1, z: 0.75, facing: 0 })).goes(-0.35, 0.35, 0); let told = false;
  return counting(game, fresh, OUT.map((by, i) => ({ who: publicOf(i, 3), by, here: () => { if (!told) { told = true; game.cue('doors-open'); } } })), 0, 'out', { ends: () => game.cue('eighty-seven') });
};
/** the empty rows, one lamp, and row F */
export const seat: Beat = ({ game, fresh }) => {
  const c = Cast.in(game), walk = walkers(game, () => 0), at = SEAT; void fresh; { const s = c.put('sleeper', LATE, { x: at.x, z: at.z, facing: PI }); s.st.mode = 'sit'; s.st.seat = 0.46; } let up = false, step = 0;
  const path = [{ x: 0.2, z: at.z - 0.25 }, { x: 0.2, z: -3.9 }];
  return { hands: 'walk', /** the sleeper; and then the door, where he counts him out */ get to() { return up ? { x: 0, y: 0, z: -3.6 } : game.marks.seat.at; }, use: () => (!up && far(game, game.marks.seat.at) < 1.5 ? { at, word: 'Wake him', press: () => { up = true; c.has('sleeper')!.st.mode = 'move'; walk.goes('sleeper', LATE, at, path[0], PI, 1.2); } } : null), stop() {},
    tick() { const s = c.has('sleeper')!; if (up && !s.walking && step < path.length - 1) { step++; walk.goes('sleeper', LATE, path[step - 1], path[step], 0, 1.7); } walk.tick(); return up && step === path.length - 1 && !s.walking && game.hero.pos.z > -4.8 ? 'done' : 'on'; } };
};
export const talk88: Beat = ({ game }) => {
  const c = Cast.in(game), lines = linesOf(eightyEight); game.put('beside'); for (const [name, role, x, z, facing] of [['sleeper', LATE, 0.85, 1, -PI / 2], ['guest', GUEST, -0.1, 0.1, 0]] as const) { const s = c.put(name, role, { x, z, facing }); s.looks = atHim(game); s.speaks = speaks(game, lines, name === 'guest' ? 'kang' : 'm4-late-man'); } return pictured(game, 'eighty-eight', lines, AFTER);
};
/** eighty-eight; and he is in the red coat again, and on his mat */
export const last: Beat = ({ game, fresh }) => {
  const c = Cast.in(game), undo = posted(game, fresh), walk = walkers(game); for (const [name, role, x, z] of [['sleeper', LATE, 0.85, 1], ['guest', GUEST, -0.1, 0.1]] as const) if (!c.has(name)) c.put(name, role, { x, z, facing: 0 }); let n = ALL - 1, t = 0;
  const playing: Goes = { hands: 'walk', to: { ...DOOR.mat }, get count() { return `${n}`; }, stop() { undo(); c.away('sleeper'); },
    use: () => (n < ALL ? { at: { ...DOOR.mat }, word: 'Click', press: () => { n = ALL; game.sound('lever'); walk.goes('sleeper', LATE, { x: 0.85, z: 1 }, { x: 0.6, z: 5.6 }, 0, 1.4); c.away('guest'); c.put('kang', KANG, { x: 0, z: 0.3, facing: 0 }).goes(0, 0.75, 0); } } : null),
    tick(dt) { walk.tick(); if (n === ALL) t += dt; return t > 3.4 ? 'done' : 'on'; } };
  return playing;
};
