// What the Climber does, told to the body that is drawn (src/hero/state.ts). It decides nothing.
import type { Vec } from '../core/hook';
import type { HeroMode, HeroState } from '../hero/state';
import { M } from '../metrics';
import type { Climber } from './climber';
import { draftAt } from './draft';

/** seconds the arm keeps the hook's throw after the rope has bitten */
const THROW = 0.3;

export function bodyState(h: Climber, at: Vec, more: Partial<HeroState> = {}): HeroState {
  const throwing = h.zip && h.zip.t < Math.max(M.grappleWindup, THROW) ? { name: 'hookFire' as const, t: h.zip.t } : null;
  const mode: HeroMode = h.st === 'dead' ? 'dive' : h.st;
  // in a long fall he looks where he will land
  const look = h.ending && h.drop > 5 ? h.ending.at : h.edge ? { x: at.x + h.edge.x * 1.4, y: at.y - 3, z: at.z + h.edge.z * 1.4 } : null;
  return {
    pos: at, facing: h.facing, vel: h.vel, grounded: h.grounded, mode, sprinting: h.sprinting,
    wind: mode === 'glide' || mode === 'dive' ? draftAt(at, h.place.rising(at), { x: 0, y: 0, z: 0 }) : null,
    hookTarget: h.zip?.a ?? h.hook ?? null, action: throwing, armed: false, travelling: false, lookAt: look, gaze: look,
    // (Hero.update keeps what a state leaves out, so all three are always said)
    wall: h.wall ? { up: h.wall.up, side: h.wall.side } : null,
    lip: h.lip && (h.st === 'hang' || h.st === 'mantle') ? { x: h.lip.x, y: h.lip.y, z: h.lip.z, over: h.over } : null,
    teeter: !!h.edge && h.edge.t > 0.1 && Math.hypot(h.vel.x, h.vel.z) < 0.6,
    ...more,
  };
}
