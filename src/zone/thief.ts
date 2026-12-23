// A thief with somebody's bag, in whichever open district he is in: a crash, everybody near turns round, and he runs, over the ways that the people there walk
// (flight.ts), always away from the hero. He is quicker than a run and slower than a sprint; cornered, he doubles back past him. Whoever lets him go loses
// nothing. The street over the long bridge has a thief of its own (open/trouble.ts), whose words these are.
import type { Vec } from '../core/hook';
import { Standing } from '../one/standing';
import { partsOf } from '../yard/parts';
import { whose } from './city/district';
import { between, FLIGHT, flees, hides, netOf, roomFrom, type Net } from './flight';
import type { Zone } from './open';
import { passer, type TroubleAt } from './open/trouble';
import { street, type People } from './people';

const files = import.meta.glob<People>('../districts/*/people.ts', { import: 'people' });
/** m/s (the hero runs 6.3 and sprints 9.6): at first, after `tires` s, and for `dart` s when he slips by; s that he is about */
export const THIEF = { pace: 8.4, tires: 7, tired: 7.2, slips: 10.5, dart: 1.4, about: 40, /** m from which he slips by, not in the first s; so often, and once more where there is little room (m of way) */ near: 3.6, first: 2, room: 150, /** s that people look after him */ turns: 2.6,
  /** s for his head and for a place where he can come unseen; m: this near he is caught; he comes out so far away, best at `best`; and has got away at `lost` */ waits: 40, reach: 2.4, far: 11, most: 34, best: 16, lost: 55, floor: 2.5, /** no gang so near to his ways */ gang: 7, /** less way than this is none (m) */ least: 30,
  /** where walls or stalls stand so near on both sides (m) he is hardly seen */ tight: 1.3, /** s that he is drawn under the floor first */ warm: 1.5, /** points looked at in a tick */ looks: 30, /** s between two thoughts */ thinks: 0.5 } as const;

/** a street that has a thief of its own already, and whether that place is in it */
export const inStreet = ({ from: w = { x: 0, z: 0, yaw: 0 }, ends: [a, b], half }: Pick<TroubleAt, 'from' | 'ends' | 'half'>, p: Vec): boolean => { const s = Math.sin(w.yaw), c = Math.cos(w.yaw), x = p.x - w.x, z = p.z - w.z, on = x * s + z * c; return Math.abs(x * c - z * s) < half + 14 && on > a - 14 && on < b + 14; };

/** Where he comes out: nobody sees him yet, but he would be in the picture a few steps on. -1: nowhere here */
export function comesOut(net: Net, hero: Vec, seen: (p: Vec) => boolean): number {
  const fits = net.at.map((p, n) => ({ n, d: between(p, hero), y: Math.abs(p.y - hero.y) })).filter(({ n, d, y }) => d > THIEF.far && d < THIEF.most && y < THIEF.floor && !seen(net.at[n]!))
    .map(({ n, d }) => ({ n, cost: Math.abs(d - THIEF.best) + (net.at.some((q) => between(q, net.at[n]!) < 6 && seen(q)) ? 0 : 15) + (net.to[n]!.some((t) => t.dear > 1) ? 6 : 0) })).sort((a, b) => a.cost - b.cost);
  return fits.find(({ n }) => roomFrom(net, n) >= THIEF.least)?.n ?? -1;
}

