// The people of a street, as data: who stands or sits where, who walks which way round, what they do with their hands and between which hours. A
// place has its own list (`people` of its Ground), and so has a district (src/districts/<id>/people.ts exports `people`). Out of it comes a plan for
// the crowd (src/town/crowd.ts), which lets them live it, step aside, run from a fight and come back.
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';
import type { Bend, Pose } from '../crowd/poses';
import type { FacePose } from '../hero/anim/face';
import type { Thing } from '../crowd/things';
import type { Live } from '../crowd/view';
import type { Post } from '../town/crowd';
import type { Job } from '../town/jobs';
import type { StreetVoiceId } from '../town/lines';
import type { Dye, RGB } from '../town/clothes';
import type { Resident, Role, Spot, TownPlan, Walk } from '../town/plan';
import { gather, type Gathering } from './gather';
import type { Box } from './city/district';

/** With their hands: a pose (src/crowd/poses.ts), or a job (src/town/jobs.ts) */
export type Does = Pose | Job | /** an umbrella in the hand, shut; under an open sky they put it up when it rains (opens) */ 'furled';
interface Somebody {
  /** never changes once it is out */ id: string; /** one person with a day: whoever has the same `is` in a place is the same one at another hour, and looks it (same body, same voice). Their `hours` must not
   *  overlap, or they are there twice. Give each of them the same `dye` */ is?: string; /** how they look and speak; left out: by their place in the list */ voice?: StreetVoiceId; child?: boolean;
  /** only between these hours of the city's day, over midnight too. They come and go where he does not see it */ hours?: readonly [from: number, to: number];
  /** only while that camp is beaten, which comes back after so many seconds. They too come and go where he does not see it */ beaten?: readonly [camp: string, secs: number];
  /** who they are, shown over them when he is near. It says too that all entries with this name are one person, as `is` does: the same `voice` in all, and hours that do not overlap */ name?: string;
  /** what they carry or hold over them has this colour: an umbrella, a bag */ holding?: RGB; /** m: they think only so near him (town/plan.ts) */ wakes?: number; /** how much lamplight is there (town/plan.ts) */ lit?: number;
  /** what somebody else would have to sew first */ wears?: readonly string[]; /** they are dry here, or carry something: no umbrella */ dry?: boolean;
  /** a lamp in their left hand, or at their belt if both hands are full. Its light is the district's to make: `lampsOf` says where it hangs */ lamp?: true;
  /** the colours they wear; left out: by their place in the list */ dye?: Dye; /** one of the many: a figure as soon as they are 15 m off */ crowd?: true;
}
export interface Stands extends Somebody { at: Vec; /** not there on a phone, which has no room for them to be in */ desk?: true; /** in a small room: they keep their place when he comes by */ snug?: true; /** 0 looks along +z, a quarter turn along +x (rad) */ facing: number; does?: Does; role?: 'vendor' | 'customer' | 'sitter' | 'watcher'; /** the height of their seat (m); a sitter's is a stool's */ seat?: number; /** where they run to from a fight, there and back; left out: they crouch where they are */ away?: readonly Vec[] }
export interface Stop { /** the number of the point where they stop */ at: number; secs: number; does?: Does; facing?: number; seat?: number; /** they go in at a door there: nobody sees them while they stop */ inside?: true }
export interface Goes extends Somebody { /** there and back; or round, if `round` */ along: readonly Vec[]; round?: boolean; pace?: number; carries?: Does; stops?: readonly Stop[] }
export interface People {
  stands: readonly Stands[]; rounds: readonly Goes[];
  /** how much of the evening sky lights people while he is in this district's box, 0 to 1; left out: 1, as under the open sky. For halls and drains. Or a list of
   *  boxes with their own value, where only a part of the district lies under a roof: the first he is in counts, and outside them it is 1 */ sky?: number | readonly { box: Box; sky: number }[];
  /** they came to see a fight: nobody runs from one here, or hides */ brave?: true;
  /** everybody here wears dark, worn work clothes: one in ten has a warm coat, and nobody a pale one */ work?: true;
  /** more people for the middle distance: only the places, who stands there is worked out (gather.ts) */ crowd?: Gathering;
}

