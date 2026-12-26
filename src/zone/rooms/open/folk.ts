// Who is in the open rooms. They come and go with him: farther than `WAKES` from a room nobody of it is there, and it costs one look at how far it is. From there its small goods are gone as well.
// They keep their places, so they are made once and are the same ones every tick. Whom of them gets a body the street's own crowd decides (crowd/view.ts); they never take one from the street.
import { hash2 } from '../../../core/rng';
import type { Live } from '../../../crowd/view';
import { brings, type Stands } from '../../people';

/** m from a room to him */ export const WAKES = 24;
type Does = Pick<Live, 'job' | 'pose' | 'holds'>;
/** what their hands are at, for all that somebody in a room does (inside.ts, peopleIn) */
const HANDS: Readonly<Partial<Record<NonNullable<Stands['does']>, Does>>> = { sell: { job: 'sell', pose: null, holds: [] }, pot: { job: null, pose: 'pot', holds: ['pan', 'ladle'] }, eat: { job: null, pose: 'eat', holds: ['bowl', 'sticks'] }, cup: { job: null, pose: 'cup', holds: [] }, haggles: { job: null, pose: 'haggles', holds: [] } };
const seedOf = (id: string): number => { let n = 7; for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0; return n % 9973; };
export function livesOf(place: string, p: Stands): Live {
  const seed = seedOf(p.id), hands = HANDS[p.does!]; if (!hands) throw new Error(`nobody knows how one does '${String(p.does)}' in a room`); const sits = p.seat !== undefined;
  return { who: { id: `${place}/${p.id}`, role: p.role === 'customer' ? 'watcher' : p.role ?? 'watcher', voice: p.voice ?? 'tiles', seed, pace: 0, stops: [], walks: [] }, pos: { ...p.at }, vel: { x: 0, y: 0, z: 0 }, facing: p.facing, doing: sits ? 'sit' : 'stand', ...(sits && { seat: p.seat }), look: null, far: 0, idle: true, act: null, ...hands, /* (without this they would stand on their stool's place) */ ...(sits && { job: 'sit' as const }), own: [0.42, 0.4, 0.36].map((v) => v * (0.7 + hash2(seed, 3) * 0.6)) as unknown as Live['own'], many: true } as Live;
}
/** They are there from now on, room by room; what it gives back sends them away again */
export function folkIn(scene: object, place: string, rooms: readonly (readonly Stands[])[]): () => void {
  const gone = rooms.filter((r) => r.length).map((r) => {
    const all = r.map((p) => livesOf(place, p)), of = (k: 'x' | 'y' | 'z', f: (...v: number[]) => number): number => f(...r.map((p) => p.at[k]));
    return brings(scene, { on: place, box: { min: { x: of('x', Math.min), y: of('y', Math.min), z: of('z', Math.min) }, max: { x: of('x', Math.max), y: of('y', Math.max) + 2, z: of('z', Math.max) } }, wakes: WAKES, now: () => all });
  });
  return () => { for (const f of gone) f(); };
}
