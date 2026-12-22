// The lessons one after another, on practice ground, with nothing of it drawn here. Each goes the way the story gives it: its
// boss does it to him; beaten, he has taught it; the very next thing in his way asks for it; and then it answers one blow of
// Zhen's. No words but the lesson's name, once.
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import type { Solid } from '../../core/place';
import type { Foe } from '../../foes/foe';
import { M } from '../../metrics';
import type { Moves } from '../moves';
import type { School } from '../school';
import { quits } from '../../foes/mind';
import { zhen, type Cut } from '../zhen';
import { CREW, HEADS, TAKERS } from './heads';
import { ASKERS, TEACHERS, type Person } from './people';

export const FIRST = ['slide', 'stop', 'listen', 'inch', 'wrap', 'false-cut'] as const;
export const LAST = ['break', 'turn', 'change', 'pull', 'drop', 'draw'] as const;
/** the ones that can be played */
export const OPEN: readonly string[] = [...FIRST, ...LAST];
/** the second forms and the finishers: a head, and whoever asks for it. Zhen has no part in these */
export const FORMS: readonly string[] = ['yoke', 'rise', 'short', 'snuff', 'toss', 'joint', 'half-step', 'wedge', 'swerve', 'relay', 'stoop'];
/** the blow of hers that each answers */
export const ANSWERS: Record<string, Cut> = { slide: 'shoulder', stop: 'long', listen: 'robe', inch: 'turning', wrap: 'cut', 'false-cut': 'cut', break: 'cut', turn: 'cut', change: 'long', pull: 'long', drop: 'long', draw: 'turning' };
export type Part = 'boss' | 'next' | 'zhen';
export const PARTS: readonly Part[] = ['boss', 'next', 'zhen'];

const block = (x: number, y: number, z: number, hx: number, hy: number, hz: number, tone: Solid['tone'] = 'wall'): Solid => ({ tone, x, y, z, hx, hy, hz });
/** how high the gate hangs (m), and the strip nobody stands on */
export const GATE = 0.95, STRIP = { x: 80, z: 0, hx: 5, hz: 0.5 };
export const LEDGE = 3.6, TOWER = 9;
export const COURSE: Solid[] = [
  block(0, -0.5, 0, 14, 0.5, 14, 'floor'),
  ...[-1, 1].flatMap((s) => [block(s * 14.5, 1.6, 0, 0.5, 1.6, 15), block(0, 1.6, s * 14.5, 14, 1.6, 0.5)]),
  // the gate: a passage four metres wide, and across it a wall that ends at his knees
  block(40, -0.5, 0, 3, 0.5, 11, 'floor'), ...[-1, 1].map((s) => block(40 + s * 2.5, 1.6, 0, 0.5, 1.6, 11)), block(40, 1.6, 11.5, 3, 1.6, 0.5), block(40, 1.6, -11.5, 3, 1.6, 0.5), block(40, GATE + 1.15, 0, 2, 1.15, 0.45),
  // the plank, over nothing
  block(-40, -0.5, 9, 3, 0.5, 4, 'floor'), block(-40, -0.5, -9, 3, 0.5, 4, 'floor'), block(-40, -0.2, 0, 0.9, 0.2, 5, 'floor'),
  // the ledge, and the yard under it
  block(120, -0.5, 0, 6, 0.5, 8, 'floor'), block(120, LEDGE / 2, 6, 6, LEDGE / 2, 2, 'floor'), ...[-1, 1].map((s) => block(120 + s * 6.5, 2.6, 0, 0.5, 2.6, 9)), block(120, 2.6, 8.5, 6, 2.6, 0.5), block(120, 2.6, -8.5, 6, 2.6, 0.5),
  // the tower, nothing at all, and the roof across from it
  block(168, TOWER / 2, 10, 4, TOWER / 2, 3, 'floor'), block(168, -0.5, -6, 5, 0.5, 5, 'floor'),
  // the live strip
  block(80, -0.5, 0, 5, 0.5, 8, 'floor'), ...[-1, 1].map((s) => block(80 + s * 5.5, 1.6, 0, 0.5, 1.6, 9)), block(80, 1.6, 8.5, 5, 1.6, 0.5), block(80, 1.6, -8.5, 5, 1.6, 0.5),
];
export const BOUNDS = { min: { x: -44, y: -1, z: -15 }, max: { x: 174, y: 12, z: 15 } };
/** where he begins and where they stand, when the next thing is not on the open floor */
const PLACES: Partial<Record<string, { from: Vec; them: Vec }>> = {
  slide: { from: { x: 40, y: 0, z: 4.5 }, them: { x: 40, y: 0, z: -4.6 } },
  stop: { from: { x: -40, y: 0, z: 6.5 }, them: { x: -40, y: 0, z: -1 } },
  inch: { from: { x: 80, y: 0, z: 4 }, them: { x: 80, y: 0, z: -1.2 } },
  // (with the wall at his back)
  wedge: { from: { x: 0, y: 0, z: -8.5 }, them: { x: 0, y: 0, z: -13.2 } },
  // (both of them in one picture: nobody throws from outside it, and then there is nothing to catch)
  toss: { from: { x: 0, y: 0, z: 4 }, them: { x: 1.4, y: 0, z: -0.5 } },
  relay: { from: { x: -3.5, y: 0, z: 3 }, them: { x: -3.5, y: 0, z: -1 } },
  snuff: { from: { x: 0, y: 0, z: 4 }, them: { x: 0, y: 0, z: -1.5 } },
  stoop: { from: { x: 168, y: TOWER, z: 11 }, them: { x: 168, y: 0, z: -5 } },
  // (from a ledge over his head)
  drop: { from: { x: 120, y: LEDGE, z: 5 }, them: { x: 120, y: 0, z: 0 } },
};
export type CourseEvent = { type: 'part'; lesson: string; part: Part } | { type: 'learned'; lesson: string } | { type: 'again' } | { type: 'over' };

