// The dens of the first slice, laid over the plan by name: who lives where, and at what level. Where each one
// stands is found on the city's own ground when the hero comes near (settle), so a street may move. Dragon Gate
// Square has none but its first lesson, and nobody else's foes can come there: their ground ends at their District's edge.
import { BOSSES } from '../combat/boss';
import type { DistrictId } from '../city/types';
import type { Vec } from '../core/hook';
import { hash2, Rng, TAU } from '../core/rng';
import type { Fight } from '../combat/fight';
import { CityNav } from '../foes/city-nav';
import type { KindId } from '../foes/data';
import type { Den, DenFoe } from '../foes/dens';
import { pathLength, type Nav } from '../foes/nav';
import { colOf, mid, type Columns } from '../world/columns';
import { districtOf, groundOf, handCity, known, pointOf, type Where } from './where';

export interface DenPlan {
  id: string; name: string; level: number;
  /** the middle of it */
  at: Where;
  /** on foot */
  foes: readonly KindId[];
  /** up on something over it, if the city has something there */
  perches?: readonly KindId[];
  /** how far they stand apart from the middle (m) */
  wide?: number;
  /** nobody is there until a quest sends them (CityDens.need), and cleared once it stays so */
  quest?: boolean;
  /** nobody is there before this quest is done: they stand on the road to it, and came with what it tells */
  after?: string;
  /** people live here, and the foes only come by: the street keeps its places (town/ground.ts) */
  passing?: boolean;
}

const den = (at: Where, name: string, level: number, foes: readonly KindId[], perches?: readonly KindId[], wide?: number): DenPlan =>
  ({ id: at, at, name, level, foes, perches, wide });
const sent = (at: Where, name: string, level: number, foes: readonly KindId[], wide?: number): DenPlan => ({ ...den(at, name, level, foes, undefined, wide), quest: true });

export const DENS: readonly DenPlan[] = [
  // the very first fight, and the only one the square ever has: two boys, after Auntie Seven's tea money
  { ...sent('dragon-gate-square:tea-yard', 'Auntie Seven’s stall', 1, ['cleaver_boy', 'cleaver_boy'], 6), passing: true },
  // Golden Carp Boys, who sell people the way out; a first look at the Visors
  sent('through-tower-station:toll-yard', 'The toll yard', 1, ['cleaver_boy', 'cleaver_boy', 'toll_shooter']),
  den('through-tower-station:back-way', 'Customs alley', 1, ['cleaver_boy', 'toll_shooter'], undefined, 5),
  den('through-tower-station:freight', 'The freight lane', 2, ['cleaver_boy', 'cleaver_boy', 'runner'], ['toll_shooter']),
  den('through-tower-station:under-tracks', 'Under the viaduct', 2, ['visor_blade', 'visor_gunner']),
  // West Market: rent day
  den('west-market:old-works', 'The engine shed', 2, ['cleaver_boy', 'cleaver_boy', 'toll_shooter', 'runner']),
  sent('west-market:rent-street', 'The rent collector', 2, ['red_pole'], 5),
  den('west-market:scrapyard', 'The car breakers', 3, ['cleaver_boy', 'cleaver_boy', 'runner'], ['toll_shooter']),
  den('west-market:workshops', 'Tinkers’ Row', 3, ['cleaver_boy', 'cleaver_boy', 'cleaver_boy'], ['toll_shooter']),
  // Eighteen Steps: the Visors and their hammers
  sent('eighteen-steps:heart', 'The long landing', 3, ['visor_blade', 'visor_blade', 'visor_gunner']),
  { ...den('eighteen-steps:back-stair', 'The back steps', 3, ['cleaver_boy', 'cleaver_boy', 'red_pole']), after: 'weighing-the-kitchen' },
  { ...den('eighteen-steps:dye-works', 'The dye vats', 3, ['visor_blade', 'visor_blade'], ['visor_gunner', 'lookout']), after: 'the-nineteenth-step' },
  { ...den('eighteen-steps:stair-top', 'The top of the stairs', 4, ['visor_blade', 'visor_blade', 'visor_gunner'], ['lookout']), after: 'the-nineteenth-step' },
  // (the way down to Mr. Ho, and his court, are free until the quest's own fight there: one at a time)
  // Taiping Ward: Painted Faces by day, jiangshi where it drips
  sent('taiping-ward:heart', 'Mr. Ho’s noodle court', 4, ['painted_knife', 'painted_knife', 'rope_dart', 'lantern_smoker']),
  den('taiping-ward:cut-through', 'The through alley', 4, ['hopper', 'hopper'], undefined, 6),
  { ...den('taiping-ward:laundry', 'The laundry lane', 4, ['painted_knife', 'painted_knife'], ['rope_dart'], 6), after: 'weighing-the-kitchen' },
  { ...den('taiping-ward:drips', 'Dripping Row', 5, ['hopper', 'hopper', 'hopper'], undefined, 7), after: 'weighing-the-kitchen' },
  { ...den('taiping-ward:kitchen', 'The shared kitchen', 5, ['red_mask'], undefined, 6), after: 'weighing-the-kitchen' },
  // Dragon Vein: everybody who wants nobody to look
  { ...den('dragon-vein:main-street', 'Trunk Street', 5, ['visor_blade', 'visor_blade', 'visor_gunner'], ['lookout']), quest: true },
  sent('dragon-vein:pipe-top', 'The gas main', 5, ['neon_hawk'], 6),
  // (on the way home with Ma nobody is in the way)
  { ...den('dragon-vein:ledge', 'The ledge', 5, ['painted_knife', 'painted_knife', 'lantern_smoker'], undefined, 6), after: 'everyone-looks-up' },
  { ...den('dragon-vein:condensers', 'The condensers', 6, ['hopper', 'hopper', 'hopper', 'lantern_smoker']), after: 'everyone-looks-up' },
];

