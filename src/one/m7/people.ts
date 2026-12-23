// Whoever stands about in a place of mission 7 and has no name: the forty in their changing room, the street in its lines before the hill. They talk, or are busy, or stop
// and look at him; and whoever stands between the lens and the one it looks at goes out in a fine grain.
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { hash2 } from '../../core/rng';
import { FloorShade } from '../../crowd/floor-shade';
import { Standing as Townsman, type Place } from '../../crowd/gorge';
import type { Bend } from '../../crowd/poses';
import { CrowdView } from '../../crowd/view';
import { nightDye, nightRoster } from '../../crowd/wardrobe';
import { PASSENGERS } from '../../hero/lift';
import { clearWay } from '../../town/clearing';
import { painted } from '../../look/terrace/furnish';
import { calm } from './ride';

/** So he stands when all have stopped and look at him: each in his own way, and most of them turn no more than they have to. (All alike and all square to him, they were a row of dolls) */
const STOPPED = ['fold', null, 'behind', 'hip', null, 'pockets', 'hears'] as const, TURNS = [0.45, 1, 0.7, 0.3, 0.85] as const;
/** here: an arm straight up */
const RAISED: Bend = (d) => d.arm('R', [0.22, 1, 0.12], [0.04, 1, 0.1]);
export interface Spot { at: readonly [number, number]; /** (sin, cos) */ facing: number; /** has something to do with his hands */ busy: boolean }
export class People implements Extra {
  /** they have stopped, and look at him */ still = false; /** the floor that is called just now: the eleven up to here have an arm up */ up = 0; /** whom the lens looks at: nobody of them stands before him */ seen: Vec | null = null; private clock = 0; private over = false; private people: { view: CrowdView; all: Townsman[] } | null = null;
  /** those of this place: the first who asks says where they stand */
  static of(game: Game, spots: readonly Spot[]): People { return here.get(game) ?? new People(game, spots); }
  private constructor(readonly game: Game, private readonly spots: readonly Spot[]) { here.set(game, this); game.extras.add(this); if (painted()) void this.fill().catch((e: unknown) => console.warn('the crowd of mission 7 does not come:', e)); }
  private async fill(): Promise<void> {
    const all = this.spots.map(({ at, facing }, i) => { const p = PASSENGERS[i % PASSENGERS.length]!; return new Townsman({ ...p, wears: p.wears?.map(calm) as unknown as Place['wears'], at, face: (facing * 180) / Math.PI, y: 0 } as Place, 7600 + i * 17, 0); }); for (const [i, s] of all.entries()) if (s.who.kind !== 'child') s.tall = 0.93 + 0.13 * hash2(i, 41);
    const { scene, camera } = this.game;
    const view = new CrowdView(scene, camera, { bodies: 14, roster: nightRoster(14), most: this.spots.length, dye: nightDye, night: true, shade: new FloorShade() }); await view.make(); if (this.over) { view.stop(); return; } this.people = { view, all };
  }
  draw(dt: number): void {
    const { people, game } = this, h = game.hero.pos, at = this.seen ?? h; clearWay(game.camera.position, { x: at.x, y: at.y + 1.2, z: at.z }); if (!people) return; this.clock += dt;
    for (const [i, s] of people.all.entries()) {
      const a = this.spots[i]!, away = Math.atan2(h.x - a.at[0], h.z - a.at[1]) - a.facing, to = this.still ? a.facing + Math.atan2(Math.sin(away), Math.cos(away)) * TURNS[(i * 3) % 5]! : a.facing; s.facing += Math.atan2(Math.sin(to - s.facing), Math.cos(to - s.facing)) * Math.min(1, dt * (1.6 + (i % 5) * 0.5));
      s.pose = i < this.up && i >= this.up - 11 ? (RAISED as unknown as typeof s.pose) : this.still ? STOPPED[(i * 4) % 7]! : a.busy ? (i % 3 ? 'up' : 'tells') : i % 2 ? 'listen' : 'talk'; s.look = this.still || (i % 4 === 0 && Math.hypot(h.x - a.at[0], h.z - a.at[1]) < 3) ? { x: h.x, y: h.y + 1.5, z: h.z } : null;
    }
    people.view.draw(dt, this.clock, game.camera.position, people.all, null);
  }
  stop(): void { if (this.over) return; this.over = true; here.delete(this.game); this.game.extras.delete(this); clearWay({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 }); this.people?.view.stop(); }
}
const here = new WeakMap<Game, People>();

