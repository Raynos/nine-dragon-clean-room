// An arena. Waves of the ordinary kinds, each a little worse, and a purse that grows with them. Between two waves he may
// take it and go; if he falls, some of it is gone and nothing else. Closing the page is walking out: he has the purse.
// Which arenas there are is data (story/arenas/), and who comes is worked out from story/foes.json and the city's day.
import kinds from '../../story/foes.json';
import guesses from '../../story/guesses.json';
import type { Fight } from '../combat/fight';
import type { Vec } from '../core/hook';
import { Rng } from '../core/rng';
import { fieldOf } from '../foes/field';
import type { Foe } from '../foes/foe';
import { OWN, send } from '../foes/kinds';
import type { Clock } from '../zone/clock';
import type { Earner } from '../zone/earn';
import type { Arenas } from '../zone/parts/arena';
import { foePay, MAX_LEVEL } from '../zone/pay';

export interface ArenaData { id: string; name: string; /** the families that fight here */ who: readonly string[] }
const files = import.meta.glob<ArenaData>('../../story/arenas/*.json', { eager: true, import: 'default' });
export const ARENAS: ReadonlyMap<string, ArenaData> = new Map(Object.values(files).map((a) => [a.id, a]));

interface KindData { family: string; levels: readonly (readonly number[])[]; /** in one fight */ most?: number; /** he fights from a ledge */ ledge?: boolean }
const KIND = kinds as unknown as Readonly<Record<string, KindData>>;
const { foe: PART, more: MORE, fall: FALL, heals: HEALS, breath: BREATH, waves: WAVES, entry: ENTRY } = guesses.arena;
export { WAVES, FALL, ENTRY };
/** kinds in one fight, and foes in one */
const KINDS_AT_ONCE = 4, FOES_AT_ONCE = 7;

/** who can come at that level: of those families, met there, and made */
const able = (a: ArenaData, level: number): string[] => Object.keys(KIND).filter((id) => a.who.includes(KIND[id].family) && OWN[id] && level >= OWN[id].levels[0] && level <= OWN[id].levels[1]);
/** Wave n, from 0, for foes of that level. The same all day, for everybody, so it can be learnt and talked about */
export function waveOf(a: ArenaData, n: number, level: number, day: number): string[] {
  const rng = new Rng(`${a.id}/${day}/${n}`), all = able(a, level);
  rng.next();
  // (there is always somebody who comes on foot in any number: the wave is built round him)
  const plain = all.filter((id) => !KIND[id].most), base = rng.pick(plain), size = Math.min(FOES_AT_ONCE, 2 + Math.floor((n + 1) * 0.75));
  const others = rng.shuffle(all.filter((id) => id !== base)).slice(0, Math.min(KINDS_AT_ONCE - 1, 1 + (n >> 1))), out: string[] = [base];
  while (out.length < size) {
    const fits = others.filter((id) => out.filter((x) => x === id).length < Math.min(KIND[id].most ?? Infinity, 2));
    out.push(fits.length && out.length * 2 > size - 1 ? rng.pick(fits) : out.length === 1 && fits.length ? rng.pick(fits) : base);
  }
  return out;
}
/** the later waves are over his level: one for every five */
export const levelOf = (n: number, hero: number): number => Math.min(MAX_LEVEL, hero + Math.floor(n / WAVES));

/** the floor of one, where it stands */
export interface Floor { /** where he begins, and is set down after a fall */ home: Vec; /** where they come in */ doors: readonly Vec[] }
export type BoutEnd = { how: 'won' | 'left' | 'fell'; waves: number; xp: number; coins: number; best: boolean };
/** its men belong to it and to no camp of the street: only they are waited for and taken away, and they pay nothing by themselves, for the purse does */
export const DEN = 'arena';
const up = (f: Foe): boolean => f.den === DEN && f.alive && !f.yielded && !f.gone;

export class Bout {
  /** waves he has beaten; the next is this one, from 0 */
  wave = 0;
  state: 'breath' | 'fight' | 'over' = 'breath';
  /** seconds in it */
  t = 0;
  end: BoutEnd | null = null;
  constructor(readonly data: ArenaData, private readonly fight: Fight, private readonly floor: Floor, private readonly saved: Arenas, private readonly earner: Earner, private readonly clock: Clock, private readonly day = clock.day()) {
    settle(saved, earner);
  }
  get purse(): { xp: number; coins: number } { return this.saved.purse ?? { xp: 0, coins: 0 }; }
  get breath(): number { return this.state === 'breath' ? Math.max(0, BREATH - this.t) : 0; }
  /** who comes next, or is here */
  get next(): string[] { return waveOf(this.data, this.wave, levelOf(this.wave, this.earner.person.level), this.day); }
  get left(): number { return this.fight.foes.filter(up).length; }