/** perches: this far over the ground, and this far to the side (m) */
const UP = [2.8, 8] as const, OUT = 15;
/** the friend of a call comes from this far off on foot */
const CALL = [16, 34] as const;

/**
 * Puts a den on the ground: everybody apart from each other, all on floor that joins up, the same each time.
 * `near`: the hero is already there, so they are put round a corner and come.
 */
export function settle(d: DenPlan, nav: Nav, cols: Columns | null, near = false): Den {
  const rng = new Rng(d.id), c = groundOf(d.at, nav), wide = d.wide ?? 8, foes: DenFoe[] = [], stood: Vec[] = [];
  const far = (p: Vec): boolean => stood.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 2.2);
  const toward = (p: Vec): number => Math.atan2(c.x - p.x, c.z - p.z);
  const onFoot = (kind: KindId): void => {
    let at: Vec = c;
    for (let n = 0; n < 60; n++) {
      const a = rng.range(0, TAU), r = rng.range(1, wide * (0.5 + n / 60)), p = nav.nearest({ x: c.x + Math.sin(a) * r, y: c.y, z: c.z + Math.cos(a) * r }, 2.5);
      if (!p || !far(p)) continue;
      const way = nav.path(c, p);
      if (way && pathLength(c, way) < wide * 2.5 && nav.path(p, c)) { at = p; break; }
    }
    stood.push(at);
    foes.push({ kind, at, facing: toward(at) + rng.range(-0.6, 0.6), boss: !!d.quest && !!BOSSES[kind] });
  };
  for (const kind of d.foes) onFoot(kind);
  for (const kind of d.perches ?? []) {
    // on ground built by hand the builder says where a shooter stands
    const at = cols ? perch(c, cols, far, (d.id.length + foes.length) | 0) : handCity()?.perches(d.at).find(far);
    if (at) { stood.push(at); foes.push({ kind, at, perch: true, facing: toward(at) }); } else onFoot(kind);
  }
  const back = near ? callAt(c, nav, rng) : undefined;
  if (back) foes.forEach((f, i) => { for (let n = 0; n < 20; n++) { const p = nav.nearest({ x: back.x + Math.sin(n + i * 2) * (1 + n * 0.2), y: back.y, z: back.z + Math.cos(n + i * 2) * (1 + n * 0.2) }, 1.5); if (p && nav.path(p, c) && foes.every((g) => g === f || Math.hypot(g.at.x - p.x, g.at.z - p.z) > 1.6)) { f.at = p; break; } } });
  const floor = [c, ...foes.filter((f) => !f.perch).map((f) => f.at)], lo = (k: keyof Vec): number => Math.min(...floor.map((p) => p[k])), hi = (k: keyof Vec): number => Math.max(...floor.map((p) => p[k]));
  return {
    id: d.id, name: d.name, level: d.level, foes, nav, once: d.quest, coming: near, callAt: callAt(c, nav, rng),
    box: { min: { x: lo('x') - 5, y: lo('y') - 1.5, z: lo('z') - 5 }, max: { x: hi('x') + 5, y: hi('y') + 4.5, z: hi('z') + 5 } },
  };
}

