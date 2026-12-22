// Who asks for the second forms and the finishers. As in people.ts: the head who teaches it does it to him first, and the next
// in his way is shut to everything else, the lesson it stands in for included. The real heads are other rows'. Some of them
// are more than one: `CREW` says who stands with them, and where.
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { OwnKind } from '../../foes/mind';
import { quits } from '../../foes/mind';
import type { Stoop } from '../arts/forms';
import type { Moves } from '../moves';
import { cut, person, type Person } from './people';

const doing = (m: Moves) => m.fight.fighter.act?.move.id;
const all = (m: Moves) => m.fight.foes.map((f) => f.mind as unknown as Person);
/** it goes home only if he is still standing there */
const there = (p: Person, reach: number) => p.to.d < reach && !p.f.fight.fighter.safe;

/** Out of a light cut by one long step, where anybody can see it, and what he has in his hands comes after it: cutting on costs something */
const backs = (p: Person): boolean => {
  if (p.bare > 0 || p.f.st === 'air') return false;
  if (p.run) return true;
  const { x, z } = p.to, c = p.f.chest, [ax, az] = ([[-x, -z], [-z, x], [z, -x]] as const).find(([u, v]) => !p.f.fight.phys.cast(c.x, c.y, c.z, u, 0, v, 2)) ?? [-x, -z];
  p.run = { x: (ax * 1.4) / 0.2, z: (az * 1.4) / 0.2, left: 0.2 }; p.wants = 'slash';
  p.f.fight.emit({ type: 'slipped', foe: p.f });
  return true;
};
/** That blow. And a line round him does not make him helpless: he turns inside the pull, comes down on his feet with his face to it, and strikes */
const answers = (p: Person): void => {
  const { f, b } = p;
  if (f.hookRest > 0 && f.st === 'air') { p.pulled = true; p.wants = 'slash'; }
  if (p.pulled) { f.facing = p.to.yaw; if (f.grounded && f.st !== 'air') { p.pulled = false; b.enter('fight'); } }
  if (f.act?.a.id === 'slash') p.wants = null;
  else if (p.wants && !p.run && !f.act && f.st === 'fight') { b.rest('slash', 0); b.ask('slash', { blind: true, far: true }); }
};
const ANSWER = cut({ name: 'His answer', wind: 0.5, recover: 0.45, chained: true, from: [0, 9], reach: 3.1, knock: 4 });

