// Something to be carried from one free place to another and back, against the clock. No fight, nobody speaks: a contract with one line, a parcel on his
// back, and the way there and back learnt. Which there are, and where, stands in the districts' errands.json: this knows no place by name.
import type * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import type { Shape } from '../../look/parts/shape';
import { dyed, plain } from '../../look/things/make';
import type { Part, Running, Zone } from '../open';
import errandPart, { type Errand } from '../parts/errand';
import { errand as payOf } from '../pay';
import { Props } from '../stories/props';

/** an end of the way: the place, a spot or a point of it, where the parcel stands from there (m), and the word on the button */
interface End { place: string; from: string | Vec; stands: readonly [number, number, number]; word: string }
export interface Way { id: string; name: string; /** the task on the way there, and on the way back */ text: string; back: string; /** when it is too late */ late: string; /** s to get there in time: later it is half the pay */ secs: number; /** from this level on, and up to this one */ levels: readonly [number, number]; take: End; give: End; /** the button at the end */ ends: string }
const WAYS = Object.values(import.meta.glob<readonly Way[]>('../../../districts/*/errands.json', { eager: true, import: 'default' })).flat();
/** s until the same one is to be had again */
export const AGAIN = 600;
const clock = (s: number): string => `${Math.floor(Math.ceil(s) / 60)}:${String(Math.ceil(s) % 60).padStart(2, '0')}`;

/** a pot in a quilted warmer, tied up in a red cloth, its lower middle at the origin */
export function parcel(s: Shape): void {
  const red = dyed([0.34, 0.035, 0.026], { grime: 0.2 }), dark = dyed([0.2, 0.02, 0.018], { grime: 0.2 }), brass = plain([0.5, 0.33, 0.12]);
  s.box([-0.14, 0, -0.12], [0.14, 0.24, 0.12], red, { bevel: 0.06 }); s.box([-0.1, 0.22, -0.085], [0.1, 0.28, 0.085], red, { bevel: 0.03 });
  s.box([-0.145, 0.1, -0.02], [0.145, 0.13, 0.125], dark, { bevel: 0.01 }); s.tube([[-0.09, 0.27, 0], [-0.03, 0.34, 0.01], [0.03, 0.34, -0.01], [0.09, 0.27, 0]], 0.016, dark); s.box([-0.03, 0.27, -0.025], [0.03, 0.32, 0.025], dark, { bevel: 0.012 });
  s.box([-0.012, 0.31, -0.012], [0.012, 0.36, 0.012], brass, { bevel: 0.004 });
}

