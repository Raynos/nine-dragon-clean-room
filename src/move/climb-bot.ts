// Somebody who knows the way up the yard's tower and plays it with a pad: the same stick and buttons a person has.
// The tests climb with it, and the page films it (?bot=1).
import type { Controls, Look, MoveAction } from '../actors/mover';
import { M } from '../metrics';
import type { Climber } from './climber';

/** a pad nobody holds: pressed by code, on the game's clock */
export class CodePad implements Controls {
  move = { x: 0, y: 0 };
  now = 0;
  private readonly down = new Map<MoveAction, number>();
  private readonly pressed = new Map<MoveAction, number>();
  press(a: MoveAction): void { if (!this.down.has(a)) { this.down.set(a, this.now); this.pressed.set(a, this.now); } }
  release(a: MoveAction): void { this.down.delete(a); }
  isHeld(a: MoveAction): boolean { return this.down.has(a); }
  heldFor(a: MoveAction): number { const t = this.down.get(a); return t === undefined ? 0 : this.now - t; }
  consume(a: MoveAction, buffer = 0.16): boolean {
    const t = this.pressed.get(a);
    if (t === undefined || this.now - t > buffer) return false;
    this.pressed.delete(a);
    return true;
  }
  /** the stick in the world (x east, z south), for a camera that looks this way */
  world(x: number, z: number, look: Look): void {
    const s = Math.sin(look.yaw), c = Math.cos(look.yaw);
    this.move.x = c * x - s * z; this.move.y = -s * x - c * z;
  }
}

export interface Leg {
  how: 'up' | 'along' | 'holds' | 'hook' | 'cornice';
  /** where he takes his run from (or takes hold), and the way he runs */
  from: { x: number; z: number }; dir: { x: number; z: number };
  /** the jump is pressed when he has come this far along `dir` from `from` (m) */
  jump: number;
  /** 'along': a lean into the wall */
  lean?: { x: number; z: number };
  /** he is there: standing, at least this high, and past this on `dir` */
  y: number; past?: number;
}

const T = 12;
/** the way up the tower of yard.ts */
export const TOWER: Leg[] = [
  { how: 'up', from: { x: -8.5, z: 24 }, dir: { x: 0, z: -1 }, jump: 6.6, y: 5.7 },
  { how: 'up', from: { x: -11.3, z: T + 1.3 }, dir: { x: 1, z: 0 }, jump: 3.4, y: 13.2 },
  { how: 'along', from: { x: -4.5, z: T + 0.5 }, dir: { x: 1, z: 0 }, jump: 3.2, lean: { x: 0, z: -0.45 }, y: 12.9, past: 14.5 },
  { how: 'holds', from: { x: 15, z: 3.75 }, dir: { x: -1, z: 0 }, jump: 0, y: 33.4 },
  { how: 'hook', from: { x: 12.8, z: 2.2 }, dir: { x: 0, z: -1 }, jump: 0, y: 44.9 },
  { how: 'cornice', from: { x: 12.6, z: -T - 0.75 }, dir: { x: -1, z: 0 }, jump: 0, y: 45.5, past: 15.2 },
  { how: 'up', from: { x: -2.6, z: -T - 1.5 }, dir: { x: -1, z: 0 }, jump: 2.7, y: 52.9 },
  { how: 'holds', from: { x: -15, z: -7.25 }, dir: { x: 1, z: 0 }, jump: 0, y: 74.9 },
  { how: 'along', from: { x: -T - 0.5, z: -9.4 }, dir: { x: 0, z: 1 }, jump: 4.6, lean: { x: 0.45, z: 0 }, y: 74.3, past: 15.3 },
  { how: 'up', from: { x: -15.1, z: T + 1.5 }, dir: { x: 1, z: 0 }, jump: 0.9, y: 81.7 },
  { how: 'hook', from: { x: -9, z: T + 1.6 }, dir: { x: 1, z: 0 }, jump: 0, y: 92.3 },
  { how: 'up', from: { x: 0, z: T + 4.6 }, dir: { x: 0, z: -1 }, jump: 1.9, y: 99.9 },
];

/** no leg takes him half so long (s) */
const STUCK = 25;

export class ClimbBot {
  readonly pad = new CodePad();
  leg = 0;
  /** legs begun again after a miss */
  misses = 0;
  private phase: 'walk' | 'run' | 'air' = 'walk';
  private t = 0;
  private jumps = 0;
  /** seconds since he last got further, and where he begins again when that is too long */
  private stuck = 0;
  again = 0;
  onAgain: (() => void) | null = null;
  private readonly start: { at: Climber['pos']; facing: number };
  constructor(readonly hero: Climber, readonly legs: readonly Leg[] = TOWER) { this.start = { at: { ...hero.pos }, facing: hero.facing }; }
  get done(): boolean { return this.leg >= this.legs.length; }

