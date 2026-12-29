import cityHours from '../../../story/city-hours.json';
// A regular on the same named round can be found again after a journey. Only a genuine public
// handoff can borrow them. Merely listening never starts the shift, a job or an incident.
import type { Vec } from '../../core/hook';
import { News } from '../../news/news';
import { CARDS, EVERY } from '../city/district';
import news from '../parts/news';
import wire, { type Handle, type Memory, type Request } from '../parts/wire';
import { causes, incidents } from '../public/sites';
import { publicShift, type PublicLead } from '../public/wire';
import type { Visit } from '../visit';
import { sail } from './wind';
import { regulars } from './regulars';
import { walks, type Stop, type Strip } from './routes';

export interface Duty {
  id: Handle;
  /** The ordinary run, even if this person has temporarily gone to an incident. */
  strip: Strip;
  side: 0 | 1;
  place: string;
  district: string;
  meeting: Stop;
  /** A warning or a running shift, never a prediction or a result. */
  event?: PublicLead;
  key: string;
}
export const districtName = (id: string): string => CARDS.find(c => c.id === id)?.name ?? 'the street';
export const closed = (v: Visit, district: string): boolean => district === cityHours.tower || v.quests.on(cityHours.quiet)
  || (v.quests.on(cityHours.burial) && district === cityHours.procession);
const causeOf = (id: Handle) => causes.find(c => incidents[c].handle === id);

export function leadFor(v: Visit, id: Handle): PublicLead | undefined {
  const cause = causeOf(id);
  // Two callers share West Market. A newer cart shift cannot erase the freight report.
  return cause ? publicShift(v,cause) : undefined;
}
export const phase = (e: PublicLead): string => {
  const a = e.next?.at;
  return [e.id, e.occurrence, e.state, e.next?.action, a?.x, a?.y, a?.z].join('/');
};
const nights: Record<Handle, readonly [number, number]> = {
  'tin-cup': [19, 5], hem: [17, 7], 'long-step': [20, 6], chalk: [16, 8], 'spare-coil': [20, 5],
  reed: [17, 6], 'small-hours': [8, 20], wax: [18, 4], offcut: [14, 6], 'hook-eye': [21, 4],
  'paper-bird': [18, 7], 'last-leaf': [16, 5],
};
export function shift(v: Visit, id: Handle, raining: boolean, memory?: Memory): 0 | 1 {
  const [a,b] = nights[id], other = v.city.clock.between(a,b,v.hour);
  if (id === 'reed' && (raining || v.quests.done(cityHours.river))) return 1;
  if (id === 'hem' && memory?.result) return 1;
  return other !== !!memory?.apart ? 1 : 0;
}
const keyOf = (s: Strip, side: 0 | 1): string => s.district + (side ? '-return' : '');
const posed = (v: Visit, id: Handle): boolean => {
  const who = regulars[id];
  return (!who.after || v.quests.done(who.after)) && !(id === 'wax' && v.quests.on(cityHours.burial));
};
export function duty(v: Visit, id: Handle, raining = false): Duty | null {
  if (!posed(v,id)) return null;
  const file = v.file.mine.get(wire), asked = file.end?.id === id ? file.end : undefined;
  const side = asked?.kind === 'round'
    ? (asked.place === keyOf(walks[id][1],1) ? 1 : 0)
    : shift(v, id, raining, file.met[id]);
  const strip = walks[id][side], place = keyOf(strip,side);
  const lead = asked?.kind !== 'round' ? leadFor(v,id) : undefined;
  const event = lead?.help?.handle === id && lead.next ? lead : undefined;
  const district = event?.district ?? strip.district;
  if (!CARDS.some(c => c.id === district && c.open)) return null;
  const meeting = event?.help ? { name: event.help.landmark, at: event.help.at } : strip.stops[1];
  return { id, strip, side, place, district, meeting, event, key: id + '/' + (event ? phase(event) : place) };
}
export const matches = (d: Duty | null, end: Request): d is Duty =>
  !!d && d.id === end.id && (end.kind === 'public'
    ? d.event?.id === end.cause && d.event.occurrence === end.occurrence && d.event.help?.handle === end.id
    : !d.event && d.place === end.place);

