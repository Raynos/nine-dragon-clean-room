// The way on foot to what his quests ask of him: gate by gate (../city/road.ts), and between two gates corner by corner over the enemies' floors. The arrow, the rim of the map and the metres in the
// tracker follow it (Mmo.roads), so that nothing points through the rock. Where no way on foot leads there but a travel stop does, they lead to the nearest stop he can walk to; and where that
// doesn't help either, they point straight at it.
import type { Vec } from '../../core/hook';
import { tracked } from '../../mmo/hud/quests';
import type { Road } from '../../mmo/state';
import type { Part } from '../open';
import type { Trips } from '../../ways/gates';
import type { TileNav } from '../../ways/nav';
import { Way } from '../stories/way';

/** s between two looks; m: a gate so near is passed; m: he has turned round at a gate and gone back so far; m: he has left the corners he was given; m: over floors further away than this nobody asks */
const /** m: so near he sees whether the way is free */ PLAIN = 12, EVERY = 0.25, PASSED = 2.5, BEHIND = 25, OFF = 7, FAR = 170, /** s without a metre's headway */ HANGS = 2, /** the cosine of the bend up to which a corner is passed early: round a sharper one he goes to the corner itself. A thin railing between two floors is not to be seen in them */ BENDS = 0.7, /** m before it */ EARLY = 1.6, /** m: a leg that leaves the straight line between its ends by more, up or down, gets a place between, looked for every so many m */ SAGS = 0.3, EACH = 1, /** m: so near a corner he has been at it, and so far on the leg behind it he is past it without that; m: gone back so far, he has it before him again */ AT = 0.7, /** m: so near he is on it */ ON = 0.2, PAST = 1.2, AGAIN = 3, /** m, s: a corner so near him, with him standing there so long, is behind him */ FEET = 1, STANDS = 1, /** floors a search looks at before it gives up (4 s of them); s: so long an answer is waited for */ MOST = 200_000, WAITS = 40, /** till it is there: s that the last corner still holds, and m it may be off; m: a nearer first step of the rough way is none */ KEEPS = 6, NEAR = 40, STEP = 4, /** m: with no floor so near, a place hangs in the air */ HANGING = 3, /** m: rings round him on which a way out is looked for, and how far down; pieces of ground asked for at most; m and s that the answer holds */ RINGS = [2, 4, 7, 11, 16, 22, 30], DOWN = 90, PIECES = 14, MOVED = 5, HOLDS = 6, /** m: a nearer point the picture doesn't show (src/mmo/hud/over.ts): one further off, if there is any; and s before it is asked anew for that */ SHOWN = 3, SOON = 1, /** m: so high he leaps */ LEAPS = 2, /** s: whoever hangs in one place for so long is asked for anew though it is the same place; m: he has fallen, and what he was given lies over him */ STUCK = 8, /** m along and m up or down: a goal so near he sees, and is led straight to it if the floors know no way there, or only one so many times as long (a gap in a board wall that they have whole) */ SEES = [4.5, 1] as const, ROUND = 8, /** m */ BYE = 60, FELL = 6, /** m: a corner so near on the plan and so far down is straight below him */ UNDER = [1.3, 1.5] as const, /** m: to a gate further off he is led by a place between, no nearer to him than that, and rather not further than that; and m of height the two may lie apart */ LONG = 150, /** m into the district he has come from: then he is in it again */ BACK = 8, HOP = [25, 110], /** m that it must bring him nearer to the gate: more than the 6 at which he is there, so that he is never sent to and fro */ BRINGS = 12, LEVEL = 6;
/** The doors to a stair up inside a district, which nobody walks: he is set down at its other end (`within` of ./ways.ts). Whose, its door and where one comes out, by the names of the card's spots, and the
 *  door up there that leads down again. (From the roof the arrow lay on the street 31 m under him, and in mission 5 he stood there until he fell.
 *  Not in the middle of a beat: in mission 4 he flies from that very roof) */
