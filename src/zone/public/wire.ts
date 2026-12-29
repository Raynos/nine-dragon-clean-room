// The party line reads a street's last observed handoff. Reading never starts an incident.
import type { Vec } from '../../core/hook';
import type { Visit } from '../visit';
import { streetLife, type StreetEntry, type StreetResult } from '../street-life';
import events from '../parts/events';
import { causes, deadline, eligible, eventKey, freight, incidents, oldStop, onFreight, resultAt, where, type Address, type PublicCause } from './sites';

export type { PublicCause } from './sites';
export interface PublicLead {
  id: PublicCause;
  occurrence: number;
  district: string;
  name: string;
  level: number;
  state: 'warning' | 'active' | 'recovery' | 'aftermath';
  next?: Address;
  /** An absolute deadline in this hero's playing seconds. */
  due?: number;
  help?: { handle: string; task: string; at: Vec; landmark: string };
  outcome?: { result: StreetResult; repaired: boolean; report: string; at: number };
}
const local = (id: PublicCause, s: Readonly<StreetEntry>, result: StreetResult, job?: Readonly<StreetEntry>): Address => {
  if ((id === 'one-tap' || id === 'on-the-cart') && result !== 'won') return oldStop(id, result, job?.occurrence === s.occurrence && !job.result);
  const site = where(id, { ...s, where: '', progress: 0 });
  if (job?.occurrence === s.occurrence && !job.result) return { ...where(id, { ...job, who: s.who }), action: id === 'blackout' ? 'Check the upper contact' : 'Fasten the new line' };
  return { ...site, action: result === 'won' ? 'See the next shift' : incidents[id].repair[result] };
};
export function publicShift(v: Visit, id: PublicCause): PublicLead | undefined {
  const { name, level, task, handle } = incidents[id], life = streetLife(v);
  const s = life.read(eventKey(id)), old = v.file.mine.get(events).been[id];
  if (!s && !old) return;
  const district = id === 'blackout' && onFreight(s) ? 'porters-row' : incidents[id].district;
  const result = resultAt(id, s);
  const base = { id, name, district, level, occurrence: s?.occurrence ?? 1 };
  const how = s ? s.result : old?.how;
  if (how) {
    const repaired = !!s?.repaired, repair = how !== 'won' && !repaired;
    const outcome = { result: how, repaired, at: old?.at ?? s!.updated, report: result[how] + (repaired ? ' The neighbours finished the repair.' : '') };
    return { ...base, state: repair ? 'recovery' : 'aftermath', outcome,
      ...(repair ? { next: local(id, s ?? { step: 'legacy', occurrence: 1, at: 0, updated: 0, paid: [] }, how, life.read('mend/' + id)) } : {}) };
  }
  if (!s || !eligible(v, id)) return;
  const due = deadline(s);
  if (due <= v.earner.person.played) return;
  const next = where(id, s);
  // Only the climber uses the gallery iron. The person on the drum holds the brake below.
  const hand = next === freight[4] ? freight[3] : next;
  return { ...base, state: ['warning', 'signal'].includes(s.step) ? 'warning' : 'active', next,
    ...(Number.isFinite(due) ? { due } : {}), help: { handle, task, landmark: hand.landmark, at: { ...hand.at } } };
}
/** When two incidents share a district, the active one takes priority over a repair. */
export function publicLead(visit: Visit, district: string): Readonly<PublicLead> | undefined {
  let last: PublicLead | undefined;
  for (const id of causes) {
    if (incidents[id].district !== district && !(id === 'blackout' && (district === 'porters-row' || district === 'rope-street')
      && onFreight(streetLife(visit).read(eventKey(id))))) continue;
    const candidate = publicShift(visit, id);
    if (!candidate) continue;
    if (!candidate.outcome) return candidate;
    if (!last || candidate.outcome.at > (last.outcome?.at ?? -1)) last = candidate;
  }
  if (last) return last;
  const life = streetLife(visit);
  for (const id of causes) {
    const info = incidents[id];
    if (info.receives !== district || !life.read('heard/' + id) || !eligible(visit, id)) continue;
    if (life.read(eventKey(id))) {
      const current = publicShift(visit, id);
      if (current && !current.outcome) return current;
      continue;
    }
    const next = where(id, { step: 'signal', occurrence: 1, at: 0, updated: 0, paid: [] });
    return { id, name: info.name, district: info.district, level: info.level, occurrence: 1, state: 'warning', next };
  }
  return;
}

interface Help { id: PublicCause; occurrence: number; handle: string; at?: Vec }
const calls = new WeakMap<Visit, Help>();
const toId = (name: string): string => name.trim().toLowerCase().replace(/\s+/g, '-');
const near = (a: Vec, b: Vec): boolean => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) <= 2.25;
/** A promise. The actual hand has to get there before it can change the work. */
export function takeEnd(visit: Visit, id: PublicCause, occurrence: number, handle: string): boolean {
  if (!causes.includes(id)) return false;
  const entry = publicShift(visit, id), key = toId(handle);
  if (!entry?.help || entry.occurrence !== occurrence || key !== entry.help.handle) return false;
  const last = calls.get(visit);
  if (last?.id !== id || last.occurrence !== occurrence || last.handle !== key) calls.set(visit, { id, occurrence, handle: key });
  return true;
}
export function verifyArrival(visit: Visit, handle: string, at: Vec): boolean {
  const call = calls.get(visit);
  if (!call || call.handle !== toId(handle)) return false;
  const target = publicShift(visit, call.id);
  if (!target?.help || target.occurrence !== call.occurrence || !near(target.help.at, at)) { delete call.at; return false; }
  call.at = { ...at }; return true;
}
export function atEnd(visit: Visit, id: PublicCause): boolean {
  const call = calls.get(visit);
  if (call?.id !== id || !call.at) return false;
  const target = publicShift(visit, id);
  return !!(target?.help && call.occurrence === target.occurrence && near(target.help.at, call.at));
}
export function leaveEnd(visit: Visit, handle: string): void {
  if (calls.get(visit)?.handle === toId(handle)) calls.delete(visit);
}
