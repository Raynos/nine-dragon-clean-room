// The room's people (mission 9). They stand behind the tables all round, and nobody goes: they lean back from a blade that comes near, and when somebody is
// touched the money moves.
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { FloorShade } from '../../crowd/floor-shade';
import type { Pose } from '../../crowd/poses';
import { SHOPS, SKY } from '../../crowd/sky';
import { Things } from '../../crowd/things';
import { CrowdView, type Live } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import { mirrored } from '../../town/figures';
import type { StreetVoiceId } from '../../town/lines';
import { ROOM } from './room';

const VOICES: readonly StreetVoiceId[] = ['shop', 'porter', 'granny', 'tiles', 'bun', 'skewer'], IDLE: readonly Pose[] = ['plays', 'talk', 'listen', 'fold', 'points', 'cup', 'plays', 'hip'], MOVED: readonly Pose[] = ['points', 'calls', 'haggles', 'up'];
class One implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; pose: Pose | null; holds = []; back = 0;
  constructor(readonly n: number, readonly at: Vec) { this.who = { id: `sung/${n}`, role: 'watcher', kind: undefined, voice: VOICES[n % VOICES.length], seed: 1310 + n * 13, pace: 0, stops: [], walks: [] }; this.pos = { ...at }; this.facing = Math.atan2(-at.x, -at.z); this.pose = IDLE[n % IDLE.length]; }
}
/** where they stand: a row behind every table, and a second one in its gaps */
export function places(): Vec[] {
  const { hx, hz } = ROOM, all: Vec[] = [], put = (x: number, z: number): void => { const i = all.length; all.push({ x: x + (hash2(i, 1) - 0.5) * 0.22, y: 0, z: z + (hash2(i, 2) - 0.5) * 0.22 }); };
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) { put(side * (3.65 + i * 0.8), -hz - 1.12); put(side * (2.75 + i * 0.95), hz + 1.12); } for (let i = 0; i < 6; i++) put(side * (hx + 1.12), -3.5 + i * 1.4); for (let i = 0; i < 4; i++) { put(side * (3.95 + i * 0.85), -hz - 1.85); put(side * (3.2 + i * 0.95), hz + 1.85); }
  }
  return all;
}
export class Folk implements Extra {
  readonly people = places().map((at, i) => new One(i, at)); private readonly view: CrowdView; private clock = 0; private moved = 0;
  /** whom they keep clear of */ blades: readonly Vec[] = []; /** where they look, if not at him */ eyes: Vec | null = null;
  private constructor(private readonly game: Game) { this.view = new CrowdView(game.scene, game.camera, { bodies: 16, roster: nightRoster(24).filter((o) => o.key !== HER), most: 60, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(16) }); }
  static async of(game: Game): Promise<Folk> { const f = new Folk(game); await f.view.make(); game.extras.add(f); return f; }
  /** a touch: money goes from hand to hand */ pays(): void { this.moved = 2.2; }
  tick(dt: number): void {
    this.clock += dt; this.moved = Math.max(0, this.moved - dt); const him = this.game.hero.pos;
    for (const p of this.people) {
      let near = Infinity; for (const b of this.blades) near = Math.min(near, Math.hypot(b.x - p.at.x, b.z - p.at.z)); const want = near < 2.6 ? 0.28 : 0, d = Math.hypot(p.at.x, p.at.z) || 1; p.back += (want - p.back) * Math.min(1, dt * 7);
      p.pos.x = p.at.x * (1 + p.back / d); p.pos.z = p.at.z * (1 + p.back / d); p.look = this.eyes ?? (hash2(p.n, 7) < 0.85 ? { x: him.x, y: him.y + 1.4, z: him.z } : null);
      p.pose = want ? 'startled' : this.moved > 0.25 * hash2(p.n, 4) && hash2(p.n, 5) < 0.55 ? MOVED[p.n % MOVED.length] : IDLE[p.n % IDLE.length];
    }
  }
  draw(dt: number): void { mirrored.value = -1e6; SHOPS.much.value = 0; SKY.much.value = 0.3; this.view.draw(dt, this.clock, this.game.camera.position, this.people, null); }
  nearest(): number | null { const h = this.game.hero.pos; return Math.min(...this.people.map((p) => Math.hypot(p.pos.x - h.x, p.pos.z - h.z))); }
  stop(): void { this.view.stop(); }
}
