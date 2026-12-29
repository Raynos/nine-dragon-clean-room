// Only work opponents are allowed back from a checkpoint. No one in either line is a fight target.
import type { Vec } from '../../core/hook';
import type { Den } from '../../foes/dens';
import { OWN } from '../../foes/kinds';
import { remaining } from '../big';
import type { Zone } from '../open';
import { cable, incidents, knot, market, point, quay, sites, type NewCause } from './sites';

const roles: Record<NewCause, readonly string[]> = {
  'last-boat-up': ['hookman', 'runner'], 'lamp-line': ['lampbreaker', 'slinger'], 'the-knot': ['cleaver', 'runner', 'docker'],
  payday: ['rifle'], runaway: [], blackout: ['docker'],
};
const entrances = (id: NewCause): readonly Vec[] => {
  switch (id) {
    case 'last-boat-up': return [quay(-77, 13.4), quay(-110, 12)];
    case 'lamp-line': return [sites[id][0]!.at, sites[id][6]!.at];
    case 'the-knot': return [knot(-174.8, -122.3), knot(-176.1, -95.4)];
    case 'payday': return [cable(174.5, -124.6), cable(200, -122.9)];
    case 'blackout': return [market(-8, -2), market(13, -1.6)];
    case 'runaway': return [];
  }
};
export class Waves {
  private readonly gangs = new Map<string, Den>();
  private serial = 0;
  constructor(private o: Zone, private id: NewCause, private porters = false) {
    if (roles[id].length) void o.game.readies?.(Object.fromEntries(roles[id].map(kind => [kind, id === 'payday' ? 2 : 1])))?.catch(() => undefined);
  }
  send(list: readonly string[], at: Vec): void {
    const { o, id, gangs } = this, { level, name, district } = incidents[id];
    const kinds = list.filter(k => roles[id].includes(k) && OWN[k]).slice(0, 6);
    if (!kinds.length) return;
    const doors = this.porters ? [point(-233, 250.05, 176.5), point(-224, 250.13, 184.9)] : entrances(id);
    const [a, b] = doors as readonly [Vec, Vec], hero = o.game.hero.pos;
    const from = (p: Vec) => Math.hypot(p.x - hero.x, p.z - hero.z);
    const far = from(a) >= from(b) ? a : b, bounds = [...doors, at, hero];
    const x = bounds.map(p => p.x), z = bounds.map(p => p.z);
    const den: Den = {
      id: district + '.' + id + '.' + this.serial++, name, level: Math.min(level + 2, Math.max(level, o.haul.level)),
      coming: true, once: true, wounds: true,
      box: { min: { x: Math.min(...x) - 7, y: at.y - 3, z: Math.min(...z) - 7 }, max: { x: Math.max(...x) + 7, y: at.y + 4, z: Math.max(...z) + 7 } },
      foes: kinds.map((kind, i) => {
        const p = id === 'payday' ? (i % 2 ? b : a) : { ...far, z: far.z + (far === a ? 1 : -1) * i * 1.4 };
        return { kind: 'cleaver_boy', own: OWN[kind]!, at: p, facing: Math.atan2(at.x - p.x, at.z - p.z) };
      }),
    };
    gangs.set(den.id, den); o.fight.dens.add(den);
  }
  unresolved(): string[] { return remaining(this.o, this.gangs); }
  get here(): boolean {
    const { dens } = this.o.fight;
    for (const id of this.gangs.keys()) if (!dens.cleared(id) && dens.of(id).some(f => f.alive && !f.yielded)) return true;
    return false;
  }
  disperse(): void {
    const { dens } = this.o.fight;
    for (const [id, den] of this.gangs) {
      den.passive = true;
      for (const f of dens.of(id)) if (f.alive && !f.yielded) f.leave({ ...f.home });
    }
  }
  end(): void { for (const id of this.gangs.keys()) this.o.fight.dens.remove(id); this.gangs.clear(); }
}
