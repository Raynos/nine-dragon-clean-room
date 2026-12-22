// Somebody who runs from the guards by himself, with the stick and the buttons as anybody has them: for the film, and to try the page
// (?show=crowd | home | caught). He knows the way; the guards do not know that he does.
import type { Vec } from '../../src/core/hook';
import { angDiff } from '../../src/core/rng';
import type { Chase, Phase } from '../../src/guards/chase';
import type { Deed } from '../../src/guards/rules';
import { M } from '../../src/metrics';
import type { Page } from '../../src/page/engine';
import { INNS, KNOTS, level } from './town';

export type Step = { deed: Deed } | { wait: number } | { until: Phase; most: number } | { go: Vec; pace: 'walk' | 'run' | 'sprint' } | { over: number };
const inn = INNS.find((r) => r.likes && r.y === level(5))!, knot = KNOTS[2];
export const SHOWS: Readonly<Record<string, readonly Step[]>> = {
  // up the stair to the next street, and into the people who stand there
  crowd: [{ wait: 1.2 }, { deed: 'theft' }, { until: 'hunt', most: 8 }, { go: { x: 5, y: level(6), z: -11 }, pace: 'sprint' }, { go: { x: knot.x + 0.3, y: knot.y, z: knot.z }, pace: 'walk' }, { over: 40 }, { wait: 3 }],
  home: [{ wait: 1 }, { deed: 'theft' }, { until: 'hunt', most: 10 }, { go: { x: inn.x, y: inn.y, z: inn.z + 0.5 }, pace: 'run' }, { over: 60 }, { wait: 3 }],
  caught: [{ wait: 1 }, { deed: 'theft' }, { until: 'hunt', most: 10 }, { go: { x: -8, y: level(5), z: 13 }, pace: 'walk' }, { over: 60 }, { wait: 3 }],
};
export class Pilot {
  private i = 0; private t = 0; private way: Vec[] | null = null; private readonly move = { x: 0, y: 0 };
  constructor(private readonly steps: readonly Step[], private readonly page: Page, private readonly chase: Chase, private readonly did: (d: Deed) => void) {
    const { input } = page, update = input.update.bind(input); input.update = (now: number) => { update(now); this.think(); input.move.x = this.move.x; input.move.y = this.move.y; };
  }
  get done(): boolean { return this.i >= this.steps.length; }
  private think(): void {
    const { move, page, chase } = this, step = this.steps[this.i], { hero, cam } = page; move.x = move.y = 0; if (!step || page.held) return; this.t += M.tick;
    const next = (): void => { this.i++; this.t = 0; this.way = null; page.input.set('dodge', false); };
    if ('deed' in step) { this.did(step.deed); next(); return; }
    if ('wait' in step) { if (this.t > step.wait) next(); return; }
    if ('until' in step) { if (chase.phase === step.until || this.t > step.most) next(); return; }
    if ('over' in step) { if (!chase.on_ && chase.phase !== 'held' || this.t > step.over) next(); return; }
    this.way ??= page.nav.path(hero.pos, step.go, Infinity)?.slice() ?? []; const p = hero.pos; while (this.way.length && Math.hypot(this.way[0].x - p.x, this.way[0].z - p.z) < 0.35) this.way.shift();
    const to = this.way[0]; if (!to) { next(); return; } if (step.pace === 'sprint' && !page.input.isHeld('dodge')) page.input.set('dodge', true);
    const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz) || 1, k = step.pace === 'walk' ? 0.34 : 1, x = dx / d * k, z = dz / d * k, s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); move.x = c * x - s * z; move.y = -s * x - c * z;
    cam.yaw += angDiff(cam.yaw, Math.atan2(-dx, -dz)) * Math.min(1, M.tick * 2.6);
  }
}