/** A real exchange within arm's reach. Reopening the same conversation isn't a fresh visit. */
export function meet(v: Visit, id: Handle): Memory {
  const { met } = v.file.mine.get(wire), at = v.earner.person.played;
  const m = met[id];
  if (!m) return met[id] = { meetings: 1, at };
  if (at - m.at >= 18) { m.at = at; m.meetings = Math.min(3, m.meetings + 1); }
  return m;
}
export const greeting = (id: Handle, m?: Memory): string => regulars[id].meetings[(m?.meetings ?? 1)-1]!;
export const timeLeft = (v: Visit, e: PublicLead): string => {
  if (e.due === undefined) return '';
  const seconds = Math.max(0, Math.ceil(e.due - v.earner.person.played));
  return ' · ' + Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0') + ' left';
};

// Match the existing street graph. Reading known deeds consumes neither gossip nor a voice.
const near: Record<string, string[]> = {};
for (const { id, ways = [], partOf } of EVERY) for (const to of [...ways.map(w => w.to), ...(partOf ? [partOf] : [])]) {
  (near[id] ??= []).push(to); (near[to] ??= []).push(id);
}
export function changed(v: Visit, d: Duty): string {
  const { id, district } = d, personal = leadFor(v,id);
  if (personal?.outcome) return personal.outcome.report;
  if (id === 'last-leaf') {
    const sample = sail(v);
    if (sample.words) return sample.words;
  }
  const heard = new News(v.file.mine.get(news), near, v.city.clock).known(district);
  for (const { deed } of heard) {
    const key = causes.find(c => 'street-' + c === deed.id);
    if (!key || !deed.what) continue;
    const local = incidents[key];
    if (local.after && !v.quests.done(local.after)) continue;
    // A bulletin cannot be inferred from a countdown, nor can a forecast masquerade as a deed.
    const record = publicShift(v,key);
    if (record?.district !== deed.from || !record.outcome || !record.outcome.report.startsWith(deed.what)) continue;
    return deed.what;
  }
  const m = v.file.mine.get(wire).met[id], who = regulars[id];
  if (m?.result) return m.result === 'late' && who.late ? who.late : who.done;
  return d.event ? 'No result yet. We’re still at ' + d.meeting.name + '.' : 'Nothing I can vouch for yet.';
}

export function stake(e: PublicLead): string {
  switch (e.id) {
    case 'on-the-cart': return 'They need the bed upstairs.';
    case 'one-tap': return 'Both queues need water.';
    case 'last-boat-up': return 'The flood doors are closing.';
    case 'lamp-line': return 'Four doors still need checking.';
    case 'the-knot': return 'The house is slipping.';
    case 'payday': return 'Their wages are in the cage.';
    case 'runaway': return 'Keep the blade off the roofs.';
    case 'blackout': return 'The shift needs light.';
  }
}

export interface Plan { way: readonly Vec[]; lengths: readonly number[] }
export interface RoundTrip { out: Plan; back: Plan }
export type Motion = 'habit' | 'carry' | 'hold';
export interface Step { leg: 0 | 1; distance: number; reverse: boolean; motion: Motion; next: number }
/** A deterministic out-and-back round with three pauses. All times use the shared clock. */
export function stepAt(trip: RoundTrip, now: number, seed: number): Step {
  const speed = 1.03 + (seed % 7)*.044, start = 7 + seed%6, stop = 4 + seed%4, last = 7 + seed%5;
  const first = trip.out.lengths.at(-1)!/speed, second = trip.back.lengths.at(-1)!/speed;
  const period = start + last + 2*(first + stop + second);
  let t = (now + seed*1.7) % period;
  if (t < start) return { leg: 0, distance: 0, reverse: false, motion: 'habit', next: 1 };
  t -= start;
  const reverse = t >= first + stop + second + last;
  if (reverse) t = period-start-t;
  if (t < first) return { leg: 0, distance: t*speed, reverse, motion: 'carry', next: reverse ? 0 : 1 };
  t -= first;
  if (t < stop) return { leg: 0, distance: first*speed, reverse, motion: 'hold', next: reverse ? 0 : 2 };
  t -= stop;
  if (t < second) return { leg: 1, distance: t*speed, reverse, motion: 'carry', next: reverse ? 1 : 2 };
  return { leg: 1, distance: second*speed, reverse: true, motion: 'habit', next: 1 };
}
