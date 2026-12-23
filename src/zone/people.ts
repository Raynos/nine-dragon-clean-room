// The people of a street, as data: who stands or sits where, who walks which way round, what they do with their hands and between which hours. A
// place has its own list (`people` of its Ground), and so has a district (src/districts/<id>/people.ts exports `people`). Out of it comes a plan for
// the crowd (src/town/crowd.ts), which lets them live it, step aside, run from a fight and come back.
import type { Vec } from '../core/hook';
import { hash2 } from '../core/rng';
import type { Pose } from '../crowd/poses';
import type { Thing } from '../crowd/things';
import type { Live } from '../crowd/view';
import type { Job } from '../town/jobs';
import type { StreetVoiceId } from '../town/lines';
import type { Dye } from '../town/clothes';
import type { Resident, Role, Spot, TownPlan, Walk } from '../town/plan';
import { gather, type Gathering } from './gather';
import type { Box } from './city/district';

/** With their hands: a pose (src/crowd/poses.ts), or a job (src/town/jobs.ts) */
export type Does = Pose | Job;
interface Somebody {
  /** never changes once it is out */ id: string; /** how they look and speak; left out: by their place in the list */ voice?: StreetVoiceId; child?: boolean;
  /** only between these hours of the city's day, over midnight too. They come and go where he does not see it */ hours?: readonly [from: number, to: number];
  /** only while that camp is beaten, which comes back after so many seconds. They too come and go where he does not see it */ beaten?: readonly [camp: string, secs: number];
  /** what somebody else would have to sew first */ wears?: readonly string[]; /** they are dry here, or carry something: no umbrella */ dry?: boolean;
  /** a lamp in their left hand, or at their belt if both hands are full. Its light is the district's to make: `lampsOf` says where it hangs */ lamp?: true;
  /** the colours they wear; left out: by their place in the list */ dye?: Dye; /** one of the many: a figure as soon as they are 15 m off */ crowd?: true;
}
export interface Stands extends Somebody { at: Vec; /** 0 looks along +z, a quarter turn along +x (rad) */ facing: number; does?: Does; role?: 'vendor' | 'customer' | 'sitter' | 'watcher'; /** the height of their seat (m); a sitter's is a stool's */ seat?: number; /** where they run to from a fight, there and back; left out: they crouch where they are */ away?: readonly Vec[] }
export interface Stop { /** the number of the point where they stop */ at: number; secs: number; does?: Does; facing?: number; seat?: number }
export interface Goes extends Somebody { /** there and back; or round, if `round` */ along: readonly Vec[]; round?: boolean; pace?: number; carries?: Does; stops?: readonly Stop[] }
export interface People {
  stands: readonly Stands[]; rounds: readonly Goes[];
  /** how much of the evening sky lights people while he is in this district's box, 0 to 1; left out: 1, as under the open sky. For halls and drains. Or a list of
   *  boxes with their own value, where only a part of the district lies under a roof: the first he is in counts, and outside them it is 1 */ sky?: number | readonly { box: Box; sky: number }[];
  /** everybody here wears dark, worn work clothes: one in ten has a warm coat, and nobody a pale one */ work?: true;
  /** more people for the middle distance: only the places, who stands there is worked out (gather.ts) */ crowd?: Gathering;
}

/** what the hands are at in the pose and what has to be in them */
export interface Hands { pose: Pose | null; holds: readonly Thing[] }
const JOBS: ReadonlySet<string> = new Set<Job>(['sit', 'carry', 'cook', 'sell', 'watch', 'drum', 'parcel', 'lean', 'kite', 'cheer', 'point', 'duck', 'wave', 'ride', 'astride']);
const NEEDS: Partial<Record<Pose, readonly Thing[]>> = { umbrella: ['umbrella'], bowl: ['bowl', 'sticks'], eat: ['bowl', 'sticks'], crate: ['crate'], sack: ['sack'], pole: ['pole'], phone: ['phone'], bag: ['bag'], fan: ['fan'], cage: ['cage'], pot: ['pan', 'ladle'], wash: ['tub'], strap: ['pack'] };
const NONE: Hands = { pose: null, holds: [] }, /** (a lamp hangs from the hand as a bag does) */ LAMP: Hands = { pose: 'bag', holds: [] }, UNDER: Hands = { pose: 'umbrella', holds: ['umbrella'] };
const handsOf = (d: Does | undefined): Hands => { if (!d || JOBS.has(d)) return NONE; const pose = d as Pose; return { pose, holds: NEEDS[pose] ?? [] }; }, jobOf = (d: Does | undefined): Job | undefined => (d && JOBS.has(d) ? (d as Job) : undefined);
const STOOL = 0.42, VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'granny', 'tiles', 'bun', 'skewer'];

