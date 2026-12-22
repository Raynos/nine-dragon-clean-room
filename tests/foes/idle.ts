// How long an awake foe does nothing: on his feet, in no blow, and not half a metre from where he stood. It is measured by
// where he gets to, not by what he wants: one who changes his mind every tick trembles on the spot, and that is nothing too. (Out of breath
// for all to see is something: it is the player's chance. So is loading up on a balcony, between two shots.)
import { EASE, type EaseId } from '../../src/combat/ease';
import { box } from '../bot';
import type { Fight } from '../../src/combat/fight';
import { ORDINARY } from '../../src/combat/bot';
import { Rng } from '../../src/core/rng';
import { KINDS, type KindId } from '../../src/foes/data';
import type { Foe } from '../../src/foes/foe';
import { OWN, OWN_IDS, send } from '../../src/foes/kinds';
import { M } from '../../src/metrics';
import { ring, type Ring } from '../combat/ring';

const ROOM = 0.5;
export interface Idle { secs: number; where: string }

export class IdleWatch {
  /** the longest of each kind */
  readonly longest = new Map<string, Idle>();
  private readonly since = new Map<Foe, { t: number; x: number; z: number; dozed: number }>();
  constructor(private readonly fight: Fight, private readonly name = '') {}
  tick(): void {
    const f = this.fight;
    for (const foe of f.foes) {
      const { x, z } = foe.pos, was = this.since.get(foe);
      const up = foe.open && !foe.yielded && !foe.gone && (foe.st === 'fight' || foe.st === 'perch') && f.fighter.alive && !foe.mind?.winded && !(foe.st === 'perch' && foe.reloads);
      // (who gives up and is woken again has done nothing all the while: his nap does not count, nor does it wipe the slate)
      if (up && !foe.awake && was && (was.dozed += M.tick) < 1.5) { was.t += M.tick; continue; }
      const free = up && foe.awake;
      if (!free || !was || Math.hypot(x - was.x, z - was.z) > ROOM) { if (free) this.since.set(foe, { t: f.time, x, z, dozed: 0 }); else this.since.delete(foe); continue; }
      const secs = f.time - was.t, id = foe.kind.id as string;
      if (secs > (this.longest.get(id)?.secs ?? 0)) this.longest.set(id, { secs, where: `${this.name} at ${f.time.toFixed(1)} s, ${foe.st}, ${Math.hypot(x - f.hero.pos.x, z - f.hero.pos.z).toFixed(1)} m off, ${f.inView(foe) ? 'seen' : 'behind him'}` });
    }
  }
}

/** every kind there is, but for the bosses, who have their own plans */
export const EVERY: readonly string[] = [...Object.values(KINDS).filter((k) => !(k as { boss?: boolean }).boss).map((k) => k.id as string), ...OWN_IDS];
const put = (r: Ring, id: string, x: number, z: number, y = 50, perch = false): Foe => {
  const f = OWN[id] ? send(r.fight, id, r.fighter.level, { x, y, z }, { perch }) : r.fight.spawn(id as KindId, r.fighter.level, { x, y, z }, { perch });
  f.wake();
  return f;
};

/** Places where standing still comes easily. He looks the other way all the time, and never dies. */
export const PLACES: Readonly<Record<string, (id: string, seed: number, level: number) => Promise<Ring>>> = {
  'behind him, on open ground': async (id, seed, level) => { const r = await ring({ level, seed }); put(r, id, (seed % 3) - 1, 8); return r; },
  'behind him, in a lane 1.8 m wide': async (id, seed, level) => { const r = await ring({ level, seed, boxes: [box(-1.4, 52, 0, 0.5, 2, 14), box(1.4, 52, 0, 0.5, 2, 14)] }); put(r, id, 0, 8); return r; },
  'behind him, on a roof with no way down': async (id, seed, level) => { const r = await ring({ level, seed, boxes: [box(0, 51.5, 9, 2, 1.5, 1.2)] }); put(r, id, 0, 9, 53, true); return r; },
  'beside the frame of a door he stands in': async (id, seed, level) => {
    const r = await ring({ level, seed, boxes: [box(-2.875, 52, 0, 2.125, 2, 0.25), box(2.875, 52, 0, 2.125, 2, 0.25), box(0, 53.15, 0, 0.75, 0.85, 0.25)] });
    r.hero.teleport({ x: -0.15, y: 50, z: -0.3 }); put(r, id, -1.19, 0.62); return r;
  },
};

export async function standing(id: string, place: string, seed: number, level: number, secs: number, ease: EaseId = 'normal'): Promise<Map<string, Idle>> {
  const r = await PLACES[place](id, seed, level), w = new IdleWatch(r.fight, `${place}, ${ease}`);
  r.fight.ease = EASE[ease];
  r.run(secs, () => { r.fighter.hp = r.fighter.maxHp; w.tick(); return false; });
  return w.longest;
}

/** three of them, and an ordinary player */
export async function brawl(seed: number, level: number, secs: number, ease: EaseId = 'normal'): Promise<Map<string, Idle>> {
  const g = new Rng(seed), r = await ring({ level, seed }), w = new IdleWatch(r.fight, `three of them, seed ${seed}, level ${level}, ${ease}`);
  r.fight.ease = EASE[ease];
  for (let i = 0; i < 3; i++) { const a = g.range(0, 6.28), d = g.range(5, 11); put(r, g.pick(EVERY), Math.sin(a) * d, Math.cos(a) * d, 50, false); }
  r.play(ORDINARY, seed);
  for (let i = 0; i < secs / M.tick && r.fight.fighting; i++) { r.tick(); r.fighter.hp = Math.max(r.fighter.hp, r.fighter.maxHp / 2); w.tick(); }
  return w.longest;
}

export function join(all: Map<string, Idle>, one: Map<string, Idle>): void { for (const [k, v] of one) if (v.secs > (all.get(k)?.secs ?? 0)) all.set(k, v); }