/** a roof or a deck that looks down on the den */
function perch(c: Vec, cols: Columns, far: (p: Vec) => boolean, seed: number): Vec | null {
  let best: Vec | null = null, bs = -Infinity;
  for (let i = colOf(c.x - OUT); i <= colOf(c.x + OUT); i++) for (let j = colOf(c.z - OUT); j <= colOf(c.z + OUT); j++) {
    const x = mid(i), z = mid(j), d = Math.hypot(x - c.x, z - c.z);
    if (d < 4 || d > OUT) continue;
    for (const f of cols.at(i, j).floors) {
      const up = f.y - c.y, p = { x, y: f.y, z };
      if (up < UP[0] || up > UP[1] || Math.max(...f.corners) - Math.min(...f.corners) > 0.5 || !far(p)) continue;
      if (![0.4, 1, 1.6, 2.2].every((h) => cols.clear(x, f.y + h, z))) continue;
      let open = true;
      for (let t = 0; t <= 1 && open; t += 0.08) open = cols.clear(x + (c.x - x) * t, f.y + 1.5 + (c.y + 1.2 - f.y - 1.5) * t, z + (c.z - z) * t);
      // not the same roof each time, and rather ten metres off than five
      const s = hash2(i, j, seed) * 4 - Math.abs(d - 9);
      if (open && s > bs) { bs = s; best = p; }
    }
  }
  return best;
}
/** round a corner, a short run off */
function callAt(c: Vec, nav: Nav, rng: Rng): Vec | undefined {
  for (let n = 0; n < 40; n++) {
    const a = rng.range(0, TAU), r = rng.range(14, 26), p = nav.nearest({ x: c.x + Math.sin(a) * r, y: c.y + rng.range(-3, 3), z: c.z + Math.cos(a) * r }, 3), way = p && nav.path(p, c);
    if (p && way && pathLength(p, way) > CALL[0] && pathLength(p, way) < CALL[1]) return p;
  }
  return undefined;
}

/** a den is put on its ground when the hero is this near: before its foes come in (FOES.spawnFrom), one a tick */
const NEAR = 110;

/** The city's dens, put on the ground as the hero comes near. Each keeps to its own District's nav. */
export class CityDens {
  private readonly navs = new Map<DistrictId, CityNav>();
  private todo = DENS.filter((d) => !d.quest && known(d.at)).map((d) => ({ d, at: pointOf(d.at) }));
  /** `all`: the nav of a hand-built city, which has no Columns */
  constructor(private readonly fight: Fight, private readonly cols: Columns | null, private readonly all: Nav, /** is this quest done? */ private readonly done: (quest: string) => boolean = () => true) {}
  nav(id: DistrictId): Nav {
    if (!this.cols) return this.all;
    let n = this.navs.get(id);
    if (!n) this.navs.set(id, (n = CityNav.of(this.cols, id)));
    return n;
  }
  tick(): void {
    const h = this.fight.hero.pos, i = this.todo.findIndex(({ d, at }) => Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z) < NEAR && (!d.after || this.done(d.after)));
    if (i >= 0) this.put(this.todo.splice(i, 1)[0].d);
  }
  /** two of them run there with the hero, from a place out of their sight */
  race(id: string, from: Where): void {
    const d = DENS.find((x) => x.id === id);
    if (!d || this.fight.dens.has(id)) return;
    const den = settle(d, this.nav(districtOf(d.at)), this.cols), c = groundOf(from, this.all);
    den.foes.slice(0, 2).forEach((f, i) => { f.from = this.all.nearest({ x: c.x + i * 1.6, y: c.y, z: c.z + i * 0.8 }, 1) ?? c; });
    this.fight.dens.add(den);
  }
  private put(d: DenPlan, near = false): void { this.fight.dens.add(settle(d, this.nav(districtOf(d.at)), this.cols, near)); }
  /** a quest sends them: they stand there when the hero comes, or come when the hero stands there */
  need(id: string): void {
    const d = DENS.find((x) => x.id === id), h = this.fight.hero.pos;
    if (!d || this.fight.dens.has(id)) return;
    const at = pointOf(d.at);
    this.todo = this.todo.filter((t) => t.d !== d);
    this.put(d, Math.hypot(at.x - h.x, at.y - h.y, at.z - h.z) < 32);
  }
}