/** what the crowd does not know of somebody: their hands at each stop and on the way, and their hours */
export interface Own { at: readonly Hands[]; way: Hands; hours: Somebody['hours']; beaten?: Somebody['beaten']; lamp?: true; wears?: Dye; crowd?: true }
/** `rain`: whoever has a hand free and is not in the dry has an umbrella up, two of three */
export function planOf(people: People, place: string, o: { rain?: boolean; /** fewer in the crowd */ phone?: boolean } = {}): { plan: TownPlan; own: Map<string, Own> } {
  const residents: Resident[] = [], own = new Map<string, Own>();
  const adds = (p: Somebody, role: Role, i: number, stops: Resident['stops'], walks: Walk[], pace: number, at: readonly Hands[], way: Hands): void => {
    const id = `${place}/${p.id}`, seed = 1 + Math.floor(hash2(i, place.length, 71) * 9000) + i * 17, voice = p.voice ?? VOICES[i % VOICES.length]!; if (own.has(id)) throw new Error(`${id} is there twice`);
    residents.push({ id, role, voice, kind: p.child ? 'child' : undefined, seed, /* (the old take small steps: faster than this, they slide) */ pace: (voice === 'granny' ? Math.min(pace, 0.64) : pace) * (0.92 + 0.16 * hash2(seed, 5)), stops, walks }); own.set(id, { at, way, hours: p.hours, beaten: p.beaten, lamp: p.lamp, ...(p.dye && { wears: p.dye }), ...(p.crowd && { crowd: p.crowd }) });
  };
  const wet = (p: Somebody, does: Does | undefined, i: number): Hands => (p.lamp && !does ? LAMP : o.rain && !p.dry && !p.child && !does && hash2(i, 13) < 0.67 ? UNDER : handsOf(does));
  const spot = (at: Vec, face: number, does: Does | undefined, seat: number | undefined, kind: Spot['kind']): Spot => ({ ...at, face, kind: seat !== undefined ? 'sit' : kind, ...(seat !== undefined ? { seat } : {}), dry: true, job: jobOf(does) });
  const standing = (s: Stands, i: number): void => {
    const p = s.role === 'sitter' && s.seat === undefined ? { ...s, seat: STOOL } : s;
    const kind = p.role === 'vendor' ? 'vendor' : p.role === 'customer' ? 'customer' : 'stand', home = { spot: spot(p.at, p.facing, p.does, p.seat, kind), secs: 1e9 }, h = p.seat === undefined ? wet(p, p.does, i) : handsOf(p.does), role: Role = !p.role || p.role === 'customer' ? 'watcher' : p.role;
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
    const way = wet(p, p.carries, i); adds(p, p.carries ? 'porter' : 'stroller', i, stops, walks, p.pace ?? 1.15, wanted.map((s) => (s.does ? handsOf(s.does) : way)), way);
  };
  people.stands.forEach(standing); people.rounds.forEach((p, n) => { going(p, n + people.stands.length); });
  // (numbers of their own, so that nobody of the list changes when a place is added)
  if (people.crowd) { const { stands, rounds } = gather(people, people.crowd, o.phone); stands.forEach((s, i) => { standing(s, 500 + i); }); rounds.forEach((p, i) => { going(p, 700 + i); }); }
  return { plan: { lion: null, sounds: [], district: place, stalls: [], residents, heart: null } as unknown as TownPlan, own };
}
function walk(pts: readonly Vec[]): Walk { const out = new Float32Array(pts.length * 4); let s = 0; pts.forEach((p, i) => { const q = pts[i - 1]; if (q) s += Math.hypot(p.x - q.x, p.z - q.z); out.set([p.x, p.y, p.z, s], i * 4); }); return { pts: out, length: s }; }

/** People a district moves by itself, because the crowd can't: couples who dance. They are drawn with the city's crowd, out of the same bodies and by the same rules
 *  (few bodies near him, figures further off). `on`: the district whose look has to stand first; `box`: where they are, all of them: as long as he is further from
 *  it than `wakes` (m; 20 without it) nobody asks `now`, so they cost nothing. `now`: once a tick, who is there; the same objects each time, moved */
export interface Guests { on: string; box: Box; wakes?: number; now(dt: number): readonly Live[] }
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
  holds(id: string, { x, y, z }: Vec, facing: number): void { let p = this.kept.get(id); if (!p) this.kept.set(id, (p = { x, y, z })); p.x = x + Math.cos(facing) * HAND.aside; p.y = y + HAND.up; p.z = z - Math.sin(facing) * HAND.aside; this.here.set(id, p); this.now.add(id); }
  told(): void { for (const id of this.kept.keys()) if (!this.now.has(id)) this.here.delete(id); this.now.clear(); }
}

/** Somebody else's crowd that is drawn here already (a mission's row of people): these are drawn with it, out of the same bodies, so that a street has one crowd to pay for */
export interface Joins { joins(more: () => readonly Live[]): void }
const drawn = new WeakMap<object, Joins>();
export const shares = (scene: object, view: Joins | null): void => { if (view) drawn.set(scene, view); else drawn.delete(scene); }, sharedOf = (scene: object): Joins | null => drawn.get(scene) ?? null;
