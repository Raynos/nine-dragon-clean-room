// The camps of a street in a fight, held to the city's save: who is down stays down when the page closes, those who still
// stand keep their wounds, and an empty camp stays empty as long as the city says. Nothing of it knows which camp it is.
import type { FightEvent } from '../combat/events';
import type { Fight } from '../combat/fight';
import type { Den } from '../foes/dens';
import { CAMP_BACK, type Visit } from './visit';

/** His doing: he felled him, or had struck him before he fell. Who is lost, because the ground was missing under him, was beaten by nobody */
export const his = (e: Extract<FightEvent, { type: 'kill' }>): boolean => e.cause !== 'lost' && (e.credited || e.foe.hurtAt > -Infinity);

const after = (d: Den): number => d.respawn ?? CAMP_BACK;
/** what a den needs to fill again when the city says so, and to stay half beaten until then */
export const camp = (d: Den): Den => ({ ...d, respawn: after(d), wounds: true });

/** Puts the camps as the city has them, before the first tick, and tells the city what becomes of them. `soon`: something
 *  worth keeping has happened. Gives back what ends it: the camps leave the fight, and the city keeps what became of them */
export function holdCamps(fight: Fight, visit: Visit, dens: readonly Den[], soon: () => void = () => {}): () => void {
  const { city } = visit, mine = new Map(dens.filter((d) => !d.once).map((d) => [d.id, d])), told = new Map<string, string>();
  const hurt = (id: string): Record<number, number> => Object.fromEntries(Object.entries(fight.dens.wounds(id)).filter(([, x]) => x < 1).map(([n, x]) => [n, Math.round(x * 1000) / 1000]));
  for (const d of mine.values()) {
    const back = city.campBack(d.id, after(d)), t = city.thinned(d.id);
    if (back > 0) fight.dens.restore(d.id, back); else if (t.down.length) fight.dens.restore(d.id, t.back, t.down, t.hurt);
    told.set(d.id, JSON.stringify(hurt(d.id)));
  }
  // (only what changed here: another page may know better about the rest)
  let over = false; const writes = (): void => {
    for (const id of mine.keys()) {
      const now = hurt(id), s = JSON.stringify(now);
      if (s !== told.get(id)) { told.set(id, s); city.hurt(id, now); }
    }
  };
  visit.before.push(writes);
  const deaf = fight.on((e) => {
    if (over || e.type !== 'kill' || !his(e)) return;
    const d = mine.get(e.foe.den);
    if (!d || e.foe.place < 0) return;
    city.thin(d.id, e.foe.place, after(d));
    if (city.thinned(d.id).down.length >= d.foes.length) visit.beatCamp(d.id);
    soon();
  });
  return () => { if (over) return; writes(); over = true; deaf(); const i = visit.before.indexOf(writes); if (i >= 0) visit.before.splice(i, 1); for (const id of mine.keys()) fight.dens.remove(id); };
}
