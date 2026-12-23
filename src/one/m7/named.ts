// The four in the car who are somebody (missions/m06-m10.md, "5. The lift"): the old gentleman with his birdcage and his white beard, the woman in the green coat who
// weeps for joy at every bridge, and the two of the film crew, the slate and the camera. They stand by the glass on the cliff's side, where the bridges are.
import type { Game } from '../../../pages/one/types';
import { falseBeard } from '../../faces/false-beard';
import { Worn } from '../../faces/worn';
import { birdcage, CAMERA_MAN, filmCamera, GAO, slate, SLATE_MAN, WOMAN_IN_GREEN, type Rider } from '../../hero/lift';
import { partsOf } from '../../yard/parts';
import type { Bearing } from '../bearing';
import { Standing } from '../standing';
import { CAR } from './lift';

interface One { role: Rider; at: readonly [x: number, z: number]; facing: number; /** at a bridge */ out: number; bears: Bearing; lit: Bearing; dress(s: Standing): unknown }
const CLIFF = Math.PI;
const ALL: readonly One[] = [
  { role: GAO, at: [-1.0, -2.35], facing: 0.7, out: CLIFF + 0.15, bears: 'loose', lit: 'loose', dress: async (s) => { s.body.sockets.gripL.add(birdcage(s.body)); const head = await Worn.on(s.body, 'gao', { close: false }); head.hang(falseBeard())(true); } },
  { role: WOMAN_IN_GREEN, at: [0.2, -2.4], facing: -0.8, out: CLIFF - 0.1, bears: 'folded', lit: 'before', dress: (s) => Worn.on(s.body, 'green-woman', { close: false }) },
  { role: SLATE_MAN, at: [1.6, -1.5], facing: -2.2, out: -2.2, bears: 'hip', lit: 'loose', dress: (s) => { s.body.sockets.gripR.add(slate(s.body)); } },
  { role: CAMERA_MAN, at: [2.6, -0.7], facing: -2.4, out: -2.4, bears: 'sack', lit: 'sack', dress: (s) => { s.body.sockets.back.add(filmCamera(s.body)); } },
];
/** where they are, so that none of the forty stands in them */
export const NAMED: readonly (readonly [number, number])[] = ALL.map((o) => o.at);

export class Named {
  private readonly all: { one: One; s: Standing }[] = []; private over = false;
  constructor(private readonly game: Game) {}
  async fill(): Promise<void> {
    for (const one of ALL) {
      const parts = await partsOf(one.role); if (this.over) return;
      const s = new Standing(this.game.scene, one.role, { x: one.at[0], y: -CAR.high, z: one.at[1], facing: one.facing }, { parts }); s.bears = one.bears; this.all.push({ one, s });
      (this.game.light as { edge?: { on(o: unknown): void } }).edge?.on(s.body.group);
      // (without his head or what he carries he is still there)
      try { await one.dress(s); } catch (e) { console.warn('somebody in the lift is not whole:', e); }
    }
  }
  draw(dt: number, lit: boolean): void {
    for (const { one, s } of this.all) { s.bears = lit ? one.lit : one.bears; const to = lit ? one.out : one.facing; if (Math.abs(Math.atan2(Math.sin(to - s.facing), Math.cos(to - s.facing))) > 0.02) s.put(s.pos.x, s.pos.z, s.facing + Math.atan2(Math.sin(to - s.facing), Math.cos(to - s.facing)) * Math.min(1, dt * 3)); s.tick(dt); s.draw(dt); }
  }
  stop(): void { this.over = true; for (const { s } of this.all) s.stop(); this.all.length = 0; }
}
