// The quiet floor (6.7): "They walk side by side." Zhen and the old lady wait at the head of the old stair, go down it beside him at his own pace, so that
// their talk has somebody who says it, and run on before him when the first floor goes. Their way is the house's own: the pieces of its last stair, as they lie now.
import type { Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { House } from '../../kit/bouts/house';
import type { HeroState } from '../../hero/state';
import { clamp } from '../../core/rng';

/** m: how far beside him she goes, and the old lady beyond her; and how far from the middle of a flight, which is three metres wide, anybody goes */
const APART = 0.95, HERS = 0.75, SIDE = 1.1;
/** m/s: as fast as they go while it is quiet, and when it is not */
const WALK = 3.4, RUN = 5.6;
interface Goes { d: number; /** from the middle of the flight, to the left of the way down (m) */ side: number; at: Vec; facing: number; speed: number }
const goes = (d: number, side: number): Goes => ({ d, side, at: { x: 0, y: 0, z: 0 }, facing: 0, speed: 0 });

export class Beside {
  private readonly far: number[] = []; private side = 0; private set = false; private st: HeroState | null = null;
  private readonly her = goes(2.3, 0.3); private readonly old = goes(3.1, -0.5);
  constructor(private readonly game: Game, private readonly house: House) {}
  private get pieces() { return this.house.apart.section('old').pieces; }
  /** where one is who has come so far down the stair (m), and which way that goes there */
  private on(d: number): { at: Vec; x: number; z: number } {
    const { pieces, far } = this; if (!far.length) { let sum = 0; pieces.forEach((p, i) => { if (i) { const a = pieces[i - 1].top, b = p.top; sum += Math.hypot(b.x - a.x, b.z - a.z); } far.push(sum); }); }
    let i = 1; while (i < far.length - 1 && far[i] < d) i++; const a = pieces[i - 1].top, b = pieces[i].top, u = clamp((d - far[i - 1]) / Math.max(0.01, far[i] - far[i - 1]), 0, 1), x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1;
    return { at: { x: a.x + x * u, y: a.y + (b.y - a.y) * u, z: a.z + z * u }, x: x / l, z: z / l };
  }
  /** how far down the stair he is: looked for near where he was, for the flights lie one over the other */
  private his = 0;
  private finds(): number {
    const p = this.game.hero.pos; let best = Infinity, found = this.his; for (let d = Math.max(0, this.his - 3); d <= this.his + 6; d += 0.2) { const { at } = this.on(d), m = Math.hypot(at.x - p.x, at.z - p.z) + 2 * Math.abs(at.y - p.y); if (m < best) { best = m; found = d; } } return (this.his = found);
  }
  /** Once a picture. Gives back where the old lady is, or null while the two are not on this stair */
  draw(dt: number): { at: Vec; facing: number } | null {
    const { game, house, her, old } = this, { part } = house, { zhen } = game, quiet = part === 'quiet', runs = part === 'old';
    if (!quiet && !runs && part !== 'seam') { if (zhen) zhen.group.visible = false; return null; }
    const d = quiet ? this.finds() : this.his, end = (this.on(0), this.far[this.far.length - 1]);
    if (quiet) {
      const { at, x, z } = this.on(d), p = game.hero.pos, off = clamp((p.x - at.x) * z - (p.z - at.z) * x, -1.4, 1.4); this.side ||= off > 0 ? -1 : 1; if (off * this.side > 0.75) this.side = -this.side;
      const a = clamp(off + this.side * APART, -SIDE, SIDE), b = clamp(a + this.side * HERS, -SIDE, SIDE), ease = 1 - Math.exp(-3 * dt); her.side += (a - her.side) * ease; old.side += (b - old.side) * ease;
      // (whoever has no room beside goes before; and the old lady always a step before the two, or nobody would see who asks)
      this.goes(her, d + 0.35 + 1.4 * Math.max(0, APART - Math.abs(her.side - off)), WALK, dt); this.goes(old, her.d + 0.75 + 0.6 * Math.max(0, HERS - Math.abs(old.side - her.side)), WALK, dt);
    } else if (runs) { this.goes(her, Infinity, RUN, dt); this.goes(old, Infinity, RUN, dt); }
    for (const g of [her, old]) this.stands(g, dt); this.set = true;
    const gone = her.d >= end; if (zhen) { zhen.group.visible = !gone; if (!gone) this.shows(dt); } return gone ? null : { at: old.at, facing: old.facing };
  }
  private goes(g: Goes, to: number, most: number, dt: number): void { const by = clamp(to - g.d, 0, most * dt); g.d += by; }
  private stands(g: Goes, dt: number): void {
    const { at, x, z } = this.on(g.d), to = { x: at.x + z * g.side, y: at.y, z: at.z - x * g.side }, was = { ...g.at }, k = this.set ? 1 - Math.exp(-9 * dt) : 1; for (const a of ['x', 'y', 'z'] as const) g.at[a] += (to[a] - g.at[a]) * k;
    const way = Math.atan2(x, z), turn = Math.atan2(Math.sin(way - g.facing), Math.cos(way - g.facing)); g.facing += this.set ? turn * (1 - Math.exp(-6 * dt)) : turn; g.speed = this.set && dt > 0 ? Math.hypot(g.at.x - was.x, g.at.z - was.z) / dt : 0;
  }
  /** She has the old lady's arm to think of, and the next step; only what she says to him she says to his face */
  private shows(dt: number): void {
    const { game, her, old } = this, { saying } = game, st = (this.st ??= { pos: { ...her.at }, facing: her.facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: false, tied: true }), { pos } = game.hero, s = Math.sin(her.facing), c = Math.cos(her.facing);
    Object.assign(st.pos, her.at); st.facing = her.facing; st.vel.x = s * her.speed; st.vel.z = c * her.speed; const his = saying === 'm6/quiet-floor.left' || saying === 'm6/quiet-floor.open'; st.speak = saying === 'm6/quiet-floor.told' || saying === 'm6/quiet-floor.left' ? 1 : 0;
    st.lookAt = his ? { x: pos.x, y: pos.y + 1.6, z: pos.z } : saying === 'm6/quiet-floor.nice' ? { x: old.at.x, y: old.at.y + 1.45, z: old.at.z } : { x: her.at.x + s * 3, y: her.at.y + 0.2, z: her.at.z + c * 3 }; game.zhen?.update(dt, st);
  }
}