/** once a tick, until it says that it is over; `end`: at once */
export class Thief {
  private net: Net | null = null; private who: Standing | null = null; private line: Vec[] = []; private goal = -1; private runs = false; private over = false; private caught = false; private open = false;
  private wait: number = THIEF.waits; private left: number = THIEF.about; private warm = 0; private looked = 0; private think = 0; private dart = 0; private darts = 1; private rest = 0;
  constructor(private readonly o: Zone, seed: number) {
    const { pos } = o.game.hero, card = whose(pos, null), get = card && files[`../districts/${card.id}/people.ts`], role = passer(1500 + seed % 40, [0.11, 0.06, 0.05], 17 + seed % 9), bag = { ...role, outfit: { ...role.outfit, satchel: [0.32, 0.13, 0.07] as [number, number, number] } };
    void Promise.all([get?.(), partsOf(bag)]).then(([p, parts]) => {
      if (this.over) return; const { phys } = o.fight.place, foes = o.fight.foes.filter((f) => f.alive).map((f) => ({ ...f.pos }));
      const clear = (a: Vec, b: Vec): boolean => { const m = Math.hypot(b.x - a.x, b.z - a.z); return m < 0.05 || !phys.cast(a.x, a.y + 0.7, a.z, (b.x - a.x) / m, 0, (b.z - a.z) / m, m); };
      this.net = netOf(p ? [...p.rounds.map((r) => r.along), ...(p.crowd?.places.filter((x) => x.does === 'walks').map((x) => x.along) ?? [])] : [], clear, (q) => !foes.some((f) => between(q, f) < THIEF.gang));
      // (drawn under the floor until he comes: a body that is first drawn when it is needed comes late)
      const s = this.who = new Standing(o.game.scene, bag, { ...pos, facing: 0 }, parts ? { parts } : {}); s.hide(true); o.game.light.edge?.on(s.body.group); o.game.extras.add(s);
    }).catch((e: unknown) => { console.warn('no thief comes:', e); this.over = true; });
  }
  /** a few points in a tick: where he would run behind the stalls */
  private looks(net: Net): boolean {
    const { phys } = this.o.fight.place;
    for (const end = Math.min(net.at.length, this.looked + THIEF.looks); this.looked < end; this.looked++) for (const t of net.to[this.looked]!) {
      const p = net.at[this.looked]!, q = net.at[t.n]!, l = Math.hypot(q.x - p.x, q.z - p.z) || 1, x = (q.z - p.z) / l, z = -(q.x - p.x) / l;
      if (phys.cast(p.x, p.y + 0.7, p.z, x, 0, z, THIEF.tight) && phys.cast(p.x, p.y + 0.7, p.z, -x, 0, -z, THIEF.tight)) t.dear = FLIGHT.dear;
    }
    return this.looked >= net.at.length;
  }
  private comes(net: Net, who: Standing): boolean {
    const { o } = this, { pos } = o.game.hero; if (!o.calm) return false; const n = comesOut(net, pos, (p) => o.fight.seesAt(p)); if (n < 0) return false; const at = net.at[n]!;
    this.runs = true; if (roomFrom(net, n) < THIEF.room) this.darts++; who.hide(false); who.put(at.x, at.z, 0); who.pos.y = at.y; this.thinks(net, who);
    o.marks([{ id: 'thief', kind: 'goal', at: who.pos, name: 'Stop, thief', rim: true }]); o.tasks([{ id: 'thief', kind: 'event', name: 'Stop, thief', lines: [{ text: 'Catch him' }], at: who.pos }]); o.mmo.note({ type: 'say', text: 'Stop, thief' });
    street.runs = { pos: who.pos, vel: who.st.vel }; street.turns?.(who.pos, THIEF.turns); o.game.sound('stall', { ...at }); this.offers(true); return true;
  }
  /** (not while he slips by: nobody has him then) */
  private offers(on: boolean): void { if (on === this.open) return; this.open = on; this.o.offers(on ? [{ id: 'stop-him', at: this.who!.pos, reach: THIEF.reach, word: 'Stop him', always: true, press: () => { this.done(true); } }] : []); }
  private get pace(): number { return this.caught ? 1.5 : this.dart > 0 ? THIEF.slips : THIEF.about - this.left < THIEF.tires ? THIEF.pace : THIEF.tired; }
  private thinks(net: Net, who: Standing, past = false): void {
    let at = 0, least = Infinity; net.at.forEach((p, i) => { const d = between(p, who.pos); if (d < least) { least = d; at = i; } });
    // (got away, or let go with a word: round the next corner, and not to and fro before his eyes)
    const { hero } = this.o.game, off = this.caught || this.left <= 0 ? hides(net, at, (p) => between(p, hero.pos) < THIEF.far + 1 || this.o.fight.seesAt(p)) : [], line = off.length ? off : flees(net, at, hero.pos, past ? -1 : this.goal, past); this.goal = line.at(-1) ?? -1; this.line = line.map((n) => net.at[n]!); this.think = past ? THIEF.dart : THIEF.thinks;
  }
  private done(won: boolean): void {
    const { o, who } = this; o.marks([]); o.tasks([]); this.offers(false); street.runs = null; if (!won || !who) return;
    this.caught = true; this.rest = 3; this.dart = 0; this.line = []; const h = o.game.hero.pos; who.put(who.pos.x, who.pos.z, Math.atan2(h.x - who.pos.x, h.z - who.pos.z)); street.turns?.(who.pos, THIEF.turns); o.haul.gives(o.visit.earner.errand('event'), 'Stop, thief', 'thief'); o.soon();
  }
  /** 'none': he found no way to run, so nothing has happened */
  tick(dt: number): boolean | 'none' {
    const { who, net, o } = this; if (this.over) return this.runs ? false : 'none';
    if (!this.runs || !who || !net) { if (who && net) { this.warm += dt; if (this.looks(net) && this.warm > THIEF.warm && this.comes(net, who)) return true; } if ((this.wait -= dt) <= 0) this.end(); return this.over ? 'none' : true; }
    const hero = o.game.hero.pos, far = between(who.pos, hero), was = this.left; this.left -= dt; if (!this.caught && was > 0 && (this.left <= 0 || far > THIEF.lost)) { this.left = 0; this.done(false); }
    if ((this.caught || this.left <= 0) && this.rest <= 0 && far > THIEF.far && !o.fight.seesAt(who.pos)) { this.end(); return false; }
    if (this.rest > 0) this.rest -= dt; else {
      if (this.dart > 0 && (this.dart -= dt) <= 0 && this.left > 0) this.offers(true);
      if (!this.caught && this.darts > 0 && far < THIEF.near && THIEF.about - this.left > THIEF.first) { this.darts--; this.dart = THIEF.dart; this.offers(false); this.thinks(net, who, true); } else if ((this.think -= dt) <= 0) this.thinks(net, who);
      this.moves(who, dt);
    }
    who.tick(dt);
    // (past him, and not through him)
    if (!this.caught && far < 0.95 && far > 0.01 && Math.abs(who.pos.y - hero.y) < 1.5) { const k = (0.95 - far) / far; who.pos.x += (who.pos.x - hero.x) * k; who.pos.z += (who.pos.z - hero.z) * k; }
    return true;
  }
  /** to the next point; as long as it goes straight on, the points between are passed over, for he would halt at each */
  private moves(who: Standing, dt: number): void {
    const { line } = this, { pos } = who; while (line.length > 1 && (Math.hypot(line[0]!.x - pos.x, line[0]!.z - pos.z) < 0.4 || between(pos, line[0]!) + between(line[0]!, line[1]!) - between(pos, line[1]!) < 0.004)) line.shift();
    const to = line[0], d = to ? Math.hypot(to.x - pos.x, to.z - pos.z) : 0;
    if (!to || d < 0.05) { if (!who.walking) { const h = this.o.game.hero.pos; if (!this.caught) who.put(pos.x, pos.z, Math.atan2(h.x - pos.x, h.z - pos.z)); } return; }
    who.goes(to.x, to.z, Math.atan2(to.x - pos.x, to.z - pos.z), this.pace); pos.y += (to.y - pos.y) * Math.min(1, this.pace * dt / d);
  }
  end(): void { if (this.over) return; this.over = true; const { o, who } = this; if (!this.caught && this.runs) this.done(false); if (who) { o.game.extras.delete(who); who.stop(); } }
}
