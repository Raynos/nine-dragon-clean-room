// The breakfast crowd on the platform: families with their bags packed, going nowhere yet. The same people as in mission 1's market (one/crowds.ts), each with
// a place, something to do and something to hold. They look at him as he goes by, and leave a gap round Mrs Fong's table.
import type { Extra, Game } from '../../../pages/one/types';
import { FloorShade } from '../../crowd/floor-shade';
import type { Pose } from '../../crowd/poses';
import { SHOPS, SKY } from '../../crowd/sky';
import { Things, type Thing } from '../../crowd/things';
import { CrowdView, type Live } from '../../crowd/view';
import { HER, nightDye, nightRoster } from '../../crowd/wardrobe';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { mirrored } from '../../town/figures';

type Voice = Live['who']['voice'];
interface Spot { at: readonly [x: number, z: number]; face: number; who: Voice; pose?: Pose; holds?: readonly Thing[]; child?: boolean; seat?: number }
const W = -Math.PI / 2, E = Math.PI / 2, S = 0, N = Math.PI;
const SPOTS: readonly Spot[] = [
  // on the benches along the back wall, their bags before them
  { at: [-6.5, 11.2], face: N, who: 'granny', seat: 0.45 }, { at: [-5.7, 11.2], face: N, who: 'shop', seat: 0.45 }, { at: [-0.5, 11.2], face: N, who: 'porter', seat: 0.45 }, { at: [0.4, 11.2], face: N, who: 'bun', seat: 0.45 }, { at: [6.4, 11.2], face: N, who: 'tiles', seat: 0.45 },
  // families who wait at the edge
  { at: [10.6, 3.3], face: N + 0.3, who: 'shop', pose: 'bag', holds: ['bag'] }, { at: [10, 2.7], face: N, who: 'shop', child: true }, { at: [11.4, 3.3], face: W, who: 'granny', pose: 'talk' },
  { at: [0.2, 7], face: W, who: 'porter', pose: 'strap', holds: ['pack'] }, { at: [-0.7, 6.8], face: E, who: 'bun', pose: 'listen' }, { at: [-0.1, 6.1], face: S, who: 'shop', child: true },
  { at: [8.1, 9.5], face: W, who: 'skewer', pose: 'pockets' }, { at: [3.9, 9.9], face: E, who: 'tiles', pose: 'eat' }, { at: [4.8, 10.2], face: W, who: 'shop', pose: 'bowl', holds: ['bowl', 'sticks'] },
  // who eats at the second table, by Mrs Fong's
  { at: [-10.9, 8.62], face: N, who: 'porter', pose: 'bowl', holds: ['bowl', 'sticks'], seat: 0.42 }, { at: [-10.9, 7.18], face: S, who: 'tiles', pose: 'eat', seat: 0.42 }, { at: [-11.64, 7.9], face: E, who: 'granny', seat: 0.42 }, { at: [-10.16, 8], face: W, who: 'shop', pose: 'bowl', holds: ['bowl', 'sticks'], seat: 0.42 },
  // the porters on the stair, and the oldest of them looks at him
  { at: [12.3, 7.9], face: W, who: 'porter', pose: 'fold' }, { at: [12.4, 7.1], face: W, who: 'porter', pose: 'strap' }, { at: [10.9, 10.3], face: W, who: 'porter', pose: 'pockets' },
  { at: [-4.1, 6.9], face: W, who: 'bun', pose: 'fold' }, { at: [-4.7, 8.9], face: W, who: 'shop', pose: 'phone', holds: ['phone'] }, { at: [-12.2, 9.9], face: E, who: 'skewer', pose: 'hip' }, { at: [-6.1, 1.6], face: N, who: 'porter', pose: 'pockets' },
];
class One implements Live {
  readonly who: Live['who']; readonly pos: Vec; readonly vel: Vec = { x: 0, y: 0, z: 0 }; facing: number; doing: Live['doing'] = 'stand'; look: Vec | null = null; far = 0; readonly idle = true; act: Live['act'] = null; job: Live['job'] = null; readonly seat?: number; pose: Pose | null; holds: readonly Thing[];
  constructor(i: number, s: Spot) { this.who = { id: `platform/${i}`, role: 'watcher', kind: s.child ? 'child' : undefined, voice: s.who, seed: 1210 + i * 17, pace: 0, stops: [], walks: [] }; this.pos = { x: s.at[0], y: 0, z: s.at[1] }; this.facing = s.face; this.pose = s.pose ?? null; this.holds = s.holds ?? []; this.seat = s.seat; if (s.seat) this.job = 'sit'; }
}
export async function platformCrowd(game: Game): Promise<Extra> {
  const view = new CrowdView(game.scene, game.camera, { bodies: 16, roster: nightRoster(24).filter((o) => o.key !== HER), most: 28, dye: nightDye, night: true, shade: new FloorShade(), things: new Things(32) }), all = SPOTS.map((s, i) => new One(i, s)); let clock = 0; await view.make();
  const off = (p: One): number => Math.hypot(p.pos.x - game.hero.pos.x, p.pos.z - game.hero.pos.z);
  return {
    tick(dt) { clock += dt; const h = game.hero.pos; all.forEach((p, i) => { const d = off(p); p.look = d < 6 && hash2(i, 3) < 0.75 ? { x: h.x, y: h.y + 1.45, z: h.z } : null; }); },
    draw(dt) { mirrored.value = -1e6; SHOPS.much.value = 0; SKY.much.value = 0.35; view.draw(dt, clock, game.camera.position, all, null); }, nearest: () => Math.min(...all.map(off)), stop() { game.scene.remove(view.group); },
  };
}
