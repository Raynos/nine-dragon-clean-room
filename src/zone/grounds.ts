// A mission's place once the mission is over: the street is his to walk, its camps fill again, a rare comes by, and there is always a contract.
// What stands where is the place's own (src/one/m3/ground.ts); this keeps it to the save and tells the screen. It draws nothing.
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import type { Den, DenFoe } from '../foes/dens';
import type { Foe } from '../foes/foe';
import type { Mark, Mmo } from '../mmo/state';
import type { Round } from './clock';
import type { Haul } from './haul';
import jobsPart from './parts/jobs';
import { camp, holdCamps } from './street-camps';
import type { Visit } from './visit';

export interface Camp extends Omit<Den, 'wounds' | 'once'> { /** its pin on the map */ mark: Vec; /** one of them is an elite */ elite?: boolean }
export interface Job { /** once for all grounds */ id: string; name: string; text: string; of: number; counts(f: Foe): boolean; /** where to */ at: Vec }
export interface Ground {
  /** where the next mission begins */ missions?: Vec;
  id: string; name: string; levels: readonly [number, number]; camps: readonly Camp[]; jobs: readonly Job[];
  rare?: Round & { level: number; foe: Omit<DenFoe, 'at'>; /** by the names in `at` */ spots: Readonly<Record<string, Vec>> };
}
/** how far from where it stands a rare notices him (m) */
const NOTICES = 7;

export class Grounds {
  private readonly dens: readonly Den[]; private out: { den: string; at: Vec } | null = null; private t = 0; private told = false;
  constructor(readonly ground: Ground, private readonly fight: Fight, private readonly visit: Visit, private readonly haul: Haul, private readonly mmo: Pick<Mmo, 'zone' | 'marks' | 'tasks' | 'note'>, private readonly soon: () => void = () => {}) {
    haul.free = true; this.dens = ground.camps.map((c) => camp({ ...c, level: this.level(c.level, c.elite), unseen: true })); for (const d of this.dens) fight.dens.add(d);
    holdCamps(fight, visit, this.dens, soon); this.rounds(); fight.on((e) => { if (e.type === 'kill') this.fell(e.foe); });
  }
  /** Whoever comes here early finds them no stronger than he is, the hard ones a level above him: the place is open from the first evening on */
  private level(of: number, hard = false): number { return Math.min(of, this.haul.level + (hard ? 1 : 0)); }
  private get save() { return this.visit.file.hero.get(jobsPart); }
  /** the one he has. There is always one: the next is his as soon as the last is done */
  get job(): Job { const { jobs } = this.ground, s = this.save; return jobs.find((j) => j.id === s.on) ?? jobs[s.done % jobs.length]; }
  private takes(): void { const s = this.save, { job } = this; if (s.on === job.id) return; s.on = job.id; s.have = 0; this.mmo.note({ type: 'task', name: job.name, what: 'new' }); this.soon(); }
  private fell(f: Foe): void {
    const { ground: { rare }, visit, save: s, job } = this;
    if (rare && this.out && f.den === this.out.den) { visit.city.takeRare(rare.id); if (!visit.won.rares.includes(rare.id)) visit.won.rares.push(rare.id); this.out = null; this.soon(); }
    if (s.on !== job.id || !job.counts(f)) return; s.have++; this.soon(); if (s.have < job.of) return;
    s.on = null; s.have = 0; s.done++; this.mmo.note({ type: 'task', name: job.name, what: 'done' }); this.haul.gives(visit.earner.errand('side'), `Contract: ${job.name}`);
  }
  /** the rare is there while the city says so. Whoever is fighting it goes on fighting it */
  private rounds(): void {
    const { ground: { id, rare }, fight, visit } = this; if (!rare) return; const spot = visit.city.rare(rare), at = spot === null ? null : rare.spots[spot], den = `${id}.${rare.id}.${spot}`;
    if (this.out && this.out.den !== den && !fight.dens.of(this.out.den).some((f) => f.awake)) { fight.dens.remove(this.out.den); this.out = null; }
    // (one he has beaten leaves its empty den behind: the next one needs the name)
    if (!at || this.out) return; fight.dens.remove(den); this.out = { den, at };
    const box = { min: { x: at.x - NOTICES, y: at.y - 1.5, z: at.z - NOTICES }, max: { x: at.x + NOTICES, y: at.y + 2.5, z: at.z + NOTICES } };
    fight.dens.add({ id: den, name: rare.id, level: this.level(rare.level, true), box, foes: [{ ...rare.foe, at }], once: true });
  }
  tick(dt: number): void {
    const { ground, fight, visit, mmo } = this; if (!this.told) { this.told = true; mmo.zone = ground.name; mmo.note({ type: 'zone', name: ground.name, levels: [this.level(Math.min(...ground.camps.map((c) => c.level))), this.level(ground.levels[1], true)] }); }
    if (!fight.fighting) this.takes(); if ((this.t -= dt) > 0) return; this.t = 0.25; this.rounds(); for (const [i, c] of ground.camps.entries()) if (!fight.dens.of(c.id).length) this.dens[i].level = this.level(c.level, c.elite);
    const { job, save } = this, marks: Mark[] = ground.camps.map((c) => { const back = visit.city.campBack(c.id, c.respawn); return { id: c.id, kind: c.elite ? 'elite' : 'camp', at: c.mark, name: c.name, level: this.level(c.level, c.elite), ...(back > 0 ? { back } : {}) }; });
    if (this.out) marks.push({ id: this.out.den, kind: 'rare', at: this.out.at, level: this.level(ground.rare!.level, true), rim: true });
    mmo.marks = [...marks, ...mmo.marks.filter((m) => m.kind === 'loot')];
    mmo.tasks = save.on ? [{ id: job.id, kind: 'contract', name: job.name, lines: [{ text: job.text, have: save.have, of: job.of }], at: job.at }] : [];
  }
}