export const CLIMBS: readonly (readonly [of: string, door: string, out: string, down: Vec])[] = [['red-door', 'roof-door', 'roof', { x: 152.3410334094153, y: 223.05, z: -0.008555012324561684 }]];
/** m: so far from where a stair comes out, wide and high, a place still lies on the same roof */ const ROOF = [45, 5] as const;
/** a corner, or only a place on the floor between two */ type Leg = Vec & { readonly mid?: true };
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/** What is remembered of the way to one goal. (It was one for all of them: at a gate the side job behind him said that he was going back through it, and the main quest sent him to and fro there, for ever) */
interface Mine { /** the last good corner */ good: { at: Vec; when: number } | null; /** the way out from where nothing leads on */ found: { at: Vec; to: Vec; from: Vec; when: number } | null; /** the gate he has just come to, and where the way goes from it */ past: { at: Vec; to: string; from: string | undefined; next: Vec } | null; /** a place of the same district on the way to a far gate */ between: { to: Vec; at: Vec } | null; /** the travel stop for it */ rides: { goal: Vec; at: Vec | null; asked: number } | null; /** what the tracker says of a quicker way */ quicker?: ReturnType<typeof import('../city/quicker').keeps> }
const none = (): Mine => ({ good: null, found: null, past: null, between: null, rides: null });
export default {
  id: 'road', places: ['city'],
  async begin(o) {
    if (o.inside) return; const { CARDS, whose } = await import('../city/district'), { doors, long, road } = await import('../city/road'), { keeps } = await import('../city/quicker'), { game: { hero }, mmo, fight, visit: { quests } } = o, gates = doors(CARDS, (id) => quests.done(id));
    /** m on foot from one place to another */ const foot = (a: Vec, b: Vec): number | null => { const way = road(a, b, CARDS, gates); return way && long(a, way, b); };
    /** the corners to a gate or a goal, by where that is */ const ways = new Map<string, { way: Way | null; from: Vec; asked: number; /** where he last got on, and when */ at: Vec; since: number; /** the last of its corners he was at, and the one he is led to; and how near he has come to that */ was: number; to: number; near: number; /** it is asked, and not answered yet */ waits: boolean }>(); let t = EVERY, clock = 0;
    /* (the floors further round him: those of the enemies end 64 m off) */ const floors = fight.nav as unknown as { far?: object | null }, nav = (floors.far ?? floors) as { ask?(a: Vec, b: Vec, done: (way: Vec[] | null) => void, walks?: boolean, most?: number): void; nearest(p: Vec, r?: number): Vec | null; lineClear(a: Vec, b: Vec): boolean };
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
    const meanwhile = (at: Vec): Vec => {
      const p = hero.pos; if (sees(at)) return at; if (me.good && clock - me.good.when < KEEPS && gap(p, me.good.at) > FEET && gap(p, me.good.at) < NEAR) return me.good.at;
      const from = trips?.size ? pieces.pieceAt?.(p) : null, to = from ? pieces.pieceAt?.(at, 4) : null; return (from && to && trips!.plan(p, from, at, to)?.find((l) => gap(p, l.at) > STEP)?.at) || (me.found && gap(me.found.to, at) < 1 && gap(me.found.from, p) < MOVED ? me.found.at : at);
    };
    /** Nothing leads on from where he stands: a ledge, a roof, the bare rock he fell on. Then to the nearest floor beside or under him from where there is a way; if there is none, `at` itself */
    const out = (at: Vec): Vec => {
      const p = hero.pos; if (me.found && gap(me.found.to, at) < 1 && gap(me.found.from, p) < MOVED && clock - me.found.when < (gap(me.found.at, p) < SHOWN ? SOON : HOLDS)) return me.found.at; const it = trips?.size && pieces.pieceAt ? search(at) : null; me.found = { at: it ?? at, to: { ...at }, from: { ...p }, when: clock }; return me.found.at;
    };
    const search = (at: Vec): Vec | null => {
      const p = hero.pos, piece = (q: Vec, r: number): string | null => pieces.pieceAt!(q, r), to = piece(at, 4); if (!to) return null; const known = new Map<string, boolean>();
      const leads = (q: Vec): boolean => { const k = piece(q, 0.6); if (!k) return false; let can = known.get(k); if (can === undefined) { if (known.size >= PIECES) return false; known.set(k, can = !!trips!.plan(q, k, at, to)); } return can; };
      const here = piece(p, 2), first = here ? trips!.plan(p, here, at, to)?.find((l) => gap(p, l.at) > STEP)?.at : null; if (first) return first; /* (in the ditch round the opening of Dragon Gate Square it lay 2 m from him, on the edge over it, and no arrow was to be seen) */ let near: Vec | null = null;
      for (const r of RINGS) { let best: Vec | null = null; for (let i = 0; i < 16; i++) { const a = i / 8 * Math.PI, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r; /* (the uppermost floor there: what lies under it is under a roof) */ for (let y = p.y + 1; y > 0 && y > p.y - DOWN; y--) { const q = nav.nearest({ x, y, z }, 0.7); if (!q) continue; if (leads(q)) { /* (of those equally far the one most nearly as high as he: up a kerb rather than down a cliff) */ if (gap(p, q) < SHOWN) near ??= q; else if (!best || Math.abs(q.y - p.y) < Math.abs(best.y - p.y) - 0.1) best = q; } break; } } /* (with the deck right beside him nothing deep in the opening) */ if (best && !(near && Math.abs(best.y - p.y) > LEAPS)) return best; } return near;
    };
    const corner = (at: Vec): Vec => { const to = led(at); if (to) { if (to !== at) me.good = { at: to, when: clock }; return to; } return meanwhile(at); };
    /** the next corner on the way to `at`; that itself where there is no way; null while nobody knows yet */
    const led = (at: Vec): Vec | null => {
      const p = hero.pos, key = `${at.x.toFixed(1)} ${at.y.toFixed(1)} ${at.z.toFixed(1)}`, has = ways.get(key), w = has?.way; if (has && gap(p, has.at) > 1) { has.at = { ...p }; has.since = clock; }
      /* (whoever hangs at a corner gets his way anew from there, once for each spot; and again if he still hangs much later) */ const hangs = !!has && clock - has.since > HANGS && (gap(p, has.from) > 1 || clock - has.asked > STUCK), off = hangs || (w ? gap(p, on(w, p)) > OFF : !has || (clock - has.asked > 3 && gap(p, has.from) > 4));
      if (off && nav.ask && hero.grounded && gap(p, at) < FAR && (!has || clock - has.asked > 1) && /* (the answer takes seconds, and whoever ran about threw it away with a new question every three) */ !(has?.waits && clock - has.asked < WAITS)) {
        const a = nav.nearest(p, 2), b = nav.nearest(at, 4), one = { way: w ?? null, from: { ...p }, asked: clock, at: { ...p }, since: clock, was: 0, to: 0, near: Infinity, waits: !!a && !!b }; ways.set(key, one); if (ways.size > 12) ways.delete(ways.keys().next().value!);
        const comes = (path: Vec[] | null): void => { one.way = path?.length ? new Way(floored([a!, ...path])) : null; one.was = one.to = 0; one.waits = false; };
        /* (from a roof he may have got up on there is often no way on foot: then one with a leap down) */ if (a && b) nav.ask(a, b, (path) => { if (path?.length) comes(path); else nav.ask!(a, b, comes, false, MOST); }, true, MOST);
      }
      const now = ways.get(key); if (!w || !has) return now && !now.waits ? (sees(at) ? at : out(at)) : null; /* (he is far from the old way, and the new one isn't there yet) */ if (now?.waits && gap(p, on(w, p)) > OFF) return null; const all = w.corners as readonly Leg[], s = w.along(p); if (sees(at) && w.long - s > gap(p, at) * ROUND + SEES[0]) return at; const real = (i: number): number => { while (all[i]?.mid) i++; return i; }, clear = (i: number): boolean => { const a = nav.nearest(p, 1); return !a || nav.lineClear(a, all[i]!); };
      /* (where a stair folds back on itself the flight behind the corner lies as near as his own: a corner is passed when he was at it, or is well past it) */ if (w.at[has.was]! - s > AGAIN) has.was = Math.max(0, w.at.filter((l) => l <= s).length - 1);
      let i = real(has.was + 1); while (i < all.length && s - w.at[i]! > PAST) { has.was = i; i = real(i + 1); } 
      /* (off an edge the way goes down by a leap, and its next corner lies straight below him: that is no direction. Then to the one after it: where he comes down he is on the way again) */
      const below = (c: Vec): boolean => p.y - c.y > UNDER[1] && Math.hypot(c.x - p.x, c.z - p.z) < UNDER[0];
      /* (half a metre beside where he can stand a corner was never passed, and lay at his feet for nine minutes: whoever follows it stands still there) */ const feet = (c: Vec): boolean => clock - has.since > STANDS && gap(p, c) < FEET;
      while (i + 1 < all.length && below(all[i]!)) { has.was = i; i = real(i + 1); }
      /* (only the one, and only where he can go straight on from: on a stair that folds back it leapt over two of them, and he ran at the next flight through its railing) */ if (i < all.length && feet(all[i]!) && (real(i + 1) >= all.length || clear(real(i + 1)))) { has.was = i; i = real(i + 1); has.since = clock; }
      if (i >= all.length) return at; if (has.to !== i) { has.to = i; has.near = Infinity; }
      /* (the one after the next only when nothing stands between and the way hardly bends: at the end of a railing he was led into it) */ const n = all[i]!, j = real(i + 1), c = all[j]; if (!c) return s + EARLY >= w.long ? at : n;
      const bend = ((n.x - p.x) * (c.x - n.x) + (n.z - p.z) * (c.z - n.z)) / (Math.hypot(n.x - p.x, n.z - p.z) * Math.hypot(c.x - n.x, c.z - n.z) || 1); return s + EARLY >= w.at[i]! && bend > BENDS && clear(j) ? c : n;
    };
    /** once a frame: is he at the corner he is led to? (At a run he is past it between two looks. On the inside of the bend he is near it before he is round it, and was led into the railing's end: so it is where he comes nearest) */
    const reached = (): void => { for (const o of ways.values()) { if (!o.way || o.to <= o.was) continue; const d = gap(hero.pos, o.way.corners[o.to]!); if (d < ON || (d < AT && d > o.near + 0.03)) o.was = o.to; else o.near = Math.min(o.near, d); } };
    /** where on its corners he is */ const on = (w: Way, p: Vec): Vec => { const s = w.along(p), i = Math.max(1, w.at.findIndex((l) => l >= s)), a = w.corners[i - 1]!, b = w.corners[i] ?? a, k = (s - w.at[i - 1]!) / (gap(a, b) || 1); return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k }; };
    /** The gate he has just come to: from there on he is on the way behind it, though the ground is still the district's before it (`past`). (Without this the arrow turned back to the gate as soon as he was a step past it) */ /** (between two boxes he is nowhere for some steps: then he is where he was last) */ let last: string | undefined; /** (and along a crooked border he is back in the one before only when he is some metres into it: or the arrow turned at every tooth of it) */ let before: string | undefined, stood: Vec | null = null;
    /** A district longer than the floors that are in: to the gate at its other end nobody finds corners, and the arrow pointed through the houses (the river's bank, 180 m). Then first to that one of its own
     *  places that lies least out of the way, till he is there or near enough to the gate */
    const over = (at: Vec, of: string | undefined): Vec => {
      const p = hero.pos, d = gap(p, at); /* (till he is there, or nearer to the gate than it is: on the line itself the arrow turned with every half step) */ if (me.between && gap(me.between.to, at) < 1 && gap(p, me.between.at) > 6 && d > gap(me.between.at, at)) return me.between.at; if (d < LONG) { me.between = null; return at; }
      const low = Math.min(p.y, at.y) - LEVEL, high = Math.max(p.y, at.y) + LEVEL, [best] = Object.values(CARDS.find((c) => c.id === of)?.spots ?? {}).map((s) => s.at).filter((s) => { const a = gap(p, s); return a > HOP[0]! && a < FAR - 10 && s.y > low && s.y < high && gap(s, at) < d - BRINGS; }).sort((a, b) => Number(gap(p, a) > HOP[1]!) - Number(gap(p, b) > HOP[1]!) || gap(p, a) + gap(a, at) - gap(p, b) - gap(b, at));
      me.between = best ? { to: { ...at }, at: { ...best } } : null; return best ?? at;
    };
    /** What lies at the other end of a lift: first to the end on his side. (On the washers' terrace the arrow pointed over the gorge at the landing 145 m below, and the cage hung 8 m beside him) */
    const cage = (at: Vec, of: string | undefined): Vec => { for (const ends of CARDS.find((c) => c.id === of)?.rides ?? []) { const side = (y: number): Vec => (Math.abs(ends[0].y - y) < Math.abs(ends[1].y - y) ? ends[0] : ends[1]), his = side(hero.pos.y); if (his !== side(at.y)) return his; } return at; };
    /** and what lies on a roof with a stair inside the house: first to its door. (Under the homes beside the theatre he ran to and fro with the arrow 31 m over his head) */
    const climb = (at: Vec, of: string | undefined): Vec => {
      for (const [id, door, out, back] of CLIMBS) { const s = id === of ? CARDS.find((c) => c.id === id)?.spots : null, up = s?.[out]?.at, down = s?.[door]?.at, there = (q: Vec): boolean => !!up && Math.hypot(q.x - up.x, q.z - up.z) < ROOF[0] && Math.abs(q.y - up.y) < ROOF[1]; if (down && there(at) && !there(hero.pos) && hero.pos.y < at.y) return down; if (id === of && !o.played && there(hero.pos) && !there(at)) return back; } return at;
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
    /** The goal lies close by on his own floor: nothing between at his knee and his chest, and ground all the way. (Behind the Foundry's gate leaf the way over the floors went round by Riverside, 83 m, and the dark he was sent into lay 3 m before him) */
    const plain = (goal: Vec): boolean => {
      const p = hero.pos, d = Math.hypot(goal.x - p.x, goal.z - p.z), { phys } = fight as Partial<typeof fight>; if (!phys || d < 0.5 || d > PLAIN || Math.abs(goal.y - p.y) > 1) return false; const x = (goal.x - p.x) / d, z = (goal.z - p.z) / d;
      for (const y of [0.6, 1.3]) if (phys.cast(p.x, p.y + y, p.z, x, 0, z, d)) return false; for (let s = 0.5; s < d; s += 0.5) if (!phys.cast(p.x + x * s, p.y + 0.6, p.z + z * s, 0, -1, 0, 1.6)) return false; return true;
    };
    const to = (goal: Vec, id: string): Road | null => {
      me = mine.get(id) ?? none(); mine.set(id, me);
      /* (out of a room first: in Tailor Siu's the arrow pointed through the wall at a corner of the street) */ const { within } = mmo; if (within) return within.holds(goal) ? null : { goal, at: within.door, long: gap(hero.pos, within.door) + gap(within.door, goal), says: 'Go out first' };
      /* (from one thing that hangs over the city to another, and no floor under either: straight there. In mission 1 the arrow led the new player off the car's roof to the Night Market, 370 m, while the brake he was sent to lay 2 m from him) */ if (gap(hero.pos, goal) < BYE && !nav.nearest(goal, HANGING) && !nav.nearest(hero.pos, HANGING)) return { goal, at: goal, long: gap(hero.pos, goal) };
      if (plain(goal)) return { goal, at: goal, long: gap(hero.pos, goal) };
      const on = whose(hero.pos, null)?.id; if (on && on !== last && !(on === before && stood && gap(hero.pos, stood) < BACK)) { before = last; last = on; } if (on === last) stood = { ...hero.pos }; if (last === undefined) last = nearby(hero.pos); const is = last; /* (on a long stair between two he is in neither, however far down, and a terrace may go on beside the next one's road: he has turned round only if he is further from where the way goes than the gate) */ if (me.past && (is !== me.past.from || (on && gap(hero.pos, me.past.at) > BEHIND && gap(hero.pos, me.past.next) > gap(me.past.at, me.past.next)))) me.past = null;
      /* (a goal between two districts is in none: then the way to the named place next to it, and on to the goal itself) */ const own = whose(goal, null)?.id, theirs = own ?? nearby(goal), inn = own || !theirs ? goal : Object.values(CARDS.find((c) => c.id === theirs)!.spots).map((s) => s.at).reduce((a, b) => (gap(a, goal) <= gap(b, goal) ? a : b));
      const stop = road(hero.pos, inn, CARDS, gates, me.past?.to ?? is) ? null : byStop(inn, me.past?.to ?? is), aim = stop ?? goal; let all = road(hero.pos, stop ?? inn, CARDS, gates, me.past?.to ?? is); /* (in a street that is no open district, a mission's own, the floors are asked all the same) */ if (!all && gap(hero.pos, goal) < BYE) all = []; if (!all) return null; if (all.length && gap(hero.pos, all[0]!.at) < PASSED) { me.past = { ...all[0]!, from: is, next: all[1]?.at ?? aim }; all = all.slice(1); }
      const [first] = all, at = corner(over(climb(cage(first?.at ?? aim, me.past?.to ?? is), me.past?.to ?? is), me.past?.to ?? is)), name = first && CARDS.find((c) => c.id === first.to)?.name, here = CARDS.find((c) => c.id === is)?.name;
      /* (a long way on foot: the tracker says how near the next travel stop is) */ const l = long(hero.pos, all, aim), says = stop ? undefined : (me.quicker ??= keeps(stops, foot))(hero.pos, goal, l, clock, !!o.played);
      return { goal, at, long: l, ...(says ? { says } : {}), ...(stop ? { name: 'a travel stop' } : name && name !== here ? { name } : {}) };
    };
    /** the floor he stood on last */ let floor: number | null = null; const falls = (): void => { if (!hero.grounded) return; const { y } = hero.pos; if (floor !== null && floor - y > FELL) { ways.clear(); for (const m of mine.values()) m.good = null; } floor = y; };
    return { tick(dt) { clock += dt; falls(); reached(); if ((t += dt) < EVERY) return; t = 0; const on = tracked(mmo); for (const id of mine.keys()) if (!on.some((q) => q.id === id)) mine.delete(id); mmo.roads = on.flatMap((q) => (q.at ? to(q.at, q.id) ?? [] : [])); }, end() { mmo.roads = []; } };
  },
} satisfies Part;
