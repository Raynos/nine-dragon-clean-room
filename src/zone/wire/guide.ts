// Ask the same district doors and walking floors as the quest arrow. The Wire borrows neither the
// tracker nor its selection. Only a specifically chosen first turn goes on the map.
import type { Vec } from '../../core/hook';
import { HALL } from '../../districts/porters-row/plan';
import type { Mark } from '../../mmo/state';
import { CARDS, whose } from '../city/district';
import { doors, road } from '../city/road';
import wire, { type Handle } from '../parts/wire';
import { freight, point } from '../public/sites';
import type { Visit } from '../visit';
import { walk, type Floors } from './path';
import { regulars } from './regulars';
import { gap, type Stop } from './routes';
import { closed, districtName, type Duty, leadFor, phase } from './shift';

export type Ask = 'where' | 'up' | 'help';
export interface Turn {
  id: Handle;
  ask: Ask;
  key: string;
  corner: Vec;
  aim: Stop;
  via: string;
  level: number;
}
export interface Directions { text: string; turn?: Turn }
const reach = 1.65;
export const arrived = (hero: Vec, corner: Vec): boolean => gap(hero,corner) <= reach && Math.abs(hero.y-corner.y) < 1.1;
/** The public address book includes an article or a proper name. Local tools use a common noun. */
export const landmark = (name: string): string => /^[A-Z]/.test(name) ? name.replace(/^The /,'the ') : 'the ' + name;

export function destination(v: Visit, d: Duty, ask: Ask): { aim: Stop; key: string; level: number } {
  const end = v.file.mine.get(wire).end;
  const previous = ask === 'help' && !d.event ? leadFor(v, d.id) : undefined;
  const repair = previous?.state === 'recovery' || previous?.state === 'aftermath' ? previous : undefined;
  const further = end?.kind === 'round' && end.id === d.id && end.step === 1;
  const meeting = further ? d.strip.stops[2] : d.meeting;
  const gallery = d.event?.next === freight[4] && ask !== 'where';
  const aim = gallery ? { name:'gallery iron between the bales', at:point(HALL.back+4.9,250.05,HALL.z+.5) }
    : repair?.next ? { name: repair.next.landmark, at: repair.next.at }
    : ask === 'up' && !d.event ? d.strip.up : meeting;
  const key = [d.key,ask,further,repair ? phase(repair) : '',aim.name].join('/');
  return { aim, key, level: d.event?.level ?? repair?.level ?? regulars[d.id].level };
}

const bearing = (from: Vec, at: Vec, yaw: number) => {
  const n = Math.round((Math.atan2(at.x-from.x, from.z-at.z) + yaw) * 4/Math.PI);
  return ['ahead','ahead right','right','back right','behind you','back left','left','ahead left'][(n%8+8)%8]!;
};

export function directions(v: Visit, floors: Floors, hero: Vec, yaw: number, d: Duty, ask: Ask): Directions {
  const { aim, key, level } = destination(v,d,ask);
  const here = whose(hero,null), there = whose(aim.at,null);
  if (!here || !there || closed(v,here.id) || closed(v,there.id)) return { text: 'I can’t get a clear way from here.' };
  const route = road(hero,aim.at,CARDS,doors(CARDS,id => v.quests.done(id)));
  if (!route || route.some(gate => closed(v,gate.to))) return { text: 'That way is shut. Stay on this side of the gate.' };
  if (arrived(hero,aim.at)) return { text: 'Right here at ' + landmark(aim.name) + '.' };
  const gate = route.find(r => !arrived(hero,r.at));
  const target = gate?.at ?? aim.at;
  // A bare bearing to a remote landmark can send him into a wall. A local turn requires walking
  // ground at both ends and a real continuous path. Never send him off an edge to get there.
  const path = walk(floors,hero,target,1.5,16000);
  const turn = path?.find(p => !arrived(hero,p));
  if (!turn || !path) return { text: 'I can’t see a clear turn. Ask me again on the landing.' };
  const via = gate ? districtName(gate.to) + ' gate' : aim.name;
  const rise = aim.at.y - hero.y;
  const floor = Math.abs(rise) < 1.5 ? 'this level' : Math.round(Math.abs(rise)) + (rise > 0 ? '\u00a0m up' : '\u00a0m down');
  const text = 'Level ' + level + '. First turn ' + bearing(hero,turn,yaw) + ' towards ' + (gate ? 'the ' + via : landmark(via)) + ' · ' + floor + '.';
  return { text, turn: { id: d.id, ask, key, corner: turn, aim, via, level } };
}

export function validTurn(v: Visit, hero: Vec, d: Duty | null, pin: Turn): boolean {
  return !!d && pin.id === d.id && !arrived(hero,pin.corner) && !closed(v,d.district)
    && destination(v,d,pin.ask).key === pin.key;
}
export const markOf = (t: Turn): Mark => ({
  id: 'wire-turn', kind: 'friend', at: t.corner, name: regulars[t.id].name + ' · ' + t.via,
  // The middle of the street can be the very same sightline as the tracked quest.
  // Keep this voluntary turn on both maps, clear of that quest's distance.
  level: t.level, rim: true, over: null,
});