export class Course {
  at = 0; part: Part = 'boss'; foe: Foe | null = null;
  /** everybody who has to be beaten in this part, `foe` first */
  them: Foe[] = [];
  /** seconds in this part; seconds since it was won */
  t = 0; private won = 0; done = false;
  private readonly ears: ((e: CourseEvent) => void)[] = [];
  constructor(readonly fight: Fight, readonly m: Moves, readonly school: School, readonly lessons: readonly string[] = FIRST) {
    fight.on((e) => {
      if (e.type === 'hit' && this.part === 'zhen' && e.hit.foe === this.foe && !e.hit.blocked && e.hit.amount > 0) this.hits++;
      if (e.type === 'hurt') this.hurts++;
    });
  }
  on(f: (e: CourseEvent) => void): void { this.ears.push(f); }
  private emit(e: CourseEvent): void { for (const f of this.ears) f(e); }
  get lesson(): string { return this.lessons[this.at]; }
  /** the lamps are out: she who hears him is met in the dark, and so is whoever comes after her */
  get dark(): boolean { return this.lesson === 'listen' && this.part !== 'zhen'; }
  /** round the live strip there is a fitter, and round Foreman Wu too */
  get strip(): boolean { return this.lesson === 'inch' && this.part === 'next'; }

  go(at: number, part: Part): void {
    const { fight, m } = this;
    this.at = at; this.part = part; this.t = this.won = this.hits = this.hurts = 0; this.done = false;
    for (const f of [...fight.foes]) fight.remove(f);
    fight.director.clear(); fight.shots.clear();
    const id = this.lesson, place = part === 'next' ? PLACES[id] : undefined, from = place?.from ?? (part === 'zhen' && id === 'drop' ? { x: 120, y: LEDGE, z: 5 } : { x: 0, y: 0, z: 4 }), them = place?.them ?? (part === 'zhen' && id === 'drop' ? { x: 120, y: 0, z: 0 } : { x: 0, y: 0, z: -1.5 });
    fight.hero.teleport({ x: from.x, y: from.y + M.bodySkin, z: from.z }, Math.PI);
    Object.assign(fight.heroGround, fight.hero.pos);
    const f = fight.fighter;
    if (!f.alive) f.revive(); f.hp = f.maxHp; f.act = null; fight.hero.stamina = M.staminaMax; m.bound = 0;
    const kind = part === 'boss' ? (TEACHERS[id] ?? HEADS[id])(m) : part === 'next' ? (ASKERS[id] ?? TAKERS[id])(m) : zhen([ANSWERS[id]], id === 'draw');
    this.foe = fight.spawn('cleaver_boy', f.level, { x: them.x, y: them.y, z: them.z }, { own: kind, facing: id === 'snuff' && part === 'next' ? Math.PI : 0 });
    this.them = [this.foe]; this.woke = 0;
    for (const c of part === 'next' ? CREW[id] ?? [] : []) { const o = fight.spawn('cleaver_boy', f.level, c.at, { own: c.kind(m), facing: c.facing ?? 0 }); if (!this.asleep) o.wake(); if (!c.free) this.them.push(o); }
    if (!this.asleep) this.foe.wake();
    this.emit({ type: 'part', lesson: id, part });
  }
  /** the ones in this part have not seen him, and must not */
  get asleep(): boolean { return this.lesson === 'snuff' && this.part === 'next'; }
  private woke = 0;
  private next(): void {
    if (this.part === 'boss' || this.part === 'next' && !FORMS.includes(this.lesson)) return this.go(this.at, PARTS[PARTS.indexOf(this.part) + 1]);
    if (this.at + 1 < this.lessons.length) return this.go(this.at + 1, 'boss');
    this.done = true; this.emit({ type: 'over' });
  }
  /** once a tick, after the fight's own */
  tick(): void {
    const { fight, foe } = this, h = fight.hero, f = fight.fighter;
    if (this.done || !foe) return;
    this.t += M.tick;
    if (!f.alive || h.pos.y < -3) { if (h.pos.y < -3 || f.down && (this.won -= M.tick) < -1.2) { this.emit({ type: 'again' }); this.go(this.at, this.part); } return; }
    // (the strip bites whoever stands on it, and throws him off the way he came)
    if (this.strip && h.grounded && Math.abs(h.pos.z - STRIP.z) < STRIP.hz && Math.abs(h.pos.x - STRIP.x) < STRIP.hx && !f.safe) { f.act = null; f.hp = Math.max(1, f.hp - f.maxHp * 0.08); h.toss(3); h.vel.z = 6; this.bitten++; }
    const beaten = this.part === 'zhen' ? this.answered() : this.them.every((f) => f.yielded || !f.alive) || this.lesson === 'relay' && this.part === 'next' && this.them.some((f) => f.yielded);
    // (one of them is awake: he shouts, and that was that)
    if (this.asleep && !beaten && this.them.some((f) => f.awake) && (this.woke += M.tick) > 1.4) { this.emit({ type: 'again' }); return this.go(this.at, this.part); }
    this.below = !beaten && (this.lesson === 'drop' && this.part !== 'boss' || this.lesson === 'stoop' && this.part === 'next') && h.grounded && h.pos.y < LEDGE / 2 ? this.below + M.tick : 0;
    if (this.below > 3) { this.below = 0; this.emit({ type: 'again' }); return this.go(this.at, this.part); }
    if (!beaten) return;
    if (this.won <= 0 && this.part === 'next') for (const f of this.them) quits(f); // (one of the two on watch is enough)
    if (this.won <= 0 && this.part === 'boss') { this.learn(this.lesson); this.emit({ type: 'learned', lesson: this.lesson }); }
    if ((this.won += M.tick) > 1.6) this.next();
  }
  /** a second form comes with the lesson it stands in for, and goes in its place */
  learn(id: string): void {
    const f = this.school.book.forms.find((x) => x.id === id);
    if (!f) { this.school.teach(id); return; }
    if (f.of) this.school.teach(f.of);
    this.school.head(f.head);
    if (f.of) this.school.wear(f.of, id);
  }
  /** times the strip threw him off */
  bitten = 0;
  /** cuts of his that got past her sword in this part, and blows he took */
  hits = 0; hurts = 0;
  /** how much of whoever it is there is left, 0 to 1 */
  get left(): number { const p = this.foe?.mind as unknown as Partial<Person> | null; return this.part === 'zhen' ? 1 - Math.min(this.needs, this.hits) / this.needs : p?.left ?? 0; }
  /** twice he has cut her: her blow was answered. Once is enough of a fall: there is only one ledge */
  private get needs(): number { return this.lesson === 'drop' ? 1 : 2; }
  private answered(): boolean { return this.hits >= this.needs; }
  /** how long he has stood under the ledge with nothing done (s): he is put back on it */
  private below = 0;
}
