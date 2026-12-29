// No city-wide contacts. A second climber shares neither a promise nor anybody's memories.
import { bag, type Part } from '../saves';
import type { PublicCause } from '../public/sites';

export const HANDLES = ['tin-cup', 'hem', 'long-step', 'chalk', 'spare-coil', 'reed',
  'small-hours', 'wax', 'offcut', 'hook-eye', 'paper-bird', 'last-leaf'] as const;
export type Handle = typeof HANDLES[number];
export const isHandle = (v: unknown): v is Handle => HANDLES.some(id => id === v);
// Keep the save reader independent of district geometry. The roster test checks both ends of each link.
export const partner: Record<PublicCause, Handle> = {
  'on-the-cart': 'long-step', blackout: 'spare-coil', 'one-tap': 'tin-cup', 'last-boat-up': 'reed',
  'lamp-line': 'wax', 'the-knot': 'hook-eye', payday: 'chalk', runaway: 'paper-bird',
};
export interface Memory {
  /** Actual meetings on the street. Reading a name on the Wire never adds one. */
  meetings: number;
  at: number;
  /** This meeting ended without a handoff. Nobody absent from an old save has declined. */
  apart?: true;
  /** His last completed shift with them. 'late' is a cold meal or a lost race. */
  result?: 'together' | 'late';
  best?: number;
}
export type Request =
  | { kind: 'public'; id: Handle; cause: PublicCause; occurrence: number }
  | { kind: 'round'; id: Handle; /** which shift */ place: string; /** last physical handoff */ step: 0 | 1;
      elapsed: number; alone?: true; loud?: true };
export interface WireSave {
  v: 1;
  on: boolean;
  quiet: boolean;
  met: Partial<Record<Handle, Memory>>;
  end?: Request;
}
const fresh = (): WireSave => ({ v: 1, on: false, quiet: false, met: {} });
const time = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= 1e12;
const request = (raw: unknown): Request | undefined => {
  const { id, kind, cause, occurrence, place, step, elapsed, alone, loud } = bag(raw);
  if (!isHandle(id)) return;
  // No actor, target coordinates, event state or claim of arrival in this file. The city checks
  // the named work against its current shifts and the live public occurrence before resuming.
  if (kind === 'public' && typeof cause === 'string' && Object.hasOwn(partner, cause)
    && partner[cause as PublicCause] === id && time(occurrence) && Number.isInteger(occurrence) && occurrence > 0) {
    return { kind, id, cause: cause as PublicCause, occurrence };
  }
  if (kind === 'round' && typeof place === 'string' && /^[a-z-]{1,40}$/.test(place)
    && (step === 0 || step === 1) && time(elapsed)) return { kind, id, place, step, elapsed, ...(alone === true && { alone }),
      ...(id === 'small-hours' && step === 1 && loud === true && { loud }) };
};

const part: Part<WireSave> = {
  id: 'wire', of: 'mine', fresh,
  read(raw) {
    const saved = bag(raw), file = fresh();
    if (saved.v !== 1) return file;
    file.on = saved.on === true;
    file.quiet = saved.quiet === true;
    const all = bag(saved.met);
    for (const key of HANDLES) {
      const { meetings, at, apart, result, best } = bag(all[key]);
      if (!time(at) || (meetings !== 1 && meetings !== 2 && meetings !== 3)) continue;
      file.met[key] = { meetings, at, ...(apart === true && { apart }),
        ...((result === 'together' || result === 'late') && { result }),
        ...(key === 'paper-bird' && time(best) && best > 0 && { best }) };
    }
    const end = request(saved.end);
    if (end) file.end = end;
    return file;
  },
};
export default part;