/** what the hands are at in the pose and what has to be in them */
export interface Hands { pose: Pose | null; holds: readonly Thing[]; /** behind a door */ inside?: true }
const JOBS: ReadonlySet<string> = new Set<Job>(['sit', 'carry', 'cook', 'sell', 'watch', 'drum', 'parcel', 'lean', 'kite', 'cheer', 'point', 'duck', 'wave', 'ride', 'astride']);
const NEEDS: Partial<Record<Pose, readonly Thing[]>> = { compress: ['compress'], offers: ['mandarin'], umbrella: ['umbrella'], bowl: ['bowl', 'sticks'], eat: ['bowl', 'sticks'], crate: ['crate'], sack: ['sack'], pole: ['pole'], phone: ['phone'], bag: ['bag'], fan: ['fan'], cage: ['cage'], pot: ['pan', 'ladle'], wash: ['tub'], strap: ['pack'], rakes: ['rod'], sweeps: ['broom'], smokes: ['smoke'] };
const NONE: Hands = { pose: null, holds: [] }, /** (a lamp hangs from the hand as a bag does) */ LAMP: Hands = { pose: 'bag', holds: [] }, UNDER: Hands = { pose: 'umbrella', holds: ['umbrella'] };
const SHUT: Hands = { pose: 'bag', holds: ['furled'] };
/** whoever carries an umbrella shut has it up where the rain falls on them */ export const opens = (h: Hands, falls: () => boolean): Hands => (h.holds[0] === 'furled' && falls() ? UNDER : h);
const handsOf = (d: Does | undefined): Hands => { if (d === 'furled') return SHUT; if (!d || JOBS.has(d)) return NONE; const pose = d as Pose; return { pose, holds: NEEDS[pose] ?? [] }; }, jobOf = (d: Does | undefined): Job | undefined => (d === 'offers' ? 'sell' : d && JOBS.has(d) ? (d as Job) : undefined);
const STOOL = 0.42, VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'granny', 'tiles', 'bun', 'skewer'];