  /** once a tick, after the fight's own */
  tick(dt: number): void {
    const f = this.fight;
    if (this.state === 'over') return;
    this.t += dt;
    if (f.fighter.down) return this.over('fell');
    if (this.state === 'breath') { if (this.t >= BREATH) this.send(); return; }
    // nobody here has a home to go back to
    for (const x of f.foes) if (up(x) && !x.awake) x.wake();
    if (!f.foes.some(up)) this.beaten();
  }
  /** takes the purse. Only between two waves: nobody walks out of a fight */
  leave(): boolean { if (this.state !== 'breath') return false; this.over(this.wave >= WAVES ? 'won' : 'left'); return true; }

  /** he is down, and the page has seen it first */
  falls(): void { if (this.state !== 'over') this.over('fell'); }

  private send(): void {
    const f = this.fight, field = fieldOf(f), level = levelOf(this.wave, this.earner.person.level), taken: Vec[] = [], h = f.heroGround;
    this.clear();
    // (from the doors furthest from him first)
    const doors = [...this.floor.doors].sort((a, b) => Math.hypot(b.x - h.x, b.z - h.z) - Math.hypot(a.x - h.x, a.z - h.z));
    this.next.forEach((id, n) => {
      const perch = KIND[id].ledge ? field.perches.filter((p) => !field.holder(p)).sort((a, b) => Math.hypot(b.at.x - h.x, b.at.z - h.z) - Math.hypot(a.at.x - h.x, a.at.z - h.z))[0] : undefined, at = perch?.at ?? this.spot(doors[n % Math.min(2, doors.length)], taken);
      taken.push(at);
      const foe = send(f, id, level, at, { facing: Math.atan2(h.x - at.x, h.z - at.z), den: DEN, unpaid: true });
      if (perch) field.take(perch, foe);
      foe.wake();
    });
    this.state = 'fight'; this.t = 0;
  }
  private spot(door: Vec, taken: readonly Vec[]): Vec {
    for (const r of [0, 1.6, 3.2, 4.8]) for (let k = 0; k < (r ? 8 : 1); k++) {
      const a = (k / 8) * 2 * Math.PI, p = this.fight.nav.nearest({ x: door.x + Math.cos(a) * r, y: door.y, z: door.z + Math.sin(a) * r }, 0.8);
      if (p && !taken.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.4)) return p;
    }
    return door;
  }
  /** those who gave up, and those on the ground */
  private clear(): void { for (const x of [...this.fight.foes]) if (x.den === DEN) this.fight.remove(x); }

  private beaten(): void {
    const hero = this.earner.person.level, pay = foePay('common', levelOf(this.wave, hero), hero), n = this.next.length * PART * (1 + MORE * this.wave), had = this.purse, { fighter } = this.fight;
    this.saved.purse = { xp: had.xp + Math.round(pay.xp * n), coins: had.coins + Math.round(pay.coins * n) };
    fighter.hp = Math.min(fighter.maxHp, fighter.hp + fighter.maxHp * HEALS);
    this.wave++; this.state = 'breath'; this.t = 0;
  }
  private over(how: BoutEnd['how']): void {
    const { id } = this.data, { best, paid } = this.saved, record = this.wave > (best[id] ?? 0), day = this.clock.day();
    if (how === 'fell' && this.saved.purse) this.saved.purse = { xp: Math.floor(this.saved.purse.xp * FALL), coins: Math.floor(this.saved.purse.coins * FALL) };
    if (record) best[id] = this.wave;
    const had = settle(this.saved, this.earner);
    // (enough waves, for the first time today: paid like a job, whether he then fell or not)
    if (this.wave >= WAVES && paid[id] !== day) { paid[id] = day; const p = this.earner.errand('job'); had.xp += p.xp; had.coins += p.coins; }
    this.clear();
    this.state = 'over'; this.end = { how, waves: this.wave, best: record, ...had };
  }
}
/** what the purse still held when the page closed is his */
export function settle(saved: Arenas, earner: Earner): { xp: number; coins: number } {
  const p = saved.purse;
  saved.purse = null;
  if (p) earner.take(p);
  return p ? { ...p } : { xp: 0, coins: 0 };
}
