// Where somebody is, by the clock and nothing else. A day is a list: from this hour, at that place, doing that. At the hour they set
// out; when they are there they do it until the next. So any moment can be asked for by itself, and nothing has to be saved.
import { hash2 } from '../core/rng';
import type { Vec } from '../core/hook';
import { DAY, type Clock } from '../zone/clock';
import { DOINGS, doing, type Do } from './doings';
import { Track, type Point, type Ways } from './ways';
import { endless } from '../core/ends';

export interface Spot { at: Point; /** the way they face there */ face: number; /** what they sit on, over the floor (m) */ seat?: number }
export interface Place {
  /** the point of the ways it is at */
  id: string; tags: readonly string[];
  /** behind a door: nobody sees them there */
  inside?: boolean;
  /** where they stand or sit. Behind a door there need be none */
  spots?: readonly Spot[];
  /** whoever has their work along a way goes from here to these, and back */
  round?: readonly string[];
}
export interface Hour {
  /** the hour they set out for it, 0 to 24 */
  from: number; at: string; spot?: number; do: Do;
  /** goes round from there (Place.round), and stands so long at each (s) */
  stands?: number;
}
export interface Resident {
  id: string; seed: number; /** m/s */ pace: number; day: readonly Hour[];
  /** how many minutes of the city early or late they are at most: another each day. 0: like a clock */ late?: number;
}
export interface Where { pos: Vec; facing: number; pace: number; hour: Hour; /** on the way there, not there yet */ onWay: boolean; inside: boolean; seat?: number; /** nothing about it changes before then; a walker's place changes at once (s) */ till: number; /** goes up or down on the way */ climbs: boolean }

const HOUR = DAY / 24, LATE = 6;
interface Part { from: number; to: number; track: Track | null; stand: Spot }
interface Leg { from: number; to: number; hour: Hour; place: Place; way: Track; there: number; round: readonly Part[]; loop: number; rounds: number; spot: Spot }

export class Days {
  private readonly places = new Map<string, Place>();
  constructor(readonly ways: Ways, places: readonly Place[]) { for (const p of places) this.places.set(p.id, p); }
  get all(): readonly Place[] { return [...this.places.values()]; }
  private spot(h: Hour): Spot { const p = this.places.get(h.at)!; return p.spots?.[h.spot ?? 0] ?? { at: this.ways.net.points[h.at], face: 0 }; }
  /** Everybody keeps to the right, some more than others */
  private track(who: Resident, a: Hour, b: Hour): Track { return this.walk(who, a.at, this.spot(a).at, b.at, this.spot(b).at); }
  private walk(who: Resident, idA: string, from: Point, idB: string, to: Point): Track {
    const { points } = this.ways.net;
    const mid = idA === idB ? [] : (this.ways.path(idA, idB) ?? []).map((id) => points[id]), all = [from, ...mid, to];
    return new Track(all.filter((p, i) => !i || Math.hypot(p[0] - all[i - 1][0], p[1] - all[i - 1][1], p[2] - all[i - 1][2]) > 0.01), 0.4 + 1.2 * hash2(who.seed, 71));
  }
  /** where they stop at a point of the way: beside it, not all of them on it, and the same coming as going */
  private beside(who: Resident, p: Point, i: number): Point { const r = Math.min(1.6, p[3] ?? 0), a = hash2(who.seed, 40 + i) * Math.PI * 2; return [p[0] + Math.cos(a) * r, p[1], p[2] + Math.sin(a) * r]; }
  /** when that hour of that day begins for them, in seconds since the city's first midnight */
  private begins(who: Resident, day: number, h: Hour): number { return (day * 24 + h.from) * HOUR + (hash2(who.seed, 900 + day) * 2 - 1) * (who.late ?? LATE) / 60 * HOUR; }