  /** before each tick of the hero */
  think(look: Look): void {
    const h = this.hero, p = h.pos, pad = this.pad, l = this.legs[this.leg];
    pad.now += M.tick; this.t += M.tick;
    if (!l) { pad.world(0, 0, look); return; }
    // down at the foot of it, or against a wall for good: from the beginning
    if ((this.stuck += M.tick) > STUCK && !h.dead) {
      for (const a of ['jump', 'dodge', 'grapple', 'sprint'] as const) pad.release(a);
      h.teleport(this.start.at, this.start.facing); this.leg = 0; this.stuck = 0; this.again++; this.to('walk'); this.onAgain?.(); return;
    }
    const along = (p.x - l.from.x) * l.dir.x + (p.z - l.from.z) * l.dir.z;
    if (h.grounded && h.st === 'move' && p.y >= l.y && this.phase !== 'walk' && this.t > 0.2 && (l.past === undefined || along > l.past - 1.2)) { this.leg++; this.stuck = 0; this.to('walk'); return; }
    // he missed: again
    if (this.phase === 'air' && this.t > 0.6 && h.grounded && h.st === 'move') { this.misses++; this.to('walk'); }
    if (this.phase === 'walk') {
      pad.release('jump');
      const dx = l.from.x - p.x, dz = l.from.z - p.z, d = Math.hypot(dx, dz), slow = Math.min(1, Math.max(0.2, d / 1.4));
      if (d > 0.22 && h.grounded) pad.world((dx / d) * slow, (dz / d) * slow, look); else pad.world(0, 0, look);
      if (d <= 0.22 && Math.hypot(h.vel.x, h.vel.z) < 0.8 && this.t > 0.25) this.to('run');
      return;
    }
    const lean = l.lean ?? { x: 0, z: 0 };
    if (l.how === 'holds') { pad.world(l.dir.x, l.dir.z, look); if (h.st === 'climb') { pad.move.x = 0; pad.move.y = 1; } return; }
    if (l.how === 'hook') {
      pad.world(l.dir.x * 0.3, l.dir.z * 0.3, look);
      if (this.phase === 'run' && h.hook && this.t > 0.35) { pad.press('grapple'); this.to('air'); } else if (this.phase === 'air') { pad.world(0, 0, look); pad.release('grapple'); }
      return;
    }
    if (l.how === 'cornice') return this.cornice(l, look);
    // up a side, or along a wall
    if (this.phase === 'run') {
      pad.world(l.dir.x, l.dir.z, look);
      if (along >= l.jump) { pad.press('jump'); this.jumps = 1; this.to('air'); }
      return;
    }
    const tired = this.t > 0.3;
    if (l.how === 'up') {
      pad.world(l.dir.x, l.dir.z, look);
      if (this.jumps === 1 && tired) pad.release('jump');
      // the second one at the top of the run up the wall, or of the first jump if there was none
      const top = h.st === 'wallrun' ? (h.wall?.t ?? 0) > 0.5 : h.st === 'move' && this.t > 0.36 && !h.wall && h.vel.y < 1 && h.vel.y > -7;
      if (this.jumps === 1 && top && !h.grounded) { pad.release('jump'); pad.press('jump'); this.jumps = 2; }
      return;
    }
    // along: leaning into the wall till the run is nearly over, then off it and on
    const run = h.st === 'wallrun';
    if (run || (this.jumps === 1 && this.t < 0.45)) pad.world(l.dir.x * 0.9, l.dir.z * 0.9, look), pad.world(l.dir.x * 0.9 + lean.x, l.dir.z * 0.9 + lean.z, look); else pad.world(l.dir.x - lean.x * 0.25, l.dir.z - lean.z * 0.25, look);
    if (this.jumps === 1 && tired) pad.release('jump');
    if (this.jumps === 1 && run && (h.wall?.far ?? 0) > 6.6) { pad.press('jump'); this.jumps = 2; this.t = 0.5; }
  }
  /** a jump on to it, hand over hand to its end, and off */
  private cornice(l: Leg, look: Look): void {
    const h = this.hero, p = h.pos, pad = this.pad;
    if (this.phase === 'run') { pad.world(-0.9, 0.3, look); if (p.x < T + 0.5) { pad.press('jump'); this.jumps = 1; this.to('air'); } return; }
    if (h.st === 'hang') {
      pad.release('jump');
      // (on its end, first round the corner)
      if (Math.sin(h.facing) < -0.7) pad.world(0, -1, look); else pad.world(-1, 0, look);
      if (p.x < -2.6 && this.jumps < 2) { this.jumps = 2; pad.press('dodge'); }
      return;
    }
    if (this.jumps >= 2) { pad.release('dodge'); pad.world(-0.6, -0.3, look); } else pad.world(-0.5, 0.86, look);
    void l;
  }
  private to(phase: ClimbBot['phase']): void { this.phase = phase; this.t = 0; if (phase !== 'air') this.jumps = 0; }
}