export const HEADS: Record<string, (m: Moves) => OwnKind> = {
  /** once all the way round, and whoever is near goes back */
  yoke: (m) => person(m, 'Luk', [cut({ id: 'slam', from: [0, 3], wind: 0.9, recover: 1.3, reach: 3, arc: 360, heavy: true, knock: 9 })], { takes: 2, shows: 1, covers: (p) => !p.f.act?.tell.struck, strike(p) { p.times++; } }),
  /** up from the knees, and he goes up with it */
  rise: (m) => person(m, 'Tsang', [cut({ id: 'slam', from: [0, 2.6], wind: 0.8, recover: 1.3, heavy: true, knock: 2 })], { takes: 2, shows: 1, covers: (p) => !p.f.act?.tell.struck, strike(p) { p.times++; if (there(p, 2.7)) m.fight.hero.toss(6); } }),
  /** from behind him, and quietly */
  snuff: (m) => person(m, 'Fok', [cut({ wind: 0.8, recover: 1.2, unseen: true, heavy: true, from: [0, 2.4] })], { takes: 2, shows: 1, covers: (p) => !p.f.act?.tell.struck, strike(p) { p.times++; }, tick(p) {
    if (p.f.st !== 'fight' || p.f.act || p.run) return;
    const h = p.hero, back = m.fight.hero.facing + Math.PI, at = Math.atan2(p.f.pos.x - h.x, p.f.pos.z - h.z), off = angDiff(at, back), r = Math.abs(off) > 0.6 ? 3.4 : 1.9, a = at + Math.sign(off) * Math.min(Math.abs(off), 0.5);
    p.b.go({ x: h.x + Math.sin(a) * r, y: h.y, z: h.z + Math.cos(a) * r }, 5);
  } }),
  /** he is held where he stands, and a cut comes after it */
  wedge: (m) => person(m, 'Mak', [cut({ id: 'slam', wind: 0.9, recover: 0.02, heavy: true, knock: 5, mul: 0.4, then: 'slash' }), cut({ wind: 0.8, recover: 1.2, chained: true, from: [0, 9], mul: 0.4 })], { takes: 2, shows: 1, covers: (p) => !p.f.act?.tell.struck, strike(p, act) { if (act.a.id !== 'slam') return; p.times++; if (there(p, 2.8)) m.bind(0.7); } }),
  /** he has no room, and then a great deal of it */
  short: (m) => person(m, 'Chow', [cut({ id: 'shove', from: [0, 1.5], wind: 0.5, recover: 1.1, reach: 1.7, arc: 140, mul: 0.3, heavy: true, knock: 10 })], { takes: 2, shows: 1, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), strike(p) { p.times++; } }, { keep: 0.9, speed: 4 }),
  /** a thing is thrown, and it does not come from where he stands */
  toss: (m) => person(m, 'Szeto', [cut({ id: 'throw', strike: 'shot', from: [2.6, 20], wind: 0.9, recover: 1, cd: 1.4, reach: 0.12, speed: 17, far: 24, mul: 0.4 }), cut({ wind: 0.7, from: [0, 2.6], recover: 1.1 })], { stays: true, takes: 2, shows: 1, covers: (p, b) => !b.bolt && !p.f.act?.tell.struck, strike(p) { p.times++; } }),
  /** his own heavy blow goes by, and she is in at the elbow */
  joint: (m) => person(m, 'Kwok', [cut({ wind: 0.55, recover: 1, mul: 0.6 })], { takes: 2, shows: 1, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), strike(p) { p.times++; } }),
  /** each cut of his misses by a hand, and the man has not gone anywhere */
  'half-step': (m) => person(m, 'Yeung', [cut({ wind: 0.6 })], { takes: 2, shows: 2, slips(p) {
    if (p.run) return true;
    if (p.open > 0 || p.f.act) return false;
    const { x, z } = p.to, s = p.times % 2 ? 1 : -1;
    p.run = { x: (-z * s * 0.9) / 0.18, z: (x * s * 0.9) / 0.18, left: 0.18 }; p.times++; if (p.times % 2 === 0) p.open = 0.9;
    p.f.fight.emit({ type: 'slipped', foe: p.f });
    return true;
  } }),
  /** a great blow goes up, and is not struck: he is beside him with a small one */
  swerve: (m) => person(m, 'Tsui', [cut({ id: 'slam', feint: true, wind: 0.6, recover: 0.02, then: 'slash', heavy: true }), cut({ wind: 0.5, recover: 1.1, chained: true, from: [0, 4.6] })], { takes: 2, shows: 1, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), tick(p) {
    const a = p.f.act;
    if (a && a !== p.before && a.a.chained) { p.times++; const { x, z, d } = p.to; if (d < 4) p.run = { x: (-z * 1.8 + x * (d - 1.6)) / 0.26, z: (x * 1.8 + z * (d - 1.6)) / 0.26, left: 0.26 }; }
    p.before = a;
  } }),
  /** one of them cuts, and the next cut is the other's */
  relay: (m) => person(m, 'The fire watch', [cut({ wind: 0.7, recover: 1, cd: 1.6 })], { takes: 2, shows: 1, covers: (p, b) => !p.f.act?.tell.struck && p.front(b, 2), strike(p) { p.times++; } }),
  /** out of the air, from right across the floor */
  stoop: (m) => person(m, 'Fung', [cut({ id: 'slam', from: [0, 11], wind: 1, recover: 1.3, cd: 1, strike: 'leap', reach: 1.6, heavy: true, knock: 6 })], { stays: true, takes: 2, shows: 2, strike(p) { p.times++; } }),
};

/** those of a shield wall who were struck in the same moment */
const struck = new WeakMap<Moves, { t: number; who: Set<Person> }>();
export const WALL = 4;
/** One of the shield wall. They come round him, and each holds the next one up: struck one or two at a time, nobody moves. All of them at once, and there is no wall */
const wall = (i: number) => (m: Moves): OwnKind => person(m, 'A shield wall', [cut({ wind: 0.9, recover: 0.6, cd: 3.4 + i * 0.4, from: [0, 2.6], mul: 0.4 })], { stays: true, takes: 1, sure: true,
  covers(p, b) {
    // (it takes a blow with weight in it. What falls on them from above falls on what they hold up)
    if (b.drop || !b.heavy) return true;
    let s = struck.get(m);
    if (!s || m.fight.time - s.t > 0.2) struck.set(m, s = { t: m.fight.time, who: new Set() });
    s.who.add(p);
    if (s.who.size < WALL) return true;
    for (const o of s.who) { const { x, z } = o.to; quits(o.f); o.b.shove(-x * 8, -z * 8, 3); }
    return false;
  },
  tick(p) {
    if (p.f.st !== 'fight' || p.f.act) return;
    const h = p.hero, a = (i * Math.PI) / 2; p.b.go({ x: h.x + Math.sin(a) * 1.9, y: h.y, z: h.z + Math.cos(a) * 1.9 }, 3.4);
  } });
/** They cover each other: when one of them is struck, the other is watching that, and for half a second only */
const watch = (m: Moves): OwnKind => person(m, 'The two on watch', [cut({ wind: 0.8, recover: 0.5, cd: 2.4 })], { stays: true, takes: 2, sure: true,
  covers: (p) => p.bare <= 0 && !all(m).some((o) => o !== p && m.fight.time - o.metAt < 0.5),
  met(p) { p.metAt = m.fight.time; } });
/** a man asleep on his feet, or as good as. Any noise, and it is over */
const sleeper = (m: Moves): OwnKind => person(m, 'A night guard', [cut({ wind: 0.7 })], { stays: true, takes: 9 }, { elite: false });

