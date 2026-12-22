// The people of the fourth mission who are many: whoever sits on the hall's stair on his luggage, one to a step. Figures of the city's own crowd
// (src/crowd), nobody of them made before the first picture, so that a test needs none of it.
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { FloorShade } from '../../crowd/floor-shade';
import type { Pose } from '../../crowd/poses';
import { SHOPS, SKY } from '../../crowd/sky';
import { Things, type Thing } from '../../crowd/things';
import { CrowdView, type Live } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import type { RGB } from '../../town/clothes';
import { mirrored } from '../../town/figures';
import type { StreetVoiceId } from '../../town/lines';

export interface Sits { at: Vec; facing: number; seat?: number; pose?: Pose; holds?: readonly Thing[]; child?: boolean }
const VOICES: readonly StreetVoiceId[] = ['granny', 'shop', 'porter', 'tiles', 'bun', 'shop', 'skewer', 'porter'];
class Waits implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; readonly seat?: number; pose: Pose | null; holds: readonly Thing[]; own: RGB = [0.02, 0.018, 0.015];
  constructor(i: number, s: Sits) { this.who = { id: `m4/${i}`, role: 'watcher', kind: s.child ? 'child' : undefined, voice: VOICES[i % VOICES.length], seed: 1210 + i * 13, pace: 0, stops: [], walks: [] }; this.pos = { ...s.at }; this.facing = s.facing; this.pose = s.pose ?? null; this.holds = s.holds ?? []; this.seat = s.seat; if (s.seat) this.job = 'sit'; }
}
export class Crowd4 implements Extra {
  readonly people: readonly Waits[]; /** how many of them are here still, from the first on */ here = Infinity; /** all of them look there */ sees: Vec | null = null; private view: CrowdView | null = null; private made = false; private clock = 0;
  constructor(private readonly game: Game, all: readonly Sits[], private readonly day: boolean) { this.people = all.map((s, i) => new Waits(i, s)); }
  tick(dt: number): void { this.clock += dt; const h = this.game.hero.pos; this.people.forEach((p, i) => { const d = Math.hypot(p.pos.x - h.x, p.pos.z - h.z); p.look = this.sees ?? (d < 7 && hash2(i, 3) < 0.75 ? { x: h.x, y: h.y + 1.45, z: h.z } : null); }); }
  draw(dt: number): void {
    const { game } = this; if (!this.view) { this.view = new CrowdView(game.scene, game.camera, { bodies: 12, roster: nightRoster(24).filter((o) => o.key !== HER), most: 40, dye: nightDye, night: !this.day, shade: new FloorShade(), things: new Things(48) }); void this.view.make().then(() => { this.made = true; }); }
    if (!this.made) return; mirrored.value = -1e6; SHOPS.much.value = 0; SKY.much.value = this.day ? 1 : 0.3; this.view.draw(dt, this.clock, game.camera.position, this.people.slice(0, this.here), null);
  }
  nearest(): number | null { const h = this.game.hero.pos; let d = Infinity; for (const p of this.people) d = Math.min(d, Math.hypot(p.pos.x - h.x, p.pos.y - h.y, p.pos.z - h.z)); return Number.isFinite(d) ? d : null; }
  stop(): void { if (this.view) this.game.scene.remove(this.view.group); }
}
