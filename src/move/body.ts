// What the Climber does, told to the body that is drawn (src/hero/state.ts). It decides nothing.
import type { Vec } from '../core/hook';
import type { HeroMode, HeroState } from '../hero/state';
import { M } from '../metrics';
import type { Climber } from './climber';
import { draftAt } from './draft';
import { OFF_WALL, type Lip } from './feel-walls';
import { N } from './numbers';

/** seconds the arm keeps the hook's throw after the rope has bitten */
const THROW = 0.3;

/** A thick wall, a projecting roof and a corner can give the same grip.
 *  Feel for the wall at each boot separately, also while crossing a corner. */
function brace(place: Climber['place'], lip: Lip, side: number, height: number): number | null {
  const { x, y, z, nx, nz } = lip;
  const hit = place.phys.cast(x + nx * OFF_WALL - nz * side, y - N.hangDrop + height,
    z + nz * OFF_WALL + nx * side, -nx, 0, -nz, OFF_WALL + .09);
  return hit && hit.nx * nx + hit.nz * nz > .7 ? hit.t - OFF_WALL : null;
}

/** The same contacts for a traveller in a mission and the fighting body
 *  on the street. Clear them explicitly when he lets go. */
export function holds(st: HeroState, h: Pick<Climber, 'vel'> & Partial<Pick<Climber, 'wall' | 'lip' | 'over' | 'edge' | 'place'>>): void {
  const wall = st.mode === 'wallrun' && h.wall;
  const lip = (st.mode === 'hang' || st.mode === 'mantle') && h.lip;
  st.wall = wall ? {
    up: wall.up, side: wall.side,
    gap: (st.pos.x - wall.x) * wall.nx + (st.pos.z - wall.z) * wall.nz,
  } : null;
  st.lip = lip ? { x: lip.x, y: lip.y, z: lip.z, over: h.over ?? 0 } : null;
  if (lip && st.lip && lip.grade) st.lip.grade = lip.grade;
  if (lip && st.lip && h.place) st.lip.brace = { L: brace(h.place, lip, .13, .3), R: brace(h.place, lip, -.1, .12) };
  st.headroom = undefined;
  if (st.mode === 'move' && !st.grounded && h.vel.y > -5 && h.place) {
    const { x, y, z } = st.pos;
    const above = h.place.phys.cast(x, y + 1.35, z, 0, 1, 0, .82);
    if (above && above.ny < -.3) st.headroom = 1.35 + above.t;
  }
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