/** what the crowd does not know of somebody: their hands at each stop and on the way, and their hours */
export interface Own { at: readonly Hands[]; way: Hands; hours: Somebody['hours']; beaten?: Somebody['beaten']; lamp?: true; wears?: Dye; holding?: RGB; crowd?: true; name?: string; /** one of the gathering: what goes on in the street while they stay away (Gathering.during) */ off?: readonly string[] }
/** `rain`: whoever has a hand free and is not in the dry has an umbrella up, two of three */
export function planOf(people: People, place: string, o: { rain?: boolean; /** fewer in the crowd */ phone?: boolean } = {}): { plan: TownPlan; own: Map<string, Own> } {
  const residents: Resident[] = [], own = new Map<string, Own>();
  const adds = (p: Somebody, role: Role, i: number, stops: Resident['stops'], walks: Walk[], pace: number, at: readonly Hands[], way: Hands): void => {
    const id = `${place}/${p.id}`, is = p.is ?? p.name, seed = is ? 1 + [...is].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, place.length) : 1 + Math.floor(hash2(i, place.length, 71) * 9000) + i * 17, voice = p.voice ?? VOICES[(is ? seed : i) % VOICES.length]!; if (own.has(id)) throw new Error(`${id} is there twice`);
    residents.push({ id, role, voice, kind: p.child ? 'child' : undefined, seed, /* (the old take small steps: faster than this, they slide) */ pace: (voice === 'granny' ? Math.min(pace, 0.64) : pace) * (0.92 + 0.16 * hash2(seed, 5)), stops, walks, ...(p.wakes !== undefined && { wakes: p.wakes }), ...(p.lit !== undefined && { lit: p.lit }) }); own.set(id, { ...(p.holding && { holding: p.holding }), at, way, hours: p.hours, beaten: p.beaten, lamp: p.lamp, ...(p.name && { name: p.name }), ...(p.dye && { wears: p.dye }), ...(p.crowd && { crowd: p.crowd }) });
  };
  const wet = (p: Somebody, does: Does | undefined, i: number): Hands => (p.lamp && !does ? LAMP : o.rain && !p.dry && !p.child && !does && hash2(i, 13) < 0.67 ? UNDER : handsOf(does));
  const spot = (at: Vec, face: number, does: Does | undefined, seat: number | undefined, kind: Spot['kind']): Spot => ({ ...at, face, kind: seat !== undefined ? 'sit' : kind, ...(seat !== undefined ? { seat } : {}), dry: true, job: jobOf(does) });
  const standing = (s: Stands, i: number): void => {
    const p = s.role === 'sitter' && s.seat === undefined ? { ...s, seat: STOOL } : s;
    const kind = p.role === 'vendor' ? 'vendor' : p.role === 'customer' ? 'customer' : 'stand', home = { spot: { ...spot(p.at, p.facing, p.does, p.seat, kind), ...(p.snug && { snug: p.snug }) }, secs: 1e9 }, h = p.seat === undefined ? wet(p, p.does, i) : handsOf(p.does), role: Role = !p.role || p.role === 'customer' ? 'watcher' : p.role;
    // (the way they run is a walk nobody takes on an ordinary day)
    if (p.away?.length) { const out = [p.at, ...p.away], end = out[out.length - 1]!; adds(p, role, i, [home, { spot: spot(end, p.facing, undefined, undefined, 'stand'), secs: 4 }], [walk(out), walk([...out].reverse())], 1.2, [h, NONE], NONE); }
    else adds(p, role, i, [home], [], 0, [h], h);
  };
  const going = (p: Goes, i: number): void => {
    const there = p.along, all = p.round ? [...there] : [...there, ...there.slice(1, -1).reverse()], m = all.length; if (m < 2) throw new Error(`${p.id} has no way to walk`);
    const wanted = [...(p.stops?.length ? p.stops : [{ at: 0, secs: 3 }])].sort((a, b) => a.at - b.at); for (const s of wanted) if (!there[s.at]) throw new Error(`${p.id} has no point ${s.at}`);
    // (looking the way they came from, if nothing else is said, so that they do not end nose to a wall)
    const stops = wanted.map((s) => { const a = all[s.at]!, b = all[(s.at + 1) % m]!; return { spot: spot(a, s.facing ?? Math.atan2(b.x - a.x, b.z - a.z), s.does, s.seat, 'stand'), secs: s.secs }; });
    const walks = wanted.map((s, k) => { const to = wanted[(k + 1) % wanted.length]!.at, pts = [all[s.at]!]; for (let q = (s.at + 1) % m, left = m; left > 0; q = (q + 1) % m, left--) { pts.push(all[q]!); if (q === to) break; } return walk(pts); });
    const way = wet(p, p.carries, i); adds(p, p.carries ? 'porter' : 'stroller', i, stops, walks, p.pace ?? 1.15, wanted.map((s) => (s.inside ? { ...way, inside: true as const } : s.does ? handsOf(s.does) : way)), way);
  };
  /* (by their place in the whole list, so that nobody else changes) */ people.stands.forEach((s, i) => { if (!o.phone || !s.desk) standing(s, i); }); people.rounds.forEach((p, n) => { going(p, n + people.stands.length); });
  // (numbers of their own, so that nobody of the list changes when a place is added)
  if (people.crowd) { const { stands, rounds } = gather(people, people.crowd, o.phone); stands.forEach((s, i) => { standing(s, 500 + i); }); rounds.forEach((p, i) => { going(p, 700 + i); });
    // (who stands and who walks, by turns: so that some of both are left)
    const all = [...stands.map((p, i) => [i, p.id] as const), ...rounds.map((p, i) => [i + 0.5, p.id] as const)].sort((a, b) => a[0] - b[0]), during = Object.entries(people.crowd.during ?? {}).map(([id, n]) => [id, typeof n === 'number' ? n : n[o.phone ? 1 : 0]] as const); for (const [i, [, id]] of all.entries()) { const off = during.flatMap(([e, n]) => (i >= n ? [e] : [])), of = own.get(`${place}/${id}`); if (off.length && of) of.off = off; } }
  return { plan: { lion: null, sounds: [], district: place, stalls: [], residents, heart: null } as unknown as TownPlan, own };
}
function walk(pts: readonly Vec[]): Walk { const out = new Float32Array(pts.length * 4); let s = 0; pts.forEach((p, i) => { const q = pts[i - 1]; if (q) s += Math.hypot(p.x - q.x, p.z - q.z); out.set([p.x, p.y, p.z, s], i * 4); }); return { pts: out, length: s }; }

