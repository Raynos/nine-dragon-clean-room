// An unloaded district leaves a named stop and a clock, never a running combat scene.
import { News } from '../../news/news';
import { DAY } from '../clock';
import events from '../parts/events';
import hour from '../parts/hour';
import news from '../parts/news';
import { streetLife, type StreetEntry, type StreetResult } from '../street-life';
import type { Visit } from '../visit';
import { causes, deadline, eligible, eventKey, incidents, onFreight, over, resultAt, type PublicCause } from './sites';

const memory = (id: PublicCause): string => 'street-record/' + id;
export const aftermath = (v: Visit, id: PublicCause): Readonly<StreetEntry> | undefined => streetLife(v).read(memory(id));
/** The two original districts wrote Been before the town had a street ledger.
 * Their clocks and win counts stay put. Copy only the observed result. No report
 * is broadcast on arrival and an old visit can never generate a second wage.
 * A newer save may also contain a finished shift without its far-side receipt. */
export function recoverOutcomes(v: Visit): boolean {
  const life = streetLife(v), kept = v.file.mine.get(events).been;
  let changed = false;
  for (const id of causes) {
    const event = eventKey(id), key = memory(id), old = kept[id];
    const last = life.read(key);
    let s = life.read(event);
    if (!s && !last && old && (id==='on-the-cart' || id==='one-tap')) {
      // Been.at uses playing time, not the city hour. The wire reads it in place.
      if (!life.start(event,{step:'legacy',occurrence:1})) continue;
      changed = life.finish(event,1,{result:old.how}) || changed;
      s = life.read(event);
    }
    if (!s?.result) continue;
    const {occurrence,step,where,who,progress,result,repaired} = s;
    if ((!last || last.occurrence<occurrence) &&
        life.start(key,{occurrence,step,where,who,progress,at:s.updated})) {
      changed = life.finish(key,occurrence,{result}) || changed;
    }
    if (repaired && life.read(key)?.result===result) changed = life.mend(key,occurrence,repaired) || changed;
  }
  return changed;
}
export const daylight = (v: Visit): boolean => v.city.clock.between(6, 19, v.hour);
export function newSignal(v: Visit, id: PublicCause): boolean {
  if (!eligible(v, id)) return false;
  if (id === 'blackout') {
    // Never borrow the time of a tutorial or a mission. Leave six unbroken minutes before dawn.
    return v.file.mine.get(hour).held === null && !daylight(v) && v.city.clock.until(6) >= 360;
  }
  return id !== 'the-knot' || !daylight(v);
}
export const mendedReport = (message: string): string => message + ' The neighbours finished the repair.';
/** The first local witness stores the changed street and sends the news in the same save as the outcome. */
export function report(v: Visit, id: PublicCause, how: StreetResult, at = v.city.clock.now): void {
  const life = streetLife(v), key = memory(id), original = life.read(eventKey(id));
  if (!original?.result) return;
  const { occurrence, step, where, who, progress, result, repaired } = original;
  if (life.start(key, { occurrence, step, where, who, progress, at })) {
    life.finish(key, occurrence, { result, news: 'street-' + id });
  }
  const last = life.read(key);
  if (!last || last.occurrence !== occurrence) return;
  const district = id === 'blackout' && onFreight(original) ? 'porters-row' : incidents[id].district;
  const reports = resultAt(id, original);
  const tell = (word: string) => new News(v.file.mine.get(news), {}, v.city.clock).tell('street-' + id, district, word, at);
  if (last.news) { tell(reports[result]); life.reported(key, occurrence, last.news); }
  if (how === 'won' && repaired && life.mend(key, occurrence, repaired)) tell(mendedReport(reports[result]));
}
/** Count city days from 06:00 so a rest through an entire daylight period still crosses dawn.
 * The held hour of a film cannot settle the night. A daylight closure can be visited at once. */
function daylightSince(v: Visit, at: number): boolean {
  const { clock } = v.city;
  return clock.between(6,19,clock.hour(at)) || clock.day(clock.now-DAY/4) > clock.day(at-DAY/4);
}
export function awaitingHub(v: Visit, id: PublicCause, how?: StreetResult): boolean {
  if (id !== 'runaway' || how !== 'left') return false;
  const last = aftermath(v,id);
  // finish() hides the falling blade just before the outcome creates its record.
  return last ? !last.repaired && !daylightSince(v,last.at) : !v.city.clock.between(6,19);
}
const endOfNight = (v: Visit): boolean => {
  const life = streetLife(v), last = life.read(memory('blackout'));
  if (!last?.result || !daylightSince(v,last.at)) return false;
  const load = last.result === 'won' ? 'open' : last.result === 'lost' ? 'double-carry' : 'missed-trade';
  if (!life.start('dawn/blackout', { occurrence:last.occurrence, step:'roll-call', progress:last.progress, who:last.who, load })) return false;
  const choice = last.result === 'won' ? 'meal' : last.result === 'left' ? 'lamps' : 'pairs';
  return life.finish('dawn/blackout', last.occurrence, { result: 'won', choice });
};
/** Only the unfinished cut from this night affects the switches. An old failure never cuts the next evening. */
export function unlit(v: Visit, district?: string): boolean {
  if (daylight(v) || v.file.mine.get(hour).held !== null || over(v, 'blackout')) return false;
  const life = streetLife(v), current = life.read(eventKey('blackout'));
  if (!current || current.result === 'won' || current.repaired) return false;
  if (district && district !== (onFreight(current) ? 'porters-row' : 'west-market')) return false;
  if (!current.result) return true;
  if (life.read('dawn/blackout')?.occurrence === current.occurrence) return false;
  const report = aftermath(v,'blackout');
  return !report || report.occurrence !== current.occurrence || !daylightSince(v,report.at);
}
export const missed = (s: Readonly<StreetEntry>): StreetResult => s.step === 'warning' || s.step === 'signal' ? 'left' : 'lost';
export function advanceAway(v: Visit, live: string | null, paused: boolean, seconds: number): boolean {
  const life = streetLife(v), { played } = v.earner.person;
  let changed = false;
  for (const id of causes) {
    if (live === id) continue;
    const key = eventKey(id), s = life.read(key);
    if (!s || s.result) continue;
    if (paused) {
      if (seconds > 0 && life.advance(key, s.occurrence, { step: s.step, due: s.due == null ? undefined : s.due + seconds,
        grace: s.grace == null ? undefined : s.grace + seconds })) changed = true;
      continue;
    }
    const due = deadline(s);
    if (due > played && !over(v, id)) continue;
    const how = missed(s), at = Math.min(played, due), kept = v.file.mine.get(events).been;
    if (!life.finish(key, s.occurrence, { result: how })) continue;
    kept[id] = { how, at, won: kept[id]?.won ?? 0 };
    report(v, id, how, Math.max(0, v.city.clock.now - (played - at)));
    changed = true;
  }
  return endOfNight(v) || changed;
}
