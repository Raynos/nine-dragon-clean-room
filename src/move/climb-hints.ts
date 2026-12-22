// The moves of the climb and the fall that he may need a word about, and where each would help him (play/hints.ts).
import type { Hint } from '../play/hints';
import type { Climber, MoveEvent } from './climber';
import { findLip, findWall } from './feel-walls';
import { N } from './numbers';

/** a lip he reaches with a jump and no more (m) */
const JUMP = 3.4;

/** `turned`: how far he has turned the camera (rad), all in all */
export function climbHints(h: Climber, turned: () => number): { hints: Hint[]; heard: (e: MoveEvent) => void; /** once a tick, before the prompts' own */ tick: () => void } {
  const seen = new Set<MoveEvent['type']>(), phys = h.place.phys;
  let vy = 0, was = false, jumped = false, twice = false, holding = false, over = false;
  const tick = (): void => {
    if (holding && h.st === 'mantle') over = true;
    holding = h.st === 'hang' || h.st === 'climb';
    const air = !h.grounded && h.st === 'move', up = h.vel.y - vy > 3;
    if (air && up && h.vel.y > 3) { if (was) twice = true; else jumped = true; }
    was = air; vy = h.vel.y;
  };
  const speed = (): number => Math.hypot(h.vel.x, h.vel.z), foot = (): boolean => h.grounded && h.st === 'move';
  const ahead = (far: number): boolean => findWall(phys, h.pos, Math.sin(h.facing), Math.cos(h.facing), far) !== null;
  /** something in front of him that one plain jump gets his hands on */
  const low = (): boolean => { for (let d = 0.2; d < 2.2; d += 0.5) { const s = Math.sin(h.facing), c = Math.cos(h.facing); if (findLip(phys, { x: h.pos.x + s * d, y: h.pos.y, z: h.pos.z + c * d }, s, c, N.handLow, JUMP, N.handOut)) return true; } return false; };
  /** he looks over a drop that kills (`edge` is there only while he pushes at it) */
  const brink = (): boolean => foot() && !ahead(1.6) && phys.cast(h.pos.x + Math.sin(h.facing) * 1.5, h.pos.y + 0.5, h.pos.z + Math.cos(h.facing) * 1.5, 0, -1, 0, N.fallDeadly + 0.5) === null;
  const held = (): boolean => (h.st === 'hang' || h.st === 'climb') && speed() + Math.abs(h.vel.y) < 0.2;
  const hints: Hint[] = [
    { id: 'walk', way: 'walk', say: 'Walk', can: foot, did: () => foot() && speed() > 2 },
    { id: 'look', way: 'look', say: 'Look round', can: foot, did: () => turned() > 0.6 },
    { id: 'jump', way: 'jump', say: 'Jump. His hands take the edge', can: () => foot() && low(), did: () => jumped },
    { id: 'run', way: 'sprint', say: 'Run', can: () => foot() && speed() > 3, did: () => h.sprinting },
    { id: 'wall-run', way: 'jump', say: 'Run at the wall, jump, and keep going', can: () => foot() && ahead(3) && !low(), did: () => seen.has('wallrun') },
    { id: 'hook', way: 'grapple', say: 'Throw the hook at the marked point', can: () => h.hook !== null && h.st === 'move', did: () => h.st === 'zip' },
    { id: 'leap', way: 'jump', say: 'Leap off. The stick says where to', can: held, did: () => over || seen.has('leap') },
    { id: 'jump-twice', way: 'jump', say: 'Jump again in the air', can: brink, did: () => twice },
    { id: 'glide', way: 'glide', say: 'in the air to open the umbrella', can: () => h.umbrella && brink(), did: () => h.st === 'glide' },
    { id: 'air-dash', way: 'dodge', say: 'Dash in the air', can: brink, did: () => seen.has('airdash') },
  ];
  return { hints, tick, heard: (e) => { seen.add(e.type); } };
}