export class Runs implements Running {
  private readonly s: Errand; private readonly props: Props; private readonly thing: THREE.Group; private shown = ''; /** what he followed before he took it */ private before: string | null = null;
  constructor(private readonly o: Zone, private readonly ways: readonly Way[]) {
    this.s = o.visit.file.hero.get(errandPart); this.props = new Props(o.game); this.thing = this.props.add(parcel); if (this.s.id) o.mmo.job ??= this.s.id;
  }
  ready(): Promise<void> { return this.props.readies(); }
  private get now(): Way | null { return this.ways.find((w) => w.id === this.s.id) ?? null; }
  private at(e: End): Vec | null { return e.place !== this.o.place ? null : typeof e.from === 'string' ? this.o.ground.spots?.[e.from]?.at ?? null : e.from; }
  /** the way out that leads to where the other end is, for the arrow on the map */
  private toward(e: End): Vec | null { const at = this.at(e); if (at) return at; const { ways = [], spots } = this.o.ground, out = ways.find((w) => w.to === e.place)?.from; return typeof out === 'string' ? spots?.[out]?.at ?? null : out ?? null; }
  private free(w: Way): boolean { const { o, s } = this, { level } = o.visit.earner.person; return !s.id && level >= w.levels[0] && level <= w.levels[1] && (s.next[w.id] ?? 0) <= o.clock.now; }
  private takes(w: Way): void { const { o, s } = this; Object.assign(s, { id: w.id, step: 'go', until: o.clock.now + w.secs, late: false }); /* (the arrow leads there at once: with 30 s to go it went on pointing at the main quest, 890 m away) */ this.before = o.mmo.job; o.mmo.job = w.id; o.game.sound('cloth', o.game.hero.pos); o.mmo.note({ type: 'task', name: w.name, what: 'new' }); o.soon(); }
  private gives(w: Way): void { const { o, s } = this; s.late ||= o.clock.now > s.until; s.step = 'back'; o.game.sound('cloth', o.game.hero.pos); o.soon(); }
  private ends(w: Way): void {
    const { o, s } = this, all = payOf('side', o.visit.earner.person.level), half = s.late ? 0.5 : 1; s.next[w.id] = o.clock.now + AGAIN; s.id = null; if (o.mmo.job === w.id) o.mmo.job = this.before;
    o.haul.gives(o.visit.earner.take({ xp: Math.round(all.xp * half), coins: Math.round(all.coins * half) }), w.name); o.mmo.note({ type: 'task', name: w.name, what: 'done' }); o.soon();
  }
  tick(): void {
    const { o, s } = this, w = this.now, left = w && s.step === 'go' ? Math.max(0, s.until - o.clock.now) : 0;
    // (he sees each second go, and nothing is told anew in between)
    const key = `${o.place}|${s.id}|${s.step}|${Math.ceil(left)}|${o.visit.earner.person.level}|${this.ways.map((x) => this.free(x)).join()}`; if (key === this.shown) return; this.shown = key;
    if (!w) {
      const here = this.ways.filter((x) => this.free(x)).flatMap((x) => { const at = this.at(x.take); return at ? [{ x, at }] : []; });
      o.marks(here.map(({ x, at }) => ({ id: x.id, kind: 'giver' as const, quest: 'new' as const, at, name: x.name }))); o.offers(here.map(({ x, at }) => ({ id: x.id, at, reach: 1.3, word: x.take.word, press: () => this.takes(x) }))); o.tasks([]); return;
    }
    const go = s.step === 'go', to = go ? w.give : w.take, at = this.at(to), mark = at ?? this.toward(to);
    o.marks(mark ? [{ id: w.id, kind: 'goal', at: mark, name: w.name, rim: true }] : []); o.offers(at ? [{ id: w.id, at, reach: 1.8, word: go ? w.give.word : w.ends, press: () => (go ? this.gives(w) : this.ends(w)) }] : []);
    const pays = payOf('side', o.visit.earner.person.level), half = s.late || (go && !left) ? 0.5 : 1;
    o.tasks([{ id: w.id, kind: 'contract', name: w.name, lines: [{ text: go ? (left ? `${w.text}: ${clock(left)}` : w.late) : w.back }], at: mark, pays: { xp: Math.round(pays.xp * half), coins: Math.round(pays.coins * half) } }]);
  }
  draw(): void {
    const { o, thing, props } = this, w = this.now, here = this.ways.find((x) => this.free(x) && this.at(x.take)), rests = (e: End): void => { const at = this.at(e)!; if (thing.parent !== props.group) props.group.add(thing); thing.position.set(at.x + e.stands[0], at.y + e.stands[1], at.z + e.stands[2]); thing.rotation.set(0, 0.3, 0); };
    if (!w) { thing.visible = !!here; if (here) rests(here.take); return; }
    // (the full one on the way there, the empty one on the way back: he has it on his back both times)
    const back = o.game.him?.sockets?.back; thing.visible = !!back && !o.game.hero.how; if (back && thing.parent !== back) { back.add(thing); thing.position.set(0, -0.2, -0.1); thing.rotation.set(0, Math.PI, 0); }
  }
  end(): void { if (this.thing.parent !== this.props.group) this.props.group.add(this.thing); this.props.stop(); }
}
export default {
  id: 'errand',
  async begin(o) { const ways = WAYS.filter((w) => [w.take.place, w.give.place].includes(o.place)); if (!ways.length) return; const r = new Runs(o, ways); await r.ready(); return r; },
} satisfies Part;
