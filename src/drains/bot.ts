// Somebody who plays the drains by the flame alone, for the tests and the film. At a fork he stands still, looks at the flame,
// and takes the way it leans back from. When it shrinks he turns round. In the shaft he ties the four ropes and gets out of the way.
import type { Look } from '../actors/mover';
import { M } from '../metrics';
import { CodePad } from '../move/climb-bot';
import type { Hands } from '../play/ask';
import type { DrainGame } from './game';
import { BOTTOM, FORK, GRATE, RINGS, RUNGS, SHAFT } from './ground';

/** what he may know of the flame */
export interface Seen { x: number; z: number; tall: number }
interface Way { name: string; door: readonly [number, number]; end: readonly [number, number] }
/** the openings he sees at each fork. Which one is right is not said here */
export const FORKS: readonly { stand: readonly [number, number]; ways: readonly Way[] }[] = [
  { stand: [FORK.x, FORK.z], ways: [{ name: 'west', door: [-6, 7], end: [-32, 7] }, { name: 'east', door: [6, 7], end: [9.5, 7] }] },
  { stand: [9.6, 50.6], ways: [{ name: 'pit', door: [1.5, 51], end: [-31, 51] }, { name: 'north', door: [8, 57], end: [8, 87] }, /* close to the wall: water falls in the middle */ { name: 'shaft', door: [15, 50.05], end: [37, 50.05] }] },
];
const SMALL = 0.75;

export class DrainBot {
  readonly pad = new CodePad();
  /** tunnels he turned back from, in order */
  readonly wrong: string[] = [];
  done = false; doing = '';
  private readonly plan: Generator<void>;
  private look!: Look;
  /** `first`: he goes in here before he looks, and does not heed the flame until he has coughed, for the film to show what comes of it */
  constructor(private readonly game: DrainGame, private readonly read: () => Seen, private readonly first: readonly string[] = []) { this.plan = this.go(); }
  readonly hands: Hands = { held: (b) => b === 'interact' && this.pressing, hit: (b) => b === 'interact' && this.pressing };
  private pressing = false; private coughs = 0;

  /** before each tick */
  think(look: Look): void { this.pad.now += M.tick; this.look = look; this.pad.world(0, 0, look); this.pressing = false; if (this.game.breath.coughs) this.coughs++; if (this.plan.next().done) this.done = true; }

  private *stand(secs: number): Generator<void> { for (let t = 0; t < secs; t += M.tick) yield; }
  /** he stands, and looks to one side and to the other */
  private *round(): Generator<void> { const { yaw } = this.look; for (let t = 0; t < 3; t += M.tick) { this.look.yaw = yaw + 0.5 * Math.sin((2 * Math.PI * t) / 3); yield; } this.look.yaw = yaw; }
  /** true once he is there; false when the flame got small on the way, or he had no more time */
  private *to([x, z]: readonly [number, number], heed: boolean | 'late' = false, most = 40, near = 0.35): Generator<void, boolean> {
    for (let t = 0; t < most; t += M.tick) {
      const p = this.game.hero.pos, dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
      if (d < near) return true;
      if (heed === 'late' ? this.coughs > 0 : heed && this.read().tall < SMALL) return false;
      const k = Math.min(1, Math.max(0.25, d / 1.5)); this.pad.world((dx / d) * k, (dz / d) * k, this.look); yield;
    }
    return false;
  }
  private *go(): Generator<void> {
    if (this.game.hero.pos.z < -1) {
      this.doing = 'holds the lamp to the grating'; yield* this.to([GRATE.stand.x, GRATE.stand.z], false, 12, 0.3); yield* this.stand(0.6);
      for (let t = 0; t < 4 && !this.game.knows; t += M.tick) { this.pressing = true; yield; }
      yield* this.stand(2.4); yield* this.to([0, 0], false, 12);
    }
    // (put down at the shaft, he has no forks to choose at)
    if (this.game.hero.pos.x < SHAFT.x0 - 6) for (const { stand, ways } of FORKS) {
      this.doing = 'looks at the flame'; yield* this.to(stand); yield* this.round();
      const s = this.read(), way = (w: Way): number => { const dx = w.door[0] - stand[0], dz = w.door[1] - stand[1]; return this.first.includes(w.name) ? 9 : -(dx * s.x + dz * s.z) / Math.hypot(dx, dz); };
      for (const w of [...ways].sort((a, b) => way(b) - way(a))) {
        this.doing = `goes ${w.name}`; yield* this.to(w.door);
        if (yield* this.to(w.end, this.first.includes(w.name) ? 'late' : true)) break;
        this.doing = `turns back from ${w.name}`; this.wrong.push(w.name); yield* this.stand(0.5); yield* this.to(w.door); yield* this.to(stand);
      }
    }
    yield* this.shaft();
  }
  private *shaft(): Generator<void> {
    for (let i = 0; i < RINGS.length; i++) {
      const { stand } = RINGS[i];
      this.doing = `goes down to ring ${i + 1}`; yield* this.down(stand.y, stand.z);
      this.doing = `ties ring ${i + 1}`; yield* this.to([stand.x, stand.z], false, 4, 0.5);
      for (let t = 0; t < 5 && !this.game.tied.has(i); t += M.tick) { this.pressing = true; yield; }
      yield* this.stand(0.4);
    }
    // down the last of it, off to the side, and there he watches
    this.doing = 'gets down and stands aside'; yield* this.down(BOTTOM, 47); yield* this.to([44, 47], false, 8); yield* this.to([50.8, 46], false, 12);
    this.doing = 'watches'; this.pad.world(-0.2, 0.2, this.look); yield; for (;;) { if (this.game.people.through === this.game.people.people.length) return; yield; }
  }
  /** by the rungs, from where he stands, to that height, and off them to that side */
  private *down(y: number, z: number): Generator<void> {
    const { hero } = this.game, { pad } = this, wall = (): void => pad.world(-1, 0, this.look);
    for (let tries = 0; tries < 4 && !(hero.grounded && Math.abs(hero.pos.y - y) < 0.7); tries++) {
      if (hero.pos.x < SHAFT.x0) {
        // over the lip, and on to the rungs
        yield* this.to([SHAFT.x0 - 0.9, RUNGS.z], false, 8, 0.15); yield* this.stand(0.4);
        for (let t = 0; t < 1 && hero.st === 'move'; t += M.tick) { this.pressing = true; yield; }
        for (let t = 0; t < 2 && hero.st === 'mantle'; t += M.tick) yield;
      } else {
        // off the ledge's end, close to the wall
        const from = Math.sign(RUNGS.z - hero.pos.z); yield* this.to([SHAFT.x0 + 0.5, RUNGS.z - from * 1.5], false, 6, 0.2);
        for (let t = 0; t < 2 && hero.grounded; t += M.tick) { pad.world(0, from * 0.5, this.look); yield; }
      }
      for (let t = 0; t < 2 && hero.st !== 'climb'; t += M.tick) { wall(); yield; }
      for (let t = 0; t < 12 && hero.st === 'climb' && hero.pos.y > y + 1.1; t += M.tick) { pad.move.x = 0; pad.move.y = -1; yield; }
      if (hero.st !== 'climb') continue;
      const side = Math.sign(z - RUNGS.z); pad.press('jump');
      for (let t = 0; t < 2.5 && !(t > 0.2 && hero.grounded); t += M.tick) { pad.world(0, t < 0.35 ? side : 0, this.look); if (t > 0.1) pad.release('jump'); yield; }
      pad.release('jump');
    }
  }
}