  /** what they are at now, from when until when. Good for as long as it says */
  leg(who: Resident, now: number): Leg {
    const n = who.day.length, today = Math.floor(now / DAY);
    let k = (today + 1) * n + n - 1;
    const when = (i: number): number => this.begins(who, Math.floor(i / n), who.day[((i % n) + n) % n]);
    let turns = 0; while (when(k) > now && ++turns <= 5000) k--; if (turns > 5000) endless('the hour of a resident\'s day', 5000);
    const hour = who.day[((k % n) + n) % n], before = who.day[(((k - 1) % n) + n) % n], place = this.places.get(hour.at)!, from = when(k), to = when(k + 1);
    const way = this.track(who, before, hour), there = from + way.length / who.pace, spot = this.spot(hour), round: Part[] = [];
    let loop = 0;
    if (hour.stands !== undefined && place.round?.length) {
      // (it stops at the points themselves: the places there are other people's)
      const { points } = this.ways.net, all = [{ id: hour.at, at: spot.at }, ...place.round.map((id, i) => ({ id, at: this.beside(who, points[id], i) })), { id: hour.at, at: spot.at }];
      for (let i = 1; i < all.length; i++) {
        const track = this.walk(who, all[i - 1].id, all[i - 1].at, all[i].id, all[i].at), walks = track.length / who.pace, end = track.at[track.at.length - 1], a = track.at[track.at.length - 2] ?? end;
        round.push({ from: loop, to: loop + walks, track, stand: spot }); loop += walks;
        round.push({ from: loop, to: loop + hour.stands, track: null, stand: i === all.length - 1 ? spot : { at: [end.x, end.y, end.z], face: Math.atan2(end.x - a.x, end.z - a.z) } }); loop += hour.stands;
      }
    }
    // (only whole rounds: so they always set out from the place itself)
    return { from, to, hour, place, way, there, round, loop, rounds: loop > 0 ? Math.max(0, Math.floor((to - there) / loop)) : 0, spot };
  }
  /** `leg`: what `leg()` gave for this time */
  at(who: Resident, leg: Leg, now: number): Where {
    const pos: Vec = { x: 0, y: 0, z: 0 }, { hour } = leg, done = now - leg.there;
    const walking = (t: Track, s: number, onWay: boolean): Where => { const facing = t.along(s * who.pace, pos) ?? leg.spot.face; return { pos, facing, pace: who.pace, hour, onWay, inside: false, till: now, climbs: t.steep !== 0 }; };
    const standing = (s: Spot, inside: boolean, till: number): Where => { pos.x = s.at[0]; pos.y = s.at[1]; pos.z = s.at[2]; return { pos, facing: s.face, pace: 0, hour, onWay: false, inside, seat: doing(hour.do).sits ? s.seat : undefined, till, climbs: false }; };
    if (done < 0) return walking(leg.way, now - leg.from, true);
    if (done < leg.rounds * leg.loop) {
      const t = done % leg.loop, p = leg.round.find((x) => t < x.to) ?? leg.round[leg.round.length - 1];
      return p.track ? walking(p.track, t - p.from, false) : standing(p.stand, false, now - t + p.to);
    }
    return standing(leg.spot, !!leg.place.inside, leg.to);
  }
  /** the same, for one who asks once */
  where(who: Resident, clock: Clock): Where { const now = since(clock); return this.at(who, this.leg(who, now), now); }

  /** What cannot be lived like that, in plain words */
  faults(all: readonly Resident[]): string[] {
    const out: string[] = [], taken = new Map<string, { id: string; from: number; to: number }[]>();
    for (const who of all) {
      const say = (s: string): void => { out.push(`${who.id}: ${s}`); }, { day } = who, late = (who.late ?? LATE) / 60;
      if (day.length < 2) { say('a day has two places in it or more'); continue; }
      const lost = day.filter((h) => !this.places.has(h.at) || !this.ways.net.points[h.at]);
      for (const h of lost) say(`there is no place "${h.at}"`);
      for (const h of day) if (!DOINGS[h.do]) say(`nobody knows how to do "${h.do}"`);
      if (lost.length || day.some((h) => !DOINGS[h.do])) continue;
      if (day.some((h, i) => i > 0 && h.from <= day[i - 1].from)) { say('the hours are not in order'); continue; }
      day.forEach((h, i) => {
        const a = day[(i + day.length - 1) % day.length], b = day[(i + 1) % day.length], p = this.places.get(h.at)!, has = p.spots?.length ?? 0;
        if (a.at !== h.at && !this.ways.path(a.at, h.at)) return say(`no way leads from "${a.at}" to "${h.at}"`);
        const free = (((b.from - h.from + 24) % 24) - (i === day.length - 1 ? late * 2 : 0)) * HOUR, walks = this.track(who, a, h).length / who.pace;
        if (walks > free) say(`it is ${Math.round(walks)} s to "${h.at}", and there are ${Math.round(free)}`);
        if (h.stands !== undefined && !p.round?.length) say(`nothing leads round from "${h.at}"`);
        else if (h.stands !== undefined) {
          const lost = p.round!.filter((id) => !this.ways.net.points[id] || !this.ways.path(h.at, id));
          if (lost.length) return say(`the round from "${h.at}" cannot get to "${lost[0]}"`);
          if (!this.leg(who, h.from * HOUR + DAY + (late + 0.02) * HOUR).rounds) say(`no time to go round once from "${h.at}"`);
        }
        if (p.inside) return;
        if ((h.spot ?? 0) >= has) return say(`"${h.at}" has no place number ${h.spot ?? 0}`);
        const key = `${h.at} ${h.spot ?? 0}`, from = h.from - late, to = h.from + ((b.from - h.from + 24) % 24) + late, list = taken.get(key) ?? [];
        for (const x of list) if (x.id !== who.id && [-24, 0, 24].some((d) => from + d < x.to && x.from < to + d)) say(`sits where ${x.id} sits, at "${key}"`);
        list.push({ id: who.id, from, to }); taken.set(key, list);
      });
    }
    return out;
  }
}
/** seconds since the city's first midnight */
export const since = (c: Clock): number => c.day() * DAY + c.hour() * HOUR;
