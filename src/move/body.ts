// What the Climber does, told to the body that is drawn (src/hero/state.ts). It decides nothing.
import type { Vec } from '../core/hook';
import type { HeroMode, HeroState } from '../hero/state';
import { M } from '../metrics';
import type { Climber } from './climber';
import { draftAt } from './draft';

/** seconds the arm keeps the hook's throw after the rope has bitten */
const THROW = 0.3;

/** The same contacts for a traveller in a mission and the fighting body
 *  on the street. Clear them explicitly when he lets go. */
export function holds(st: HeroState, h: Pick<Climber, 'vel'> & Partial<Pick<Climber, 'wall' | 'lip' | 'over' | 'edge'>>): void {
  const wall = st.mode === 'wallrun' && h.wall;
  const lip = (st.mode === 'hang' || st.mode === 'mantle') && h.lip;
  st.wall = wall ? { up: wall.up, side: wall.side } : null;
  st.lip = lip ? { x: lip.x, y: lip.y, z: lip.z, over: h.over ?? 0 } : null;
  st.teeter = !!h.edge && h.edge.t > .1 && Math.hypot(h.vel.x, h.vel.z) < .6;
}

export function bodyState(h: Climber, at: Vec, more: Partial<HeroState> = {}): HeroState {
  const throwing = h.zip && h.zip.t < Math.max(M.grappleWindup, THROW) ? { name: 'hookFire' as const, t: h.zip.t } : null;
  const mode: HeroMode = h.st === 'dead' ? 'dive' : h.st;
  // in a long fall he looks where he will land
  const look = h.ending && h.drop > 5 ? h.ending.at : h.edge ? { x: at.x + h.edge.x * 1.4, y: at.y - 3, z: at.z + h.edge.z * 1.4 } : null;
  const st: HeroState = {
    pos: at, facing: h.facing, vel: h.vel, grounded: h.grounded, mode, sprinting: h.sprinting,
    wind: mode === 'glide' || mode === 'dive' ? draftAt(at, h.place.rising(at), { x: 0, y: 0, z: 0 }) : null,
    hookTarget: h.zip?.a ?? h.hook ?? null, action: throwing, armed: false, travelling: false, lookAt: look, gaze: look,
  };
  holds(st, h);
  return Object.assign(st, more);
}