/** People a district moves by itself, because the crowd can't: couples who dance. They are drawn with the city's crowd, out of the same bodies and by the same rules
 *  (few bodies near him, figures further off). `on`: the district whose look has to stand first; `box`: where they are, all of them: as long as he is further from
 *  it than `wakes` (m; 20 without it) nobody asks `now`, so they cost nothing. `now`: once a tick, who is there; the same objects each time, moved */
/** What everybody in the street sees: who runs through it, for whom they make way; and `turns`, set while people are there: all near turn their heads to that place, and follow it if it moves */
export const street: { /** all who are there, children too */ all?: (() => readonly Live[]) | null; runs: { pos: Vec; vel: Vec } | null; turns: ((at: Vec, secs: number) => void) | null; /** who has a place of their own for a while, by their id (town/crowd.ts, Post) */ readonly posts: Map<string, Called>; /** who isn't there at all, by their id: a story has their place, or is about them. They go at once, so only under the dark; and come back where he doesn't look */ readonly gone: Set<string>; /** who is about, and who of them could be called away; set while people are there */ folk: (() => Folk[]) | null; /** who may say something as he goes by: grown up, and not running from anything; set while people are there */ mouths: (() => readonly Live[]) | null; /** who says something to him now, and where his eyes are (zone/open/news.ts) */ speaks: { id: string; to: Vec } | null; /** the side story that people here talk of while he is near one of its places: the scene of its lines, '<story>/street-before' (zone/open/stories.ts) */ story: string | null; /** what goes on here now, of all that happens in a street by itself: only one at a time, whoever's it is */ event: string | null; /** what is about to go on, some 30 s ahead: whoever begins it writes it, and takes it back if it falls through */ soon: string | null } = { runs: null, turns: null, posts: new Map(), gone: new Set(), folk: null, mouths: null, speaks: null, story: null, event: null, soon: null };
export interface Called extends Post {
  pose?: Pose | null;
  /** A gesture and its expression share one clock for as long as their hands are free. */
  acting?: { pose: Bend; face: FacePose };
}
/** what they do at their post, with that in their hands */
export const poseAt = (p: Called, hands: Hands | null): Pose | Bend | null => (!hands?.holds.length ? p.acting?.pose ?? p.pose ?? null : hands.pose === 'umbrella' && (p.pose === 'scolds' || p.pose === 'flings') ? 'scolds under' : hands.pose);
/** `free`: a hand to talk with, and no child */ export interface Folk { id: string; pos: Vec; free: boolean; /** they stay where they are: they sit, sell or work */ stays?: true }
/** whoever stands comes away from these, and whoever walks from anything but these: two of them go hand in hand or talk, a bicycle is no onlooker */
const LEAVES: ReadonlySet<string> = new Set<Pose>(['umbrella', 'talk', 'listen', 'fold', 'pockets', 'hip', 'behind', 'fan', 'up', 'phone', 'bag', 'cage', 'crate', 'sack', 'strap', 'pole', 'shades', 'proud', 'cup']), TIED: ReadonlySet<string> = new Set<Pose>(['leads', 'led', 'tells', 'hears', 'child runs', 'push']);
/** could they be called away from what they do now? */
export function folkOf(a: Live, walks: boolean, h: Pick<Own, 'way' | 'lamp'>, at: Hands | undefined): Folk | null {
  const hands = walks ? h.way : at ?? h.way, { who } = a; if (a.greets || a.doing === 'sit' || (a.job && a.job !== 'wave' && a.job !== 'point') || who.role === 'vendor' || who.role === 'runner' || who.carries || (hands.pose && (walks ? TIED.has(hands.pose) : !LEAVES.has(hands.pose)))) return null;
  return { id: who.id, pos: a.pos, free: hands.holds.every((x) => x === 'umbrella') && !h.lamp && who.kind !== 'child' && who.voice !== 'granny' };
}
export interface Guests {
  /** They follow a freight route of their own. Shoppers leave their path clear. */
  carrying?: true;
  /** These walkers clear their looks on each turn and may follow a descending umbrella. */
  arrivals?: true;
  /** Free hands in a staged group. The host resets gaze, expression and pose each tick. */
  sitters?: readonly Live[];
  on: string; box: Box; wakes?: number; now(dt: number): readonly Live[]; /** they carry or play something together: nobody of them says a line of the street */ mute?: true }
