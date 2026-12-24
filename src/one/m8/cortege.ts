// Who goes with the coffin (missions/m06-m10.md, "1. The corner"): Foreman Wu in front with her key, then Madam Rain, who sings without a microphone, and behind the four who carry the
// street. All of it goes by the coffin's place on the way, as the line of guards does (guards.ts): nothing waits for the player.
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { headed, Standing } from '../standing';
import { Crowd4, type Sits } from '../m4/crowd';
import { RAIN_TALKS } from '../m4/folk';
import { WU_ROLE } from '../m5-folk';
import { wuHead } from '../m5-hall';
import { along, HALT, high, place, turned, type Line } from './guards';
import { LANE } from './lane';
import { CORNER, MID } from './where';

const PI = Math.PI, /** m before the coffin */ RAIN = 3.5, WU = 5.4, /** m beside the middle of the way: Shek goes in the middle */ BESIDE = 0.75, /** the ledge begins here: nobody of those behind is further back */ HEAD = -11.6, MANY = 14;
interface Goes1 { s: Standing; ahead: number; d: number; end: { x: number; z: number } }
export class Cortege implements Extra {
  readonly rain: Standing; readonly wu: Standing; /** does she sing? Not while a foot slips */ sings = true; private readonly two: Goes1[]; private readonly behind: Crowd4; private last: number;
  constructor(private readonly game: Game, private readonly coffin: () => { x: number; z: number }, private readonly line: Line) {
    const d = (this.last = along(coffin())), put = (role: typeof WU_ROLE, ahead: number, end: { x: number; z: number }): Goes1 => { const at = place(d + ahead), s = new Standing(game.scene, role, { x: at.x, y: high(at.x, at.z), z: at.z - BESIDE, facing: PI / 2 }); game.extras.add(s); game.light.edge?.on(s.body.group); return { s, ahead, d: d + ahead, end }; };
    const wu = put(WU_ROLE, WU, { x: CORNER + 1.5, z: MID + 10.4 }), rain = put(RAIN_TALKS, RAIN, { x: CORNER + 1.5, z: MID + 9.2 }); this.two = [wu, rain]; this.rain = rain.s; this.wu = wu.s; this.rain.speaks = () => this.sings; this.rain.bears = this.wu.bears = 'before'; if (typeof document !== 'undefined') { void wuHead(this.wu.body); void headed(this.rain.body, 'madam-rain'); }
    const all: Sits[] = Array.from({ length: MANY }, (_, i) => ({ at: { x: HEAD, y: -60, z: MID }, facing: PI / 2, pose: i % 3 ? 'listen' : 'fold', holds: [] })); this.behind = new Crowd4(game, all, true); game.extras.add(this.behind);
  }
  tick(dt: number): void {
    const d = along(this.coffin()), jumps = Math.abs(d - this.last) > 3; this.last = d;
    for (const g of this.two) {
      // (they wait for the guards to make way; the officer still stands in the middle, and they go by beside him)
      const stops = this.line.t < HALT.rest + 1.1 ? LANE.guards - 1.2 - (WU - g.ahead) * 0.6 : Infinity, want = Math.min(d + g.ahead, stops), ends = d + g.ahead > CORNER + 8.6; g.d = jumps ? want : Math.max(g.d, Math.min(g.d + 1.8 * dt, want));
      const p = place(g.d), to = ends ? g.end : p.z > MID + 0.2 ? { x: p.x + BESIDE, z: p.z } : { x: p.x, z: p.z - BESIDE }; this.goes(g.s, to, dt, jumps, ends);
    }
    this.behind.people.forEach((p, i) => {
      const to = d - 4.4 - i * 0.62, at = place(to), side = (i % 2 ? 1 : -1) * (0.42 + 0.13 * (i % 3)), x = at.z > MID + 0.2 ? at.x + side : at.x, z = at.z > MID + 0.2 ? at.z : at.z + side, there = to > HEAD, was = { ...p.pos }; Object.assign(p.pos, { x, y: there ? high(x, z) : -60, z });
      const vx = (x - was.x) / dt, vz = (z - was.z) / dt, v = Math.hypot(vx, vz), walks = there && was.y > -50 && v > 0.15 && v < 4; Object.assign(p.vel, walks ? { x: vx, z: vz } : { x: 0, z: 0 }); p.doing = walks ? 'walk' : 'stand'; if (walks) p.facing = turned(p.facing, Math.atan2(vx, vz), 5 * dt);
    });
  }
  private goes(s: Standing, to: { x: number; z: number }, dt: number, jumps: boolean, ends: boolean): void {
    const dx = to.x - s.pos.x, dz = to.z - s.pos.z, m = Math.hypot(dx, dz), step = jumps ? m : Math.min(m, 1.9 * dt); let { facing } = s; const from: Vec = { ...s.pos };
    if (m > 1e-4) { s.pos.x += (dx / m) * step; s.pos.z += (dz / m) * step; } if (step > 0.2 * dt) facing = turned(facing, Math.atan2(dx, dz), 4 * dt); else if (ends) facing = turned(facing, -PI * 0.75, 3 * dt);
    const v = { x: (s.pos.x - from.x) / dt, y: 0, z: (s.pos.z - from.z) / dt }, { pos } = s; s.put(pos.x, pos.z, facing); s.pos.y = high(pos.x, pos.z); if (!jumps) s.st.vel = v;
  }
  stop(): void { for (const { s } of this.two) { this.game.extras.delete(s); s.stop(); } this.game.extras.delete(this.behind); this.behind.stop(); this.game.extras.delete(this); }
}