export const TAKERS: Record<string, (m: Moves) => OwnKind> = {
  yoke: wall(2),
  /** he sits behind a shield that nothing gets over or round: but there is a hand's breadth under it */
  rise: (m) => person(m, 'A man behind a door', [cut({ wind: 0.8, recover: 0.4, cd: 1.6 })], { takes: 2, sure: true, covers: (p) => p.bare <= 0 && doing(m) !== 'rise' }),
  snuff: sleeper,
  /** he is as wide as the wall he leans on, and nothing stops him for longer than it takes to say it */
  wedge: (m) => person(m, 'A loader', [cut({ id: 'slam', wind: 0.8, recover: 0.35, cd: 0.9, heavy: true, knock: 8 })], { stays: true, takes: 3, sure: true, covers: (p) => p.bare <= 0 && doing(m) !== 'wedge' }),
  /** he comes in until there is no room to swing, and leans on him with a tray before his chest */
  short: (m) => person(m, 'A man with a tray', [cut({ id: 'shove', from: [0, 1.4], wind: 0.9, recover: 0.4, cd: 1.6, reach: 1.7, arc: 140, heavy: true, knock: 7 })], { takes: 2, sure: true, covers: (p) => p.bare <= 0 }, { keep: 0.85, speed: 4.4 }),
  /** no blade goes through what he carries, nor a bottle that has only bounced off one; a bottle with a man's arm behind it does */
  toss: (m) => person(m, 'A man with a mattress', [cut({ wind: 0.8, recover: 0.5, cd: 2.6 })], { stays: true, takes: 2, sure: true, covers: (p, b) => !(b.bolt && p.bare > 0) }),
  /** plate from his neck to his knees, and slow */
  joint: (m) => person(m, 'A man in plate', [cut({ id: 'slam', wind: 0.9, recover: 0.8, cd: 0.8, heavy: true, knock: 8 })], { takes: 2, sure: true, covers: (p) => p.bare <= 0 }),
  /** a hook that goes round at the height of his shins. Out of a cut he steps back, a heavy one he takes on the shaft, and then it is his turn. Only somebody who has not gone away from the hook gets to him before he is back */
  'half-step': (m) => person(m, 'A man with a boat hook', [cut({ id: 'chop', low: true, wind: 0.75, recover: 0.42, cd: 0.7, heavy: true, reach: 3.1, arc: 170, knock: 9 }), ANSWER], { takes: 2, sure: true, covers: (p) => p.bare <= 0, slips: backs, tick: answers }),
  /** he strikes at nobody, until somebody lifts his arm for a heavy blow, or a line round him */
  swerve: (m) => person(m, 'A man who waits', [cut({ id: 'lunge', from: [9, 10], wind: 0.35, recover: 0.3, cd: 0.3, heavy: true, reach: 3.4, arc: 50, knock: 8 }), ANSWER], { takes: 2, sure: true, covers: (p, b) => p.bare <= 0 && p.front(b, 1.9), tick(p) {
    answers(p);
    const a = m.fight.fighter.act;
    if (p.f.st === 'fight' && !p.f.act && a?.move.heavy && a.t < a.move.wind && p.to.d < 3.6) p.b.ask('lunge', { far: true });
  } }),
  relay: watch,
  /** his pike stands straight up: whoever falls on him falls on that. What comes on a slant goes past the point */
  stoop: (m) => person(m, 'A man with a pike', [cut({ id: 'lunge', from: [0, 3.4], wind: 0.8, recover: 0.5, reach: 3.4, arc: 50, heavy: true, knock: 9 })], { stays: true, takes: 1, sure: true, covers: (_p, b) => !(b.drop && (m.arts.find((a) => a.id === 'stoop') as Stoop).busy) }),
};
/** who stands with them: `free`, it is not him who has to be beaten */
export const CREW: Partial<Record<string, readonly { kind: (m: Moves) => OwnKind; at: Vec; facing?: number; free?: true }[]>> = {
  yoke: [1, 3, 0].map((i) => ({ kind: wall(i), at: { x: i === 1 ? 5 : i === 3 ? -5 : 0, y: 0, z: i === 0 ? 9 : 2 } })),
  snuff: [{ kind: sleeper, at: { x: 5, y: 0, z: -6 }, facing: Math.PI }, { kind: sleeper, at: { x: -5, y: 0, z: -6 }, facing: Math.PI }],
  toss: [{ kind: (m) => person(m, 'A man with bottles', [cut({ id: 'throw', strike: 'shot', from: [2, 20], wind: 0.9, recover: 0.6, cd: 1.5, reach: 0.12, speed: 18, far: 24, mul: 0.4 })], { stays: true, takes: 1, sure: true, covers: () => true }), at: { x: 0.9, y: 0, z: -9 }, free: true }],
  relay: [{ kind: watch, at: { x: 3.5, y: 0, z: -1 } }],
};