const guests = new WeakMap<object, Set<Guests>>();
export const guestsIn = (scene: object): Iterable<Guests> => guests.get(scene) ?? [];
/** they are there from now on; what it gives back sends them away again (a district's `begin` and `stop`) */
export function brings(scene: object, g: Guests): () => void { const all = guests.get(scene) ?? new Set(); guests.set(scene, all.add(g)); return () => { all.delete(g); }; }

/** where each lamp hangs that somebody drawn carries (the city's metres), by their id; `HAND`: m aside and up from their feet */
const lamps = new WeakMap<object, Map<string, Vec>>(), HAND = { aside: 0.24, up: 0.78 } as const;
const lampsIn = (scene: object): Map<string, Vec> => { let m = lamps.get(scene); if (!m) lamps.set(scene, (m = new Map())); return m; };
export const lampsOf = (scene: object): ReadonlyMap<string, Vec> => lampsIn(scene);
/** Who draws the people tells it once a tick: `holds` for each of them, then `told`. The map and its points are always the same ones */
export class LampsHeld {
  private readonly here: Map<string, Vec>; private readonly kept = new Map<string, Vec>(); private readonly now = new Set<string>();
  constructor(scene: object) { this.here = lampsIn(scene); }
  holds(id: string, { x, y, z }: Vec, facing: number): void {
    this.at(id, x + Math.cos(facing) * HAND.aside, y + HAND.up, z - Math.sin(facing) * HAND.aside);
  }
  /** The centre of the glass when the carrier has a live hand socket. */
  at(id: string, x: number, y: number, z: number): void {
    let p = this.kept.get(id);
    if (!p) this.kept.set(id, (p = {x,y,z}));
    p.x = x; p.y = y; p.z = z;
    this.here.set(id,p); this.now.add(id);
  }
  told(): void { for (const id of this.kept.keys()) if (!this.now.has(id)) this.here.delete(id); this.now.clear(); }
}

/** Somebody else's crowd that is drawn here already (a mission's row of people): these are drawn with it, out of the same bodies, so that a street has one crowd to pay for */
export interface Joins { joins(more: () => readonly Live[]): void }
const drawn = new WeakMap<object, Joins>();
export const shares = (scene: object, view: Joins | null): void => { if (view) drawn.set(scene, view); else drawn.delete(scene); }, sharedOf = (scene: object): Joins | null => drawn.get(scene) ?? null;
