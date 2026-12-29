// The way on foot to what his quests ask of him: gate by gate (../city/road.ts), and between two gates corner by corner over the enemies' floors. The arrow, the rim of the map and the metres in the
// tracker follow it (Mmo.roads), so that nothing points through the rock. Where no way on foot leads there but a travel stop does, they lead to the nearest stop he can walk to; and where that
// doesn't help either, they point straight at it.
import RAPIER from '@dimforge/rapier3d-compat';
import { G_PLATFORM, G_WORLD, groups } from '../../core/physics';
import { M } from '../../metrics';
import { OVER, outOfDitch } from '../../districts/dragon-gate/ditch';
import type { Vec } from '../../core/hook';
import { tracked } from '../../mmo/hud/quests';
import type { Road } from '../../mmo/state';
import type { Part } from '../open';
import type { Trips } from '../../ways/gates';
import type { TileNav } from '../../ways/nav';
import { meant } from '../city/meant';
import { arrow } from '../city/reach';
import { HOUSE_STAIRS, onRoof, type Door } from '../city/road';
import { Way } from '../stories/way';
import { ends, enters, folded, next, on as along, onFold, type On } from '../folds';

/** s between two looks; m: a gate so near is passed; m: he has turned round at a gate and gone back so far; m: he has left the corners he was given; m: over floors further away than this nobody asks */
const /** m: so much nearer another district's box is, and he is no longer in the last one */ STRAY = 20, /** m: a goal so near a folded stair, between its foot and its head, may lie on a floor halfway up: that only the floors know */ ASKED = 8, /** m: so near its line he is on the stair */ TREADS = 0.9, /** m: so near the middle of a flight he goes straight up or down it: it is 1.2 m wide, and he 0.7 */ LINE = 0.4, /** m: so near he sees whether the way is free */ PLAIN = 12, /** m: and so much of it may be without a floor, in a beat */ OPEN = 2.5, /** m: further from the middle of the floor's nearest piece he isn't on it; s he is shown back to it at a time */ ASIDE = 0.2, BACKS = 4, /** m: so far off at most is a floor he can step on to */ STEPS = 3, /** m ahead of him that he looks whether something bars the way */ SOON_THERE = 2.5, /** m over his feet: what stands so high is a wall to him */ CHEST = 1.2, /** m: no nearer to him does the arrow show a floor to step on to, if there is ground beyond it */ STRIDES = [2, 1.5, 1] as const, /** m round him where his way may begin */ BESIDE = [1, 2, 3, 4], /** m: so far from both ends, and so near the line between them, he rides */ ABOARD = [3, 5] as const, /** m up or down: from there on an arrow at the thing itself is no way */ DEEP = 4, EVERY = 0.25, PASSED = 2.5, /** m before a gate: from there on the way behind it is asked for */ SOONER = 60, BEHIND = 25, OFF = 7, FAR = 170, /** s without a metre's headway */ HANGS = 2, /** the cosine of the bend up to which a corner is passed early: round a sharper one he goes to the corner itself. A thin railing between two floors is not to be seen in them */ BENDS = 0.7, /** m before it */ EARLY = 1.6, /** m: a leg that leaves the straight line between its ends by more, up or down, gets a place between, looked for every so many m */ SAGS = 0.3, EACH = 1, /** m: so near a corner he has been at it, and so far on the leg behind it he is past it without that; m: gone back so far, he has it before him again */ AT = 0.7, /** m: so near he is on it */ ON = 0.2, PAST = 1.2, AGAIN = 3, /** m, s: a corner so near him, with him standing there so long, is behind him */ FEET = 1, STANDS = 1, /** floors a search looks at before it gives up (4 s of them); s: so long an answer is waited for */ MOST = 200_000, WAITS = 40, /** till it is there: s that the last corner still holds, and m it may be off; m: a nearer first step of the rough way is none */ KEEPS = 6, NEAR = 40, STEP = 4, /** m: with no floor so near, a place hangs in the air */ HANGING = 3, /** m: rings round him on which a way out is looked for, and how far down; pieces of ground asked for at most; m and s that the answer holds */ RINGS = [2, 4, 7, 11, 16, 22, 30], DOWN = 90, PIECES = 14, MOVED = 5, HOLDS = 6, /** m: a nearer point the picture doesn't show (src/mmo/hud/over.ts): one further off, if there is any; and s before it is asked anew for that */ SHOWN = 3, SOON = 1, /** m: so high he leaps */ LEAPS = 2, /** s: whoever hangs in one place for so long is asked for anew though it is the same place; m: he has fallen, and what he was given lies over him */ STUCK = 8, /** m along and m up or down: a goal so near he sees, and is led straight to it if the floors know no way there, or only one so many times as long (a gap in a board wall that they have whole) */ SEES = [4.5, 1] as const, ROUND = 8, /** m */ BYE = 60, FELL = 6, /** m: a corner so near on the plan and so far down is straight below him */ UNDER = [1.3, 1.5] as const, /** m: to a gate further off he is led by a place between, no nearer to him than that, and rather not further than that; and m of height the two may lie apart */ LONG = 150, /** m into the district he has come from: then he is in it again */ BACK = 8, HOP = [25, 110], /** m that it must bring him nearer to the gate: more than the 6 at which he is there, so that he is never sent to and fro */ BRINGS = 12, LEVEL = 6;
export { HOUSE_STAIRS as CLIMBS } from '../city/road';
/** m ahead of him that he looks for the end of the ground, and m down that still are a step */ const GAPES = [15, 1.2] as const, /** floors a way round it is looked for over, at once */ NEARBY = 2500, /** m: only for so near a goal, and s till it is looked for again where there was none */ CLOSE = 70, AGAIN_NEAR = 5;
/** m: a way that begins further off than that begins there; so near its line he is on it; s that he is shown its beginning without getting on */ const FIRST = [1.2, 0.9, 9] as const;
/** a corner, or only a place on the floor between two */ type Leg = Vec & { readonly mid?: true; /** a point of a stair that folds back (../folds.ts) */ readonly fold?: true };
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** What is remembered of the way to one goal. (It was one for all of them: at a gate the side job behind him said that he was going back through it, and the main quest sent him to and fro there, for ever) */
/** a short way round to a near place, looked for at once: its first corner, or null for none; `by`: one right beside him before that */ interface Round { to: Vec; when: number; at: Vec | null; by: Vec | null; from: Vec }
/** m to each side where a way round something is looked for, places looked at for it at most, and half his breadth with a finger to spare */ const WIDE = 4.5, LOOKS = 500, BROAD = 0.34;
/** The net under all of it: he has followed the arrow for so many m, within so many s, and is back within so many m of where he was; so much of it he went where it pointed; m from one mark to the next */
const RETURNS = { m: 8, s: 180, near: 2, led: 0.7, step: 1 } as const, /** m: what is struck out before him, half as wide, and how far before him; so often at most; m of way without a skipped corner after the first time */ STRUCK = { half: 0.6, on: 0.8, most: 3 } as const, STRICT = 30;
interface Loop { goal: Vec; marks: { at: Vec; when: number; m: number; led: number }[]; m: number; led: number; /** he was there last */ was: Vec; times: number[]; /** till he has made so much way no corner is skipped */ strict: number; struck: number }
interface Mine {
  /** One continuous approach to a gate. Kept separately for each tracked goal. */
  lead?: { from: string; gate: Door; feet: Vec; goal: Vec; when: number; path: string };
  /** He stands still at something: the corners that lead him round it or back on to the floor, and the corner of his way that it bars */ back?: { to: Vec; from: Vec; corners: Vec[]; when: number } | null; /** the marks he has left on the way to this goal */ loop?: Loop; /** ... to the corner or the place he is led to, where a railing or an edge lies between */ round?: Round; /** the corner he is on such a way round to */ turns?: Vec | null; /** ... and to the goal itself, while the floors haven't answered */ near?: Round; /** no trip leads there on foot, till then */ barren?: { key: string; until: number }; /** the last good corner */ good: { at: Vec; when: number } | null; /** the way out from where nothing leads on */ found: { at: Vec; to: Vec; from: Vec; when: number; /** only a leap leads there */ leap: boolean } | null; /** the gate he has just come to, and where the way goes from it */ past: { at: Vec; to: string; from: string | undefined; next: Vec } | null; /** a place of the same district on the way to a far gate */ between: { to: Vec; at: Vec } | null; /** the travel stop for it */ rides: { goal: Vec; at: Vec | null; asked: number } | null; /** On a stair that folds back: the place he was being led to when he came on to it, and for which goal. It holds till he is off the stair or at the end of his way on it */ held?: { goal: Vec; aim: Vec } | null; /** ... and whether his way there goes up it, as far as is known before the floors have answered */ climbs?: { to: Vec; of: On['fold']; up: boolean | null; when: number }; /** the gate he last came near to */ came?: Vec; /** the way behind the next gate was asked for, and when */ asked?: { key: string; when: number }; /** what the tracker says of a quicker way */ quicker?: ReturnType<typeof import('../city/quicker').keeps> }
