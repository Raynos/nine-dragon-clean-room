// A roof race on plain grey blocks: test ground, and no part of the city. The other runner is a recording of somebody who really ran
// it by the same rules as the player, so nothing he does is out of reach.
import { CodePad } from '../move/climb-bot';
import type { Climber } from '../move/climber';
import type { Look } from '../actors/mover';
import type { Vec } from '../core/hook';
import type { Solid } from '../core/place';
import { M } from '../metrics';
import type { RaceData } from './race';

/** a roof: its middle, half its size, and how high */
interface Roof { x: number; z: number; hx: number; hz: number; y: number }
const roof = (x: number, z: number, hx: number, hz: number, y: number): Roof => ({ x, z, hx, hz, y });
/** in order. Between two there is a gap along x or z, and the street 12 to 20 m down */
export const ROOFS: readonly Roof[] = [
  roof(0, 0, 5, 8, 14), roof(0, -18.5, 5, 6, 14.6), roof(0, -37.5, 5, 6, 13), roof(17.5, -37.5, 6, 5, 14), roof(37, -37.5, 6, 5, 16),
  roof(37, -56, 6, 6, 15), roof(37, -78, 6, 7, 12), roof(18, -78, 5, 6, 13.5), roof(-1, -78, 7, 7, 15),
];
/** where one leaves a roof and where one comes down on the next: the middles of the two edges */
const cross = (a: Roof, b: Roof): { off: Vec; on: Vec; gap: number } => {
  const alongX = Math.abs(b.x - a.x) > Math.abs(b.z - a.z), s = Math.sign(alongX ? b.x - a.x : b.z - a.z);
  const off = alongX ? { x: a.x + s * a.hx, y: a.y, z: a.z } : { x: a.x, y: a.y, z: a.z + s * a.hz }, on = alongX ? { x: b.x - s * b.hx, y: b.y, z: b.z } : { x: b.x, y: b.y, z: b.z - s * b.hz };
  return { off, on, gap: Math.hypot(on.x - off.x, on.z - off.z) };
};
export const CROSS = ROOFS.slice(1).map((b, i) => cross(ROOFS[i], b));
export const SOLIDS: Solid[] = [{ tone: 'floor', x: 18, y: -0.5, z: -40, hx: 70, hy: 0.5, hz: 80 }, ...ROOFS.map((r): Solid => ({ tone: 'wall', x: r.x, y: r.y / 2, z: r.z, hx: r.hx, hy: r.y / 2, hz: r.hz }))];
export const START: Vec = { x: 0, y: ROOFS[0].y + M.bodySkin, z: 5 };
/** every second roof has a gate */
const GATES = [0, 2, 4, 6, 8];
const gates = GATES.map((n) => ({ at: n ? { x: ROOFS[n].x, y: ROOFS[n].y, z: ROOFS[n].z } : { ...START }, r: 3 }));

/** how long a careful runner stands on each roof (s). A guess, so that a good run beats him and a poor one does not */
const LOOK = 0.3;
/** Runs over them with the stick and the buttons, as a player does */
export class RoofBot {
  readonly pad = new CodePad();
  /** the roof he is on, or in the air to */
  at = 0;
  private jumps = 0;
  private looks = 0;
  /** `flat out`: he sprints all the way. Else only up to an edge, and he stands a moment on every roof to look for the next */
  constructor(private readonly hero: Climber, private readonly flatOut: boolean) {}
  think(look: Look): void {
    const h = this.hero, p = h.pos, { pad } = this, c = CROSS[this.at];
    pad.now += M.tick;
    if (this.jumps && h.grounded && c && Math.abs(p.y - ROOFS[this.at + 1].y) < 0.6) { this.at++; this.jumps = 0; pad.release('jump'); return this.think(look); }
    // (fallen, and set down again at a gate)
    if (h.grounded && this.jumps && p.y > 5) this.jumps = 0;
    const end = gates[gates.length - 1].at, to = !c ? end : this.jumps ? { x: c.on.x + (c.on.x - c.off.x) / c.gap * 2, z: c.on.z + (c.on.z - c.off.z) / c.gap * 2 } : c.off, dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz);
    if (!c && d < 0.5) { pad.world(0, 0, look); pad.release('sprint'); return; }
    // (in line with the jump before the edge: a runner takes a corner early)
    const line = c && !this.jumps ? { x: (c.on.x - c.off.x) / c.gap, z: (c.on.z - c.off.z) / c.gap } : null, short = line ? line.x * dx + line.z * dz : 0, side = line ? Math.abs(line.x * dz - line.z * dx) : 0;
    if (line && side > 0.6 && short > 1) { const k = Math.min(short - 0.5, side * 1.4), tx = dx - line.x * k * 0.5, tz = dz - line.z * k * 0.5, l = Math.hypot(tx, tz) || 1; pad.world(tx / l, tz / l, look); } else pad.world(dx / (d || 1), dz / (d || 1), look);
    if (this.flatOut || (c && !this.jumps && d < 3) || this.jumps) pad.press('sprint'); else pad.release('sprint');
    if (c && !this.jumps && !this.flatOut && (this.looks += M.tick) < LOOK) pad.world(0, 0, look);
    else if (c && !this.jumps && h.grounded && short < 0.35) { pad.press('jump'); this.jumps = 1; this.looks = 0; }
    else if (this.jumps === 1 && !h.grounded && h.vel.y < 0.5) { pad.release('jump'); if (c.gap > 4.5 || ROOFS[this.at + 1].y > ROOFS[this.at].y + 0.8) { pad.press('jump'); } this.jumps = 2; }
  }
}
export interface Path { every: number; at: Vec[] }
/** Runs it once from the start with a real body: where he is, ten times a second, and when he comes to each gate. `after`: he stands
 *  that long first */
export function record(hero: Climber, after = 0, flatOut = false): { times: number[]; path: Path } {
  const bot = new RoofBot(hero, flatOut), look = { yaw: 0, pitch: 0 }, times: number[] = [], path: Path = { every: 0.1, at: [] };
  let next = 1;
  for (let n = 0; next < gates.length && n < 90 / M.tick; n++) {
    const t = n * M.tick, g = gates[next];
    if (n % 6 === 0) path.at.push({ ...hero.pos });
    if (Math.hypot(hero.pos.x - g.at.x, hero.pos.y - g.at.y, hero.pos.z - g.at.z) <= g.r) { times.push(t); next++; }
    if (t < after) continue;
    bot.think(look); hero.tick(bot.pad, look); hero.place.phys.step();
  }
  path.at.push({ ...hero.pos });
  return { times, path };
}
export const race = (times: readonly number[], path?: Path): RaceData => ({
  id: 'test-roofs', name: 'Nine roofs', kind: 'roof', gates,
  legs: GATES.slice(1).map((n, i) => { const mine = CROSS.slice(GATES[i], n), under = ROOFS.slice(GATES[i], n + 1); return { gap: Math.max(...mine.map((c) => c.gap)), slip: Math.max(...under.map((r) => r.y)) }; }),
  rival: { who: 'the kite girl', at: times, path },
});
