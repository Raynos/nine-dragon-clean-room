// The arena's short list of fights: a few waves of one family, then done. No DOM: the page and the tests run it.
// Every wave is met whole, with a breath before it, because packs are tuned against full health.
import { M } from '../metrics';
import type { Vec } from '../core/hook';
import { KINDS, type KindId } from '../foes/data';
import { BOSSES } from './boss';
import type { Fight } from './fight';

export interface WaveSet { id: string; name: string; waves: readonly (readonly KindId[])[] }
export const WAVE_SETS: readonly WaveSet[] = [
  { id: 'carp', name: 'Golden Carp Boys', waves: [['cleaver_boy', 'cleaver_boy'], ['cleaver_boy', 'cleaver_boy', 'toll_shooter'], ['cleaver_boy', 'cleaver_boy', 'toll_shooter', 'runner']] },
  { id: 'faces', name: 'Painted Faces', waves: [['painted_knife', 'painted_knife'], ['painted_knife', 'rope_dart', 'lantern_smoker'], ['painted_knife', 'painted_knife', 'rope_dart', 'lantern_smoker']] },
  { id: 'visors', name: 'Neon Visors', waves: [['visor_blade', 'visor_gunner'], ['visor_blade', 'visor_blade', 'visor_gunner'], ['visor_blade', 'visor_blade', 'visor_gunner', 'lookout']] },
  { id: 'dead', name: 'Jiangshi', waves: [['hopper', 'hopper'], ['hopper', 'hopper', 'hopper', 'lantern_smoker']] },
  { id: 'pole', name: 'Red Pole', waves: [['red_pole']] },
  { id: 'mask', name: 'Red Mask', waves: [['red_mask']] },
  { id: 'hawk', name: 'Neon Hawk', waves: [['neon_hawk']] },
];
/** a breath before a wave, and the time lying down before the same wave comes again (s) */
export const BREATH = 2.2, LIE = 2.2;
/** they come from here, in front of the hero (m) */
const FROM = [10, 12, 8, 14, 6] as const;

export class Waves {
  set: WaveSet;
  /** which wave this is, from 0 */
  at = 0;
  state: 'breath' | 'fight' | 'down' | 'done' = 'breath';
  /** seconds in this state */
  t = 0;

  constructor(private fight: Fight, private home: Vec, id?: string | null) { this.set = WAVE_SETS.find((s) => s.id === id) ?? WAVE_SETS[0]; }

  /** from the first wave again, whatever is going on; another set when named */
  restart(id?: string): void {
    this.set = WAVE_SETS.find((s) => s.id === id) ?? this.set;
    this.at = 0; this.fight.boss.forget();
    this.fight.revive(this.home);
    this.enter('breath');
  }
  private enter(s: Waves['state']): void { this.state = s; this.t = 0; }

  /** once a tick, after the fight's own; `yaw` is the way the camera looks */
  tick(yaw: number): void {
    const f = this.fight;
    this.t += M.tick;
    if (this.state === 'breath' && this.t >= BREATH) { this.send(yaw); this.enter('fight'); }
    else if (this.state === 'fight') {
      if (f.fighter.down) return this.enter('down');
      if (f.foes.every((x) => !x.alive)) {
        f.fighter.hp = f.fighter.maxHp;
        if (this.at + 1 < this.set.waves.length) { this.at++; this.enter('breath'); } else this.enter('done');
        return;
      }
      // nobody here has a den to go back to: who gave up comes again
      for (const x of f.foes) if (x.alive && !x.awake) x.wake();
    } else if (this.state === 'down' && this.t >= LIE) { f.revive(this.home); this.enter('breath'); }
  }

  private send(yaw: number): void {
    const f = this.fight, h = f.heroGround, kinds = this.set.waves[this.at], taken: Vec[] = [];
    kinds.forEach((kind, i) => {
      const at = this.spot(h, yaw, (i - (kinds.length - 1) / 2) * 0.35, taken);
      taken.push(at);
      f.spawn(kind, f.fighter.level, at, { facing: Math.atan2(h.x - at.x, h.z - at.z), boss: kinds.length === 1 && !!BOSSES[kind] }).wake();
    });
  }
  /** floor they can walk from, as near as can be to `off` radians round from the middle of the view */
  private spot(h: Vec, yaw: number, off: number, taken: readonly Vec[]): Vec {
    const { nav } = this.fight;
    for (const clear of [true, false]) for (let turn = 0; turn <= 12; turn++) for (const s of turn ? [1, -1] : [1]) for (const d of FROM) {
      const a = yaw + off + s * turn * (Math.PI / 12), p = nav.nearest({ x: h.x - Math.sin(a) * d, y: h.y, z: h.z - Math.cos(a) * d }, 1);
      if (!p || taken.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 1.8) || Math.hypot(p.x - h.x, p.z - h.z) < 4) continue;
      if (clear ? nav.lineClear(p, h) : nav.path(p, h)) return p;
    }
    return { ...this.home };
  }

  /** one plain line: what this is, and how far along */
  get title(): string { return `Level ${this.fight.fighter.level}, ${this.set.name}${this.set.waves.length > 1 ? `, wave ${this.at + 1} of ${this.set.waves.length}` : ''}`; }
  /** the big word in the middle, or nothing */
  get word(): string {
    if (this.state === 'down') return 'Down. Same wave again';
    if (this.state === 'done') return 'All down';
    if (this.state !== 'breath') return '';
    const kinds = this.set.waves[this.at];
    return [...new Set(kinds)].map((k) => { const n = kinds.filter((x) => x === k).length; return n > 1 ? `${n} ${KINDS[k].name}s` : KINDS[k].name; }).join(', ');
  }
}