/** mission 4's words for it, src/one/m4/roofs.ts */ export const LEAP = 'Jump, and hold: the umbrella';
const keyed = (at: Vec): string => `${at.x.toFixed(1)} ${at.y.toFixed(1)} ${at.z.toFixed(1)}`;
const none = (): Mine => ({ good: null, found: null, past: null, between: null, rides: null });
export default {
  id: 'road', places: ['city'],
  async begin(o) {
    if (o.inside) return; const { CARDS, away, nearest, whose } = await import('../city/district'), { doors, long, road } = await import('../city/road'), { keeps } = await import('../city/quicker'), { game: { hero }, mmo, fight, visit: { quests } } = o, gates = doors(CARDS, (id) => quests.done(id));
    /** m on foot from one place to another */ const foot = (a: Vec, b: Vec): number | null => { const way = road(a, b, CARDS, gates); return way && long(a, way, b); };
    /** the corners to a gate or a goal, by where that is */ const ways = new Map<string, { way: Way | null; from: Vec; asked: number; /** where he last got on, and when */ at: Vec; since: number; /** the last of its corners he was at, and the one he is led to; and how near he has come to that */ was: number; to: number; near: number; /** it is asked, and not answered yet */ waits: boolean; /** it begins some steps beside him, and there he goes first */ first?: Vec | null; /** there is none: the floor he can get to that lies nearest */ close?: Vec; /** on foot all along */ foot: boolean; /** the last answer was that there is none */ barren: boolean; /** asked before he was at the gate it begins at (`ahead`), and he isn't there yet */ soon?: boolean; /** he was last led by it */ used?: number }>(); let t = EVERY, clock = 0;
    /* (the floors further round him: those of the enemies end 64 m off) */ const floors = fight.nav as unknown as { far?: object | null }, nav = (floors.far ?? floors) as { ask?(a: Vec, b: Vec, done: (way: Vec[] | null, near?: Vec) => void, walks?: boolean, most?: number): void; nearest(p: Vec, r?: number): Vec | null; lineClear(a: Vec, b: Vec): boolean; close?(min: Vec, max: Vec, by: string): unknown; open?(by: string): void; path?(a: Vec, b: Vec, most: number, walks: boolean): Vec[] | null };
    /** The corners with the floor's height between them. A stair and its landing are one leg, and halfway down it he was so far under the line from end to end that the street behind the railing lay
     *  nearer: then the arrow took the stair's foot for passed */
    const floored = (all: readonly Vec[]): Leg[] => all.flatMap((b, i) => {
      const a = all[i - 1]; if (!a) return [b]; const n = Math.min(5000, Math.floor(gap(a, b) / EACH)), out: Leg[] = []; let last: Vec = a, y = a.y;
      for (let k = 1; k < n; k++) { const at = (q: number): number => q * (k / n), p = { x: a.x + at(b.x - a.x), y, z: a.z + at(b.z - a.z) }, on = nav.nearest(p, 1.5); if (!on) continue; y = on.y; const left = Math.hypot(b.x - last.x, b.z - last.z) || 1, line = last.y + (b.y - last.y) * (Math.hypot(p.x - last.x, p.z - last.z) / left); if (Math.abs(y - line) > SAGS) { last = { ...p, y }; out.push({ ...last, mid: true }); } }
      return [...out, b];
    });
    /** Till the answer is there: the last corner he was led to, if it still lies before him; or else where the way over the pieces of ground goes first (ways/gates.ts: known at once, but only roughly).
     *  Never the goal itself through a wall */
    /** by quest; `me` is the one that is asked for just now */ const mine = new Map<string, Mine>(); let me = none(); const { trips } = fight.nav as unknown as { trips?: Trips }, pieces = nav as unknown as Partial<Pick<TileNav, 'pieceAt'>>;
    const sees = (at: Vec): boolean => gap(hero.pos, at) < SEES[0] && Math.abs(hero.pos.y - at.y) < SEES[1];
    /** On a stair that folds back, till the floors have answered: its next point, up or down it by which of its two ends lies nearer to `at` over the pieces of ground. Null for what lies beside the stair itself */
    const steps = (at: Vec): Vec | null => {
      const it = onFold(hero.pos); if (!it || !trips?.size || !pieces.pieceAt) return null; const { fold } = it, foot = fold[0]!, head = fold.at(-1)!, its = along(fold, at); /* (it lies on the stair: a gate) */ if (its.off < TREADS) return Math.abs(its.s - it.s) > PASSED ? next(it, its.s > it.s) : null; if (at.y > foot.y - 2 && at.y < head.y + 2 && fold.some((q) => Math.hypot(at.x - q.x, at.z - q.z) < ASKED)) return null;
      let c = me.climbs; if (!c || c.of !== fold || gap(c.to, at) > 1 || clock - c.when > KEEPS) {
        const to = pieces.pieceAt(at, 4), far = (from: Vec): number => { const k = pieces.pieceAt!(from, 1.5), way = k && to ? trips!.plan(from, k, at, to) : null; if (!way) return Infinity; let l = 0, q = from; for (const g of way) { l += gap(q, g.at); q = g.then ?? g.at; } return l; };
        const [down, up] = ends(it), a = down + far(foot), b = up + far(head); me.climbs = c = { to: { ...at }, of: fold, up: a === b ? null : b < a, when: clock };
      }
      return c.up === null ? null : next(it, c.up);
    };
    /** the trip on foot; that there is none holds for a while, or both would be planned anew at every look */
    const walked = (p: Vec, from: string, at: Vec, to: string): import('../../ways/gates').Leg[] | null => { const key = `${from} ${to}`; if (me.barren?.key === key && clock < me.barren.until) return null; const legs = trips!.plan(p, from, at, to, true); if (!legs) me.barren = { key, until: clock + HOLDS }; return legs; };
    /** The ground ends between him and there, before any wall does (m that he looks ahead; m down that still are a step) */
    const gapes = (to: Vec): boolean => {
      const { phys } = fight as Partial<typeof fight>, p = hero.pos, d = Math.hypot(to.x - p.x, to.z - p.z); if (!phys || !hero.grounded || d < 0.5) return false; const x = (to.x - p.x) / d, z = (to.z - p.z) / d;
      for (let s = 0.5, y = p.y; s < Math.min(d, GAPES[0]); s += 0.5) { const a = p.x + x * s, b = p.z + z * s; if (phys.cast(a - x * 0.5, y + CHEST, b - z * 0.5, x, 0, z, 0.5)) return false; const hit = phys.cast(a, y + 0.9, b, 0, -1, 0, 0.9 + GAPES[1]); if (!hit) return true; y += 0.9 - hit.t; }
      return false;
    };
    /** Till the answer is there the arrow never sends him over an edge. Where the straight line to that place leads over one: the first corner of a short way round to it, looked for at once and over few floors; and if that isn't found, no arrow at all for so long.
     *  (From Mrs Yiu's gangway the next piece of ground lay beyond the open shaft: whoever ran there while the answer was late fell 33 m, 25 December 2026) */
    const safely = (to: Vec, /** their answer is still to come */ waits: boolean): Vec => {
      return (gapes(to) ? round(to, 'round') : to) ?? /* (they know no way, or it is too far off to ask them: then he may leap, and the arrow stands there. At Riverside's stop and Sky Cable's tea it lay at his feet for ever) */ (waits ? { ...hero.pos } : to);
    };
    /** The first corner of a short way on foot to that place, looked for at once and over few floors; null where none is known, or where he can't run at it from where he stands */
    const round = (to: Vec, of: 'round' | 'near'): Vec | null => {
      const p = hero.pos, had = me[of], known = had && gap(had.to, to) <= 1 ? had : null, free = (c: Vec | null): boolean => !!c && gap(p, c) > 0.3 && !gapes(c) && !barred(p, c);
      /* (on the very edge the first corner lies half a metre beside him, and the next one round the bend) */ const runs = (q: Round): Vec | null => (q.at && free(q.at) ? q.at : q.at && free(q.by) ? q.by : null);
      if (known && (known.at ? clock - known.when <= 1 && gap(p, known.at) >= FEET : clock - known.when <= (of === 'near' ? AGAIN_NEAR : 1) && gap(p, known.from) <= MOVED)) { const c = runs(known); /* (pushed off it since: looked for anew at once) */ if (c || !known.at || gap(p, known.from) < 0.5) return c; }
      const a = nav.nearest(p, 2), b = nav.nearest(to, 2), way = (a && b && nav.path?.(a, b, NEARBY, true)) || [], i = way.findIndex((c) => gap(p, c) > FEET);
      return runs(me[of] = { to: { ...to }, when: clock, at: way[i] ?? null, by: way[i - 1] ?? null, from: { ...p } });
    };
    /* (first the way itself, if it is a short one. The pieces of ground know it only roughly: at the head of the Tower Stair they said "round by the square", the floors a second later "down the stair", and he ran to and fro between the two, mission 2, 25 December 2026) */
    /** their answer is still to come, and wasn't none the last time */ const pending = (at: Vec): boolean => { const it = ways.get(keyed(at)); return it ? it.waits && !it.barren : gap(hero.pos, at) < FAR; };
    const meanwhile = (at: Vec): Vec => (onFold(hero.pos) || sees(at) || gap(hero.pos, at) > CLOSE ? null : round(at, 'near')) ?? safely(roughly(at), pending(at));
    const roughly = (at: Vec): Vec => {
      const p = hero.pos, step = steps(at); if (step) return step; if (sees(at)) return at; /* (at a gate, with the answer behind it still to come: he waits there for some seconds, rather than be led wrong) */ const it = ways.get(keyed(at)); if (me.came && it?.waits && !it.barren && clock - it.asked < KEEPS && gap(p, me.came) < PASSED) return me.came; if (me.good && clock - me.good.when < KEEPS && gap(p, me.good.at) > FEET && gap(p, me.good.at) < NEAR) return me.good.at;
      const from = trips?.size ? pieces.pieceAt?.(p) : null, to = from ? pieces.pieceAt?.(at, 4) : null; /* (on foot, if there is any such way: the answer that is awaited asks for that first too. From Mrs Yiu's platform the leap off the crooked bridge was the shorter one, and for some seconds the arrow lay over its rope: he fell 112 m) */ const leg = from && to ? (walked(p, from, at, to) ?? trips!.plan(p, from, at, to))?.find((l) => gap(p, l.at) > STEP)?.at : null; return (leg && (enters(p, leg) ?? leg)) || (me.found && gap(me.found.to, at) < 1 && gap(me.found.from, p) < MOVED ? me.found.at : at);
    };
    /** the floor `search` has found lies beside or under him, and no way leads there */ let by = false;
    /** Nothing leads on from where he stands: a ledge, a roof, the bare rock he fell on. Then to the nearest floor beside or under him from where there is a way; if there is none, `at` itself */
    const out = (at: Vec, /** the floor he can get to that lies nearest to it */ close?: Vec): Vec => {
      const p = hero.pos; if (me.found && gap(me.found.to, at) < 1 && gap(me.found.from, p) < MOVED && clock - me.found.when < (gap(me.found.at, p) < SHOWN ? SOON : HOLDS)) return me.found.at; by = false; const it = trips?.size && pieces.pieceAt ? search(at) : null; /* (nothing leads there at all, and it lies high over him or deep under him: as near to it as he can get, and only from there at the thing itself) */ const best = !it && close && !o.played && Math.abs(at.y - p.y) > DEEP && gap(p, close) > SHOWN && gap(close, at) < gap(p, at) - SHOWN ? close : null; me.found = { at: it ?? best ?? at, to: { ...at }, from: { ...p }, when: clock, leap: !!it && by }; return me.found.at;
    };
    /** Only a leap gets him off here, on to that floor, and he can take it: under the umbrella, and with nobody at his back. (On the bare cliff over Sparrow Town he stood under an arrow that went down, and nothing told him that he may) */
    const leaps = (to: Vec, goal: Vec): boolean => !!me.found?.leap && to === me.found.at && hero.pos.y - to.y > DEEP && /* (never away from a goal over him, or from an iron he can take: under the high roof's in mission 16 it sent him down into the alley, and that cost five minutes) */ goal.y < hero.pos.y - 1 && !hero.hook && hero.grounded && hero.umbrella && o.calm && !o.played && /* (and never into water) */ !hero.catches?.water({ ...to, y: to.y + 0.2 });
    /** a wall stands between the two, higher than he climbs in passing: at his chest */
    const wall = (q: Vec): boolean => { const p = hero.pos, { phys } = fight as Partial<typeof fight>, d = Math.hypot(q.x - p.x, q.z - p.z); return !!phys && d > 0.05 && [-0.34, 0, 0.34].every((k) => phys.cast(p.x - (q.z - p.z) / d * k, p.y + CHEST, p.z + (q.x - p.x) / d * k, (q.x - p.x) / d, 0, (q.z - p.z) / d, d)); };
    const search = (at: Vec): Vec | null => {
      const p = hero.pos, piece = (q: Vec, r: number): string | null => pieces.pieceAt!(q, r), to = piece(at, 4); if (!to) return null; const known = new Map<string, boolean>();
      const leads = (q: Vec): boolean => { const k = piece(q, 0.6); if (!k) return false; let can = known.get(k); if (can === undefined) { if (known.size >= PIECES) return false; known.set(k, can = !!trips!.plan(q, k, at, to)); } return can; };
      const here = piece(p, 2), first = here ? trips!.plan(p, here, at, to)?.find((l) => gap(p, l.at) > STEP)?.at : null; if (first && !(gap(p, first) < RINGS[3] && wall(first))) return first; by = true; /* (in the ditch round the opening of Dragon Gate Square it lay 2 m from him, on the edge over it, and no arrow was to be seen) */ let near: Vec | null = null, /* (a wall between, higher than he climbs in passing: only if there is no other. Behind a house in Sparrow Town it pointed at the stair through the house, for 75 s) */ walled: Vec | null = null;
      for (const r of RINGS) { let best: Vec | null = null; for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; /* (the uppermost floor there: what lies under it is under a roof) */ for (let y = p.y + 1; y > 0 && y > p.y - DOWN; y--) { const q = nav.nearest({ x, y, z }, 0.7); if (!q) continue; if (leads(q)) { if (wall(q)) { walled ??= q; break; } /* (of those equally far the one most nearly as high as he: up a kerb rather than down a cliff) */ if (gap(p, q) < SHOWN) near ??= q; else if (!best || Math.abs(q.y - p.y) < Math.abs(best.y - p.y) - 0.1) best = q; } break; } } /* (with the deck right beside him nothing deep in the opening) */ if (best && !(near && Math.abs(best.y - p.y) > LEAPS)) return best; } return near ?? walled;
    };
    const corner = (at: Vec): Vec => { const to = led(at); if (to) { if (to !== at) me.good = { at: to, when: clock }; return to; } return meanwhile(at); };
    /** Something solid stands in his way there within so many m, for his whole breadth. (The floors are measured from their middle, and he may stand beside them: along a wall that is nothing, behind a railing's end it is) */
    const barred = (p: Vec, to: Vec, far = SOON_THERE): boolean => {
      const { phys } = fight as Partial<typeof fight>, d = Math.hypot(to.x - p.x, to.z - p.z), l = gap(p, to); if (!phys || !hero.grounded || d < 0.05) return false; const x = (to.x - p.x) / d, z = (to.z - p.z) / d;
      for (const y of [0.45, 0.9]) for (const k of [-0.34, 0, 0.34]) if (phys.cast(p.x - z * k, p.y + y, p.z + x * k, (to.x - p.x) / l, (to.y - p.y) / l, (to.z - p.z) / l, Math.min(l, far))) return true; return false;
    };
    /** The nearest floor he can step on to from where he stands, with nothing solid between, for his whole breadth. (He stood on the outer side of a railing, and the nearest floor lay on the inner one) */
    let asked: { p: Vec; f: Vec } | null = null; const onto = (p: Vec): Vec | null => {
      const q = nav.nearest(p, 2), { phys } = fight as Partial<typeof fight>; if (!q || !phys || Math.hypot(q.x - p.x, q.z - p.z) <= ASIDE) return q;
      const free = (f: Vec): boolean => !barred(p, f, STEPS);
      if (asked && gap(asked.p, p) < 0.2) return asked.f; let f: Vec | null = free(q) ? q : null;
      if (!f) { const near: Vec[] = []; for (let x = Math.ceil((p.x - STEPS) * 2) / 2; x <= p.x + STEPS; x += 0.5) for (let z = Math.ceil((p.z - STEPS) * 2) / 2; z <= p.z + STEPS; z += 0.5) near.push({ x, y: p.y, z }); near.sort((a, b) => gap(a, p) - gap(b, p)); for (const c of near) { const on = nav.nearest(c, 0.3); if (on && Math.abs(on.y - p.y) < 0.8 && gap(on, p) > 0.1 && free(on)) { f = on; break; } } }
      asked = { p: { ...p }, f: f ?? q }; return asked.f;
    };
    /** That floor lies at his feet: then a point some steps on, towards the corner or straight over it, as far as nothing bars him. (Whoever takes 0.3 m for being there stood still at it, four times between The Four Towers and Sparrow Town) */
    const onward = (p: Vec, f: Vec, to: Vec): Vec => {
      const off = Math.hypot(f.x - p.x, f.z - p.z); if (off >= STRIDES[2]) return f;
      for (const [x, z] of [[to.x - f.x, to.z - f.z], [f.x - p.x, f.z - p.z]] as const) { const l = Math.hypot(x, z); if (l < 0.05) continue; for (const m of STRIDES) { const c = nav.nearest({ x: f.x + x / l * m, y: f.y, z: f.z + z / l * m }, 0.8); if (c && gap(c, p) > 0.8 && nav.lineClear(f, c) && !barred(p, c, STEPS)) return c; } }
      return f;
    };
    /** Round what stands in the straight line to a corner, though the floors, felt every half metre, call it free: looked for with his own breadth, a quarter of a metre at a time and few metres round him, and only where he can't go straight.
     *  Its corners, the last one being where nothing bars the line any more; null if there is none. (Before Red Door's stop he hung at the corner of a stand, 12 m from it: the line went past it by a hand's breadth) */
    const bypass = (p: Vec, to: Vec): Vec[] | null => {
      const { phys } = fight as Partial<typeof fight>; if (!phys?.world) return null; const S = 0.25, N = Math.round(WIDE / S), W = 2 * N + 1, y = new Float32Array(W * W).fill(NaN), g = new Float32Array(W * W).fill(Infinity), from = new Int32Array(W * W).fill(-1), done = new Uint8Array(W * W), open: { i: number; f: number }[] = [];
      const at = (i: number): Vec => ({ x: p.x + (i % W - N) * S, y: y[i]!, z: p.z + (Math.floor(i / W) - N) * S }), start = N * W + N, body = new RAPIER.Capsule(0.32, BROAD); y[start] = p.y; g[start] = 0; open.push({ i: start, f: 0 });
      for (let looks = 0; open.length && looks < LOOKS; looks++) {
        let k = 0; for (let j = 1; j < open.length; j++) if (open[j]!.f < open[k]!.f) k = j; const { i } = open.splice(k, 1)[0]!; if (done[i]) { looks--; continue; } done[i] = 1; const q = at(i);
        if (i !== start && gap(p, q) > 0.6 && !barred(q, to) && nav.nearest(q, 0.5) && nav.lineClear(nav.nearest(q, 0.5)!, to)) {
          const all: Vec[] = []; for (let n = i; n >= 0 && n !== start; n = from[n]!) all.unshift(at(n)); const out: Vec[] = []; let a = p; for (let j = 0; j < all.length;) { let l = j; while (l + 1 < all.length && !barred(a, all[l + 1]!, WIDE * 2)) l++; out.push(a = all[l]!); j = l + 1; } return out;
        }
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
          const c = i % W + dx, r = Math.floor(i / W) + dz, n = r * W + c; if (c < 0 || r < 0 || c >= W || r >= W || done[n]) continue; const x = q.x + dx * S, z = q.z + dz * S, hit = phys.cast(x, q.y + 0.6, z, 0, -1, 0, 1.1); if (!hit) continue; const h = q.y + 0.6 - hit.t;
          if (phys.world.intersectionWithShape({ x, y: h + M.stepHeight + 0.32 + BROAD, z }, { x: 0, y: 0, z: 0, w: 1 }, body, undefined, groups(0xffff, G_WORLD | G_PLATFORM))) continue; const cost = g[i]! + S; if (cost >= g[n]!) continue; g[n] = cost; y[n] = h; from[n] = i; open.push({ i: n, f: cost + Math.hypot(x - to.x, z - to.z) });
        }
      }
      return null;
    };
    /** The floor his way begins on: the nearest, or one some steps beside it on his own height, if only from there a way leads on. (At the head of Temple Yard's lift a sliver of floor lies behind the cage, and nothing leads off it but the shaft: fifty times the arrow sent him down again, and at the foot up) */
    const begins = (p: Vec, at: Vec): Vec | null => {
      const q = onto(p), to = trips?.size && pieces.pieceAt ? pieces.pieceAt(at, 4) : null; if (!to) return q; const known = new Map<string, boolean>();
      const leads = (f: Vec): boolean => { const k = pieces.pieceAt!(f, 0.6); if (!k) return false; let can = known.get(k); if (can === undefined) known.set(k, can = !!trips!.plan(f, k, at, to)); return can; };
      /* (none behind a wall: on a shop's roof in Sparrow Town his way began in the house behind it) */ /* (nor on the landing over his head) */ if (q && Math.abs(q.y - p.y) < 1 && leads(q) && !wall(q)) return q; for (const r of BESIDE) for (let i = 0; i < 12; i++) { const a = i / 6 * Math.PI, f = nav.nearest({ x: p.x + Math.sin(a) * r, y: p.y, z: p.z + Math.cos(a) * r }, 0.7); if (f && Math.abs(f.y - p.y) < 0.8 && leads(f) && !wall(f)) return f; } return q;
    };
    /** From one end of a flight to the other (`a` to `b`, both of a stair that folds back): he is still on the landing it begins at, and beside its line, or behind its beginning by some steps */
    const besides = (p: Vec, a: Leg, b: Leg): boolean => {
      const l = Math.hypot(b.x - a.x, b.z - a.z); if (!a.fold || !b.fold || Math.abs(b.y - a.y) < 1 || l < 1 || Math.abs(p.y - a.y) > 0.8 || gap(p, a) > STEPS) return false;
      const x = (b.x - a.x) / l, z = (b.z - a.z) / l; return Math.abs((p.x - a.x) * z - (p.z - a.z) * x) > LINE;
    };
    /** The floors are asked for the way from `p` to `at`, from the floor `a` to the floor `b`; `soon`: before he is there */
    type Asked = NonNullable<ReturnType<typeof ways.get>>; const asks = (key: string, at: Vec, p: Vec, a: Vec | null, b: Vec | null, has?: Asked, soon = false): void => {
      const one = { way: has?.way ?? null, from: { ...p }, asked: clock, at: { ...p }, since: clock, was: 0, to: 0, near: Infinity, waits: !!a && !!b, first: null as Vec | null, close: undefined as Vec | undefined, foot: !!has?.foot, barren: !!has?.barren, soon, used: has?.used }; ways.set(key, one); if (ways.size > 12) ways.delete(ways.keys().next().value!);
      const comes = (path: Vec[] | null, near?: Vec): void => { /* (none from there yet, perhaps because its floors aren't in: then he asks at the gate himself) */ if (one.soon && !path?.length) { if (ways.get(key) === one) ways.delete(key); return; } one.close = near; one.barren = !path?.length; /* (no way but the one that was struck out: then it stays) */ if (!path?.length) for (const [id, m] of mine) if (m.loop?.struck) { nav.open?.(`the arrow's loop, ${id}`); m.loop.struck = 0; m.loop.times = []; } one.way = path?.length ? new Way(floored(folded([a!, ...path]))) : null; one.first = soon ? null : one.way && (enters(p, path![0]!) ?? (gap(p, a!) > FIRST[0] ? a : null)); one.was = one.to = 0; one.waits = false; /* (he stands there from now on: counted from before the answer, its first corner was passed at once, and on the folded stair in the Hanging Village he ran at the next flight from beside it) */ one.since = clock; };
      /* (from a roof he may have got up on there is often no way on foot: then one with a leap down) */ if (a && b) nav.ask!(a, b, (path) => { one.foot = !!path?.length; if (path?.length) comes(path); else nav.ask!(a, b, comes, false, MOST); }, true, MOST);
    };
    /** the next corner on the way to `at`; that itself where there is no way; null while nobody knows yet */
    /** On a mound over paving, the first node can sit directly under his feet.
     *  Keep that bearing down a continuous slope to the same paving. A ledge,
     *  another storey, or a wall gives no such way down. */
    const downSlope = (p: Vec, first: Vec): Vec | null => {
      const { phys } = fight as Partial<typeof fight>, drop = p.y - first.y;
      if (!phys || drop < FEET || drop > UNDER[1]) return null;
      const x = first.x - p.x, z = first.z - p.z, d = Math.hypot(x, z);
      if (d < 0.05 || d > 0.4 || nav.nearest(p, FEET)) return null;
      let y = p.y;
      for (let m = 0.5; m <= 3; m += 0.5) {
        const a = p.x + x * m / d, b = p.z + z * m / d;
        const hit = phys.cast(a, y + 0.25, b, 0, -1, 0, 0.75);
        if (!hit || hit.t < 0.2) return null;
        y += 0.25 - hit.t;
        if (m < FEET || Math.abs(y - first.y) > 0.15) continue;
        const end = { x: a, y, z: b };
        if (nav.nearest(end, 0.4) && nav.lineClear(first, end) && !barred(p, end)) return end;
        break;
      }
      return null;
    };
    const led = (at: Vec): Vec | null => {
      const p = hero.pos, treads = !!onFold(p, TREADS), key = keyed(at), has = ways.get(key), w = has?.way; if (has) has.used = clock; /* (from here on he waits for it himself) */ if (has?.soon) { has.soon = false; has.at = { ...p }; has.since = clock; if (has.waits) has.asked = clock; } if (has && gap(p, has.at) > 1) { has.at = { ...p }; has.since = clock; }
      /* (whoever hangs at a corner gets his way anew from there, once for each spot; and again if he still hangs much later) */ const hangs = !!has && clock - has.since > HANGS && (gap(p, has.from) > 1 || clock - has.asked > STUCK) && /* (on a folded stair the way anew is the same way) */ !(treads && (w?.corners[has.to] as Leg | undefined)?.fold && clock - has.asked < STUCK), off = hangs || (w ? astray(w, p) > OFF : !has || (clock - has.asked > 3 && gap(p, has.from) > 4));
      if (off && nav.ask && hero.grounded && gap(p, at) < FAR && (!has || clock - has.asked > 1) && /* (the answer takes seconds, and whoever ran about threw it away with a new question every three) */ !(has?.waits && clock - has.asked < WAITS)) {
        asks(key, at, p, begins(p, at), nav.nearest(at, 4), has);
      }
      const now = ways.get(key); if (!w || !has) return now && !now.waits ? (sees(at) ? at : out(at, now.close)) : null; /* (he is far from the old way, and the new one isn't there yet) */ if (now?.waits && astray(w, p) > OFF) return null; const all = w.corners as readonly Leg[], s = w.along(p); if (sees(at) && w.long - s > gap(p, at) * ROUND + SEES[0] && !(treads && rises(at))) return at; const real = (i: number): number => { while (all[i]?.mid) i++; return i; }, clear = (i: number): boolean => { if (treads && all[i]!.fold) return true; const a = nav.nearest(p, 1); return !a || (nav.lineClear(a, all[i]!) && !barred(p, all[i]!)); };
      /* (where a stair folds back on itself the flight behind the corner lies as near as his own: a corner is passed when he was at it, or is well past it) */ if (w.at[has.was]! - s > AGAIN) has.was = Math.max(0, w.at.filter((l) => l <= s).length - 1);
      /* (beside the stair up the cliff to the Kite Roofs his way began at the foot of the flight, 3 m off, and the arrow lay on the landing over his head: four minutes in mission 16. Till he is on it, and not for ever) */ if (has.first && (gap(p, has.first) < FEET || astray(w, p) < FIRST[1] || clock - has.since > FIRST[2])) has.first = null;
      if (has.first) {
        if (hero.grounded && !treads && !all[0]?.fold && !all[1]?.fold && clock - has.since > STANDS &&
            gap(p, at) > STEP && all[0] && gap(has.first, all[0]) < 0.05)
          has.first = downSlope(p, has.first) ?? has.first;
        return has.first;
      }
      let i = real(has.was + 1); while (i < all.length && s - w.at[i]! > PAST) { has.was = i; i = real(i + 1); } 
      /* (off an edge the way goes down by a leap, and its next corner lies straight below him: that is no direction. Then to the one after it: where he comes down he is on the way again) */
      const below = (c: Vec): boolean => p.y - c.y > UNDER[1] && Math.hypot(c.x - p.x, c.z - p.z) < UNDER[0];
      /* (half a metre beside where he can stand a corner was never passed, and lay at his feet for nine minutes: whoever follows it stands still there) */ const feet = (c: Vec): boolean => (clock - has.since > STANDS && gap(p, c) < ((c as Leg).fold ? FEET / 2 : FEET)) || /* (on a stair's landing the way asked anew showed him the point under his feet for a second, every eight) */ (!!(c as Leg).fold && gap(p, c) < TREADS / 3);
      while (i + 1 < all.length && below(all[i]!)) { has.was = i; i = real(i + 1); }
      /* (only the one, and only where he can go straight on from: on a stair that folds back it leapt over two of them, and he ran at the next flight through its railing) */ if (i < all.length && feet(all[i]!) && (real(i + 1) >= all.length || clear(real(i + 1)))) { has.was = i; i = real(i + 1); has.since = clock; }
      if (i >= all.length) return at; if (has.to !== i) { has.to = i; has.near = Infinity; }
      /* (at the foot or the head of a flight he ran 0.9 m too far, or he stands at the head of the one he came up by: then the straight line runs into the railing or down the wrong flight. First back to where the next one begins, till he is on its line: on a landing in the Hanging Village he went round for 150 s, down the flight he had come up and up again, mission 15, 25 December 2026) */
      const start = i > 0 ? all[i - 1]! : null; if (start && besides(p, start, all[i]!)) return start;
      /* (A railing or an edge lies between him and the corner: he has cut the one before it, or was pushed off his way. The short way round to it. At the foot of Station Road's stair to the footbridge he ran at the landing's railing, and beside the head of the Tower Stair at that one's, by turns every 4 s; and off the edge of Dragon Gate Square he fell. Mission 2, 25 December 2026) */
      /* (once begun it holds till the floors give a free line to that corner: only while the railing was near he turned back as soon as it lay 3 m behind him, and so for ever, on the ledge under that square. And only where he goes to it on foot: before a leap down it went round between two corners, on Scrap Yard's top landing) */
      if (hero.grounded && i > 0 && !(treads && all[i]!.fold) && nav.lineClear(all[i - 1]!, all[i]!)) { const n = all[i]!, begun = !!me.turns && gap(me.turns, n) < 1 && !clear(i); if (begun || barred(p, n) || (has.foot && gapes(n))) { const c = round(n, 'round'); if (c && gap(c, n) > 0.3) { me.turns = { ...n }; return c; } } else me.turns = null; }
      /* (He stands still at something that bars the straight line, though the floors call it free: round it, or first back on to the floor. At the gate into Sparrow Town he ran at a railing for 72 s, 0.9 m beside where the way goes round it.
       *  Only when he does stand still, and then till the line is free: said to whoever is still running, "back" and "on" took turns four times a second, and a walk went to and fro on the swallow walk's truss bridge for a quarter of an hour, 25 December 2026) */
      const n = all[i]!; if (me.back && (gap(me.back.to, n) > 0.5 || clock - me.back.when > BACKS || gap(p, me.back.from) > 2 * WIDE || !hero.grounded || !barred(p, n))) me.back = null;
      if (!me.back && hero.grounded && !(treads && n.fold) && clock - has.since > STANDS && (clock - has.since - STANDS) % (2 * BACKS) < BACKS && barred(p, n)) { let corners = bypass(p, n); if (!corners?.length) { const a = onto(p); corners = a && Math.hypot(a.x - p.x, a.z - p.z) > ASIDE ? [onward(p, a, n)] : null; } if (corners) me.back = { to: { ...n }, from: { ...p }, corners, when: clock }; }
      if (me.back) { const { corners } = me.back; while (corners.length && Math.hypot(corners[0]!.x - p.x, corners[0]!.z - p.z) < 0.4) corners.shift(); if (corners.length) return corners[0]!; me.back = null; }
      /* (the one after the next only when nothing stands between and the way hardly bends: at the end of a railing he was led into it) */ const j = real(i + 1), c = me.loop?.strict ? all[i] : all[j]; if (!c || (me.loop?.strict && i + 1 >= all.length)) return s + EARLY >= w.long ? at : n;
      const bend = ((n.x - p.x) * (c.x - n.x) + (n.z - p.z) * (c.z - n.z)) / (Math.hypot(n.x - p.x, n.z - p.z) * Math.hypot(c.x - n.x, c.z - n.z) || 1); return s + EARLY >= w.at[i]! && bend > BENDS && clear(j) ? c : n;
    };
    /** He goes to and fro under the arrow: within three minutes he is back where he was, though he went where it pointed. The second time the arrow forgets all it knows of that way, asks for it anew and skips no corner; from
     *  the third on the floor before him is struck out for this goal and the next way is taken. If there is no other, it stays. (Fifteen minutes over the truss bridge of the swallow walk, 25 December 2026) */
    const loops = (goal: Vec, id: string, at: Vec): void => {
      const p = hero.pos, by = `the arrow's loop, ${id}`, gives = (): void => { if (me.loop?.struck) nav.open?.(by); };
      if (!me.loop || gap(me.loop.goal, goal) > 1) { gives(); me.loop = { goal: { ...goal }, marks: [], m: 0, led: 0, was: { ...p }, times: [], strict: 0, struck: 0 }; return; } const it = me.loop, d = gap(p, it.was);
      /* (a fight, a fall or a ride is no way he was led) */ if (fight.fighting || !hero.grounded || d > 6) { if (fight.fighting || d > 6) it.marks = []; it.was = { ...p }; return; } if (d < 0.05) return;
      const x = at.x - it.was.x, z = at.z - it.was.z; it.m += d; if (((p.x - it.was.x) * x + (p.z - it.was.z) * z) / (d * (Math.hypot(x, z) || 1)) > 0.5) it.led += d; it.strict = Math.max(0, it.strict - d); it.was = { ...p };
      const last = it.marks.at(-1); if (last && it.m - last.m < RETURNS.step) return; it.marks = it.marks.filter((q) => clock - q.when < RETURNS.s); it.times = it.times.filter((q) => clock - q < RETURNS.s);
      const back = it.marks.some((q) => it.m - q.m > RETURNS.m && gap(q.at, p) < RETURNS.near && it.led - q.led > RETURNS.led * (it.m - q.m)); it.marks.push({ at: { ...p }, when: clock, m: it.m, led: it.led }); if (!back) return;
      it.marks = []; it.times.push(clock); if (it.times.length < 2) return; ways.clear(); me.turns = me.back = null; me.good = me.found = null; me.round = me.near = undefined; it.strict = STRICT; if (it.times.length < 3 || it.struck >= STRUCK.most) return;
      const l = Math.hypot(at.x - p.x, at.z - p.z) || 1, q = { x: p.x + (at.x - p.x) / l * STRUCK.on, z: p.z + (at.z - p.z) / l * STRUCK.on }; it.struck++; nav.close?.({ x: q.x - STRUCK.half, y: p.y - 1, z: q.z - STRUCK.half }, { x: q.x + STRUCK.half, y: p.y + 1, z: q.z + STRUCK.half }, by);
    };
    /** his way there goes on over a folded stair: some of its own points still lie before him */
    const rises = (aim: Vec): boolean => { const w = ways.get(keyed(aim))?.way; if (!w) return false; const s = w.along(hero.pos); return w.corners.some((c, i) => (c as Leg).fold && w.at[i]! > s + 0.3); };
    /** once a frame: is he at the corner he is led to? (At a run he is past it between two looks. On the inside of the bend he is near it before he is round it, and was led into the railing's end: so it is where he comes nearest) */
    const reached = (): void => { for (const o of ways.values()) { if (!o.way || o.to <= o.was) continue; const d = gap(hero.pos, o.way.corners[o.to]!); if (d < ON || (d < AT && d > o.near + 0.03)) o.was = o.to; else o.near = Math.min(o.near, d); } };
    /** m: how far off the way he is; a flight over his head is far, however near it hangs. (Whoever was driven under the stair to the wind engine's footbridge was shown its upper landing, and ran against the stair from behind) */ const astray = (w: Way, p: Vec): number => { const q = on(w, p); return Math.hypot(p.x - q.x, 3 * (p.y - q.y), p.z - q.z); };
    /** where on its corners he is */ const on = (w: Way, p: Vec): Vec => { const s = w.along(p), i = Math.max(1, w.at.findIndex((l) => l >= s)), a = w.corners[i - 1]!, b = w.corners[i] ?? a, k = (s - w.at[i - 1]!) / (gap(a, b) || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; };
    /** The gate he has just come to: from there on he is on the way behind it, though the ground is still the district's before it (`past`). (Without this the arrow turned back to the gate as soon as he was a step past it) */ /** (between two boxes he is nowhere for some steps: then he is where he was last) */ let last: string | undefined; /** (and along a crooked border he is back in the one before only when he is some metres into it: or the arrow turned at every tooth of it) */ let before: string | undefined, stood: Vec | null = null;
    /** A district longer than the floors that are in: to the gate at its other end nobody finds corners, and the arrow pointed through the houses (the river's bank, 180 m). Then first to that one of its own
     *  places that lies least out of the way, till he is there or near enough to the gate */
    const over = (at: Vec, of: string | undefined): Vec => {
      const p = hero.pos, d = gap(p, at), via = me.between;
      // Hold the same intermediate stop through small turns. A failed search can put it
      // behind a counter (Drowned Market). Once the gate is in range, ask for it directly.
      if (via && gap(via.to, at) < 1 && gap(p, via.at) > 6 && d > gap(via.at, at) &&
          !(d < LONG && ways.get(keyed(via.at))?.barren)) return via.at;
      if (d < LONG) { me.between = null; return at; }
      const low = Math.min(p.y, at.y) - LEVEL, high = Math.max(p.y, at.y) + LEVEL, [best] = Object.values(CARDS.find((c) => c.id === of)?.spots ?? {}).map((s) => s.at).filter((s) => { const a = gap(p, s); return a > HOP[0]! && a < FAR - 10 && s.y > low && s.y < high && gap(s, at) < d - BRINGS; }).sort((a, b) => Number(gap(p, a) > HOP[1]!) - Number(gap(p, b) > HOP[1]!) || gap(p, a) + gap(a, at) - gap(p, b) - gap(b, at));
      me.between = best ? { to: { ...at }, at: { ...best } } : null; return best ?? at;
    };
    /** What lies at the other end of a lift: first to the end on his side. (On the washers' terrace the arrow pointed over the gorge at the landing 145 m below, and the cage hung 8 m beside him) */
    const cage = (at: Vec, of: string | undefined, p: Vec = hero.pos): Vec => { const card = CARDS.find(c => c.id === of);
      if (card?.board) return card.board(p, at);
      for (const ends of card?.rides ?? []) { const side = (y: number): Vec => (Math.abs(ends[0].y - y) < Math.abs(ends[1].y - y) ? ends[0] : ends[1]), his = side(p.y); if (his !== side(at.y)) return his; } return at; };
    /** and what lies on a roof with a stair inside the house: first to its door. (Under the homes beside the theatre he ran to and fro with the arrow 31 m over his head) */
    const climb = (at: Vec, of: string | undefined, p: Vec = hero.pos): Vec => {
      for (const [id, door, out, back] of HOUSE_STAIRS) { const s = id === of ? CARDS.find((c) => c.id === id)?.spots : null, up = s?.[out]?.at, down = s?.[door]?.at, there = (q: Vec): boolean => !!up && onRoof(q, up); if (down && there(at) && !there(p) && p.y < at.y) return down; if (id === of && !o.played && there(p) && !there(at)) return back; } return at;
    };
    /** The way behind the next gate is asked for while he is still coming to it. (Asked only at the gate itself the answer came one to six seconds later, and till then the arrow followed the pieces of ground, which know no wall that a district
     *  puts up: at Drowned Market's on the low road it pointed into the yard south-west of the hall, whoever ran there was in Riverside again and was led back to the gate, five times over, 1,219 m instead of 427, 26 December 2026) */
    const ahead = (gate: Door, next: Vec, his: Vec): void => {
      const from = gate.at, at = climb(cage(next, gate.to, from), gate.to, from), key = keyed(at), has = ways.get(key), own = ways.get(keyed(his)); if (!nav.ask || !hero.grounded || key === keyed(his) || gap(hero.pos, from) > SOONER || gap(from, at) >= LONG || gap(hero.pos, at) >= FAR) return;
      /* (his own way first; none that somebody is led by; and one that goes by the gate is as good) */ if (!own || own.waits || (has && (has.waits || clock - (has.used ?? -Infinity) < 1 || (has.way && astray(has.way, from) <= OFF))) || (me.asked?.key === key && clock - me.asked.when < KEEPS)) return;
      const a = nav.nearest(from, 2), b = nav.nearest(at, 4); if (!a || !b) return; me.asked = { key, when: clock }; asks(key, at, { ...from }, a, b, undefined, true);
    };
    /** Every travel stop, and the one he should go to for a goal nobody can walk to: from any stop he comes to all others. Asked anew every few seconds: he walks on */
    const stops = CARDS.filter((c) => c.open).flatMap((c) => Object.keys(c.stops ?? {}).flatMap((n) => c.spots[n]?.at ?? []));
    const byStop = (goal: Vec, from: string | undefined): Vec | null => {
      if (me.rides && gap(me.rides.goal, goal) < 0.5 && clock - me.rides.asked < 3) return me.rides.at; let at: Vec | null = null, least = Infinity;
      if (stops.some((s) => road(s, goal, CARDS, gates))) for (const s of stops) { const way = road(hero.pos, s, CARDS, gates, from), l = way ? long(hero.pos, way, s) : Infinity; if (l < least) { least = l; at = s; } }
      me.rides = { goal: { ...goal }, at, asked: clock }; return at;
    };
    /** Between two districts he is in none: whoever begins there is in the one of the nearest place that has a name. (Between the square and West Market he had no arrow at all) */
    const nearby = (p: Vec): string | undefined => { let id: string | undefined, least = Infinity; for (const c of CARDS) if (c.open) for (const s of Object.values(c.spots)) { const d = gap(p, s.at); if (d < least) { least = d; id = c.id; } } return id; };
    /** In nobody's box, he is still taken for being in the last one only while no other lies clearly nearer, or while he goes on from its gate. (Put on the main tower's stair from the square 116 m over it he was "590 m on foot" from
     *  mission 1's car, as if the square went on down there, and after loading anew 720 m, by way of The Well) */
    const strays = (): boolean => { const p = hero.pos, card = CARDS.find((c) => c.id === last), next = nearest(p); return !card || (!!next && next !== card && ![...mine.values()].some((m) => m.past?.from === last) && away(p, card.box) > away(p, next.box) + STRAY); };
    /** The goal lies close by on his own floor: nothing between at his knee and his chest, and ground all the way. (Behind the Foundry's gate leaf the way over the floors went round by Riverside, 83 m, and the dark he was sent into lay 3 m before him) */
    const plain = (goal: Vec): boolean => {
      const p = hero.pos, d = Math.hypot(goal.x - p.x, goal.z - p.z), { phys } = fight as Partial<typeof fight>; if (!phys || d < 0.5 || d > PLAIN || Math.abs(goal.y - p.y) > 1) return false; const x = (goal.x - p.x) / d, z = (goal.z - p.z) / d;
      for (const y of [0.6, 1.3]) if (phys.cast(p.x, p.y + y, p.z, x, 0, z, d)) return false; /* (in a beat the goal is the beat's own next step, level with him: a corner of the way may be open. On the hanging boards of mission 15 the arrow pointed at the street 5.6 m under them) */ let open = o.played ? OPEN : 0; for (let s = 0.5; s < d; s += 0.5) if (!phys.cast(p.x + x * s, p.y + 0.6, p.z + z * s, 0, -1, 0, 1.6) && (open -= 0.5) < 0) return false; return true;
    };
    /** He hangs between the two ends of a lift or a cable car, and no floor of the city is under him: whose it is, and the end from where it is shorter to the goal. (In the Kite Lift the arrow pointed down at the streets he rose past, and the tracker sent him round by the Four Towers) */
    const aboard = (goal: Vec): { of: string; end: Vec; long: number } | null => {
      const p = hero.pos, card = CARDS.find((c) => c.open && c.rides?.some(([a, b]) => { const l = gap(a, b), k = ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y) + (p.z - a.z) * (b.z - a.z)) / (l * l); return k * l > ABOARD[0] && (1 - k) * l > ABOARD[0] && gap(p, { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }) < ABOARD[1]; })); if (!card || nav.nearest(p, 1)) return null;
      const ends = card.rides!.flatMap(([a, b]) => [a, b]).map((end) => { const way = road(end, goal, CARDS, gates, card.id); return { of: card.id, end, long: gap(p, end) + (way ? long(end, way, goal) : Infinity) }; }).sort((a, b) => a.long - b.long); return Number.isFinite(ends[0]!.long) ? ends[0]! : null;
    };
    /** where he was led up out of that ditch, and when he last stood in it */ let ditch: { at: Vec; when: number } | null = null;
    const to = (goal: Vec, id: string): Road | null => {
      me = mine.get(id) ?? none(); mine.set(id, me);
      // A lost road, a ride or a different kind of marker ends this approach.
      const lead = me.lead;
      me.lead = undefined;
      /* (out of a room first: in Tailor Siu's the arrow pointed through the wall at a corner of the street) */ const { within } = mmo; if (within) return within.holds(goal) ? null : { goal, at: within.door, long: gap(hero.pos, within.door) + gap(within.door, goal), says: 'Go out first' };
      /* (in the ditch round Dragon Gate Square's opening: up over the railing, and not down through the opening) */ const up = o.played ? null : hero.grounded || hero.st === 'hang' ? outOfDitch(hero.pos) : /* (and on the leap itself: there it turned round, and he with it, over the edge) */ ditch && clock - ditch.when < 3 && hero.pos.y > ditch.at.y - 2 ? ditch.at : null; ditch = up && { at: up, when: hero.grounded ? clock : ditch?.when ?? clock }; if (up) return { goal, at: up, long: gap(hero.pos, up) + gap(up, goal), says: OVER };
      /* (from one thing that hangs over the city to another, and no floor under either: straight there. In mission 1 the arrow led the new player off the car's roof to the Night Market, 370 m, while the brake he was sent to lay 2 m from him) */ if (gap(hero.pos, goal) < BYE && !nav.nearest(goal, HANGING) && !nav.nearest(hero.pos, HANGING)) return { goal, at: goal, long: gap(hero.pos, goal) };
      /* (the story says that he has it before his eyes) */ if ((goal as { sees?: true }).sees || (o.played && meant(o.asks, hero, goal)) || plain(goal)) return { goal, at: goal, long: gap(hero.pos, goal) };
      /* (he stands in a lift's shaft and the cage is away: out by its gate first, or he waits there under a cage that can't come down on him) */ const cell = (o.game.rides as typeof o.game.rides | undefined)?.rides.find((r) => r.wayOut)?.wayOut; if (cell) return { goal, at: cell, long: gap(hero.pos, cell) + gap(cell, goal) };
      const lift = aboard(goal); if (lift) { if (last !== lift.of) { before = last; last = lift.of; } return { goal, at: lift.end, long: lift.long }; }
      const on = whose(hero.pos, null)?.id; if (on && on !== last && !(on === before && stood && gap(hero.pos, stood) < BACK)) { before = last; last = on; } if (on === last) stood = { ...hero.pos }; if (!on && strays()) last = nearest(hero.pos)?.id ?? nearby(hero.pos); const is = last; /* (on a long stair between two he is in neither, however far down, and a terrace may go on beside the next one's road: he has turned round only if he is further from where the way goes than the gate) */ if (me.past && (is !== me.past.from || (on && gap(hero.pos, me.past.at) > BEHIND && gap(hero.pos, me.past.next) > gap(me.past.at, me.past.next)))) me.past = null;
      /* (a goal between two districts is in none: then the way to the named place next to it, and on to the goal itself) */ const own = whose(goal, null)?.id, theirs = own ?? nearby(goal), inn = own || !theirs ? goal : Object.values(CARDS.find((c) => c.id === theirs)!.spots).map((s) => s.at).reduce((a, b) => (gap(a, goal) <= gap(b, goal) ? a : b));
      const from = me.past?.to ?? is;
      // At the foot of the market stair a tenth of a metre could turn the arrow round.
      // Forget the previous gate across a floor change, warp, load or new destination.
      const via = lead && from === lead.from && clock - lead.when < .6 &&
        Math.abs(hero.pos.y - lead.feet.y) < .5 && gap(lead.feet, hero.pos) < 3 &&
        gap(lead.goal, goal) < .05 && !ways.get(lead.path)?.barren ? lead.gate : undefined;
      const direct = road(hero.pos, inn, CARDS, gates, from, via);
      const stop = direct ? null : byStop(inn, from), aim = stop ?? goal;
      let all = stop ? road(hero.pos, stop, CARDS, gates, from) : direct;
      /* (in a street that is no open district, a mission's own, the floors are asked all the same) */ if (!all && gap(hero.pos, goal) < BYE) all = []; if (!all) return null; if (all.length && gap(hero.pos, all[0]!.at) < PASSED * 2) me.came = { ...all[0]!.at }; if (all.length && gap(hero.pos, all[0]!.at) < PASSED) { me.past = { ...all[0]!, from: is, next: all[1]?.at ?? aim }; all = all.slice(1); }
      const [first] = all, aims = onFold(hero.pos) ? me.held && gap(me.held.goal, goal) < 0.5 && rises(me.held.aim) ? me.held.aim : null : (me.held = null), going = aims ?? over(climb(cage(first?.at ?? aim, me.past?.to ?? is), me.past?.to ?? is), me.past?.to ?? is), at = corner(going), name = first && CARDS.find((c) => c.id === first.to)?.name, here = CARDS.find((c) => c.id === is)?.name;
      if (!stop && first && !aims && from && !me.past && !me.loop?.struck)
        // Anchor the small turning circle where it began. Many short steps can still walk out of it.
        me.lead = { from, gate: first, feet: lead && via === first ? lead.feet : { ...hero.pos },
          goal: { ...goal }, when: clock, path: keyed(going) };
      if (first && !aims) ahead(first, all[1]?.at ?? aim, going); if (!aims) me.held = rises(going) ? { goal: { ...goal }, aim: { ...going } } : null;
      /* (a long way on foot: the tracker says how near the next travel stop is) */ const l = long(hero.pos, all, aim), says = leaps(at, goal) ? LEAP : stop ? undefined : (me.quicker ??= keeps(stops, foot))(hero.pos, goal, l, clock, !!o.played);
      /* (he stands in a lift that has brought him: out by its door first, wherever his way goes from there. It goes again when he steps in anew) */ const off = (o.game.rides as typeof o.game.rides | undefined)?.rides.map((r) => r.stepOut).find((q) => q); return { goal, at: off ?? at, long: l, ...(says ? { says } : {}), ...(says && says !== LEAP && me.quicker?.at ? { quick: me.quicker.at } : {}), ...(stop ? { name: 'a travel stop' } : name && name !== here ? { name } : {}) };
    };
    /** the floor he stood on last */ let floor: number | null = null; const falls = (): void => { if (!hero.grounded) return; const { y } = hero.pos; if (floor !== null && floor - y > FELL) { ways.clear(); for (const m of mine.values()) m.good = null; } floor = y; };
    return { tick(dt) { clock += dt; falls(); reached(); if ((t += dt) < EVERY) return; t = 0; const on = tracked(mmo); for (const [id, m] of mine) if (!on.some((q) => q.id === id)) { if (m.loop?.struck) nav.open?.(`the arrow's loop, ${id}`); mine.delete(id); } mmo.roads = on.flatMap((q) => { const r = q.at && to(q.at, q.id); if (r) loops(r.goal, q.id, r.at); return r ? [r] : []; }); arrow.at = mmo.roads[0]?.at ?? null; }, end() { mmo.roads = []; arrow.at = null; for (const [id, m] of mine) if (m.loop?.struck) nav.open?.(`the arrow's loop, ${id}`); } };
  },
} satisfies Part;
