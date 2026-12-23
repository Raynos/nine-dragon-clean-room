// What the tea seller says when he first comes to the counter: how somebody like him got in, though the round gate is shut. Nobody has a name, nothing is voiced, nothing
// here is story (src/zone/open/over-beds.ts asks).
import type { Heard } from '../../zone/open/over-beds';
import { shut } from './gate';
import { Y } from './where';

/** one a visit, another each day; none once the round gate stands open */
export const LINES: readonly string[] = ['The round gate is for guests. You came in with the water, like me.', 'In by the gardeners\' door? Then you know what tea costs up here.'];
const COUNTER = { x: 226.42, z: -127.12, near: 3.4 } as const;
export const heard: Heard = (day) => { let said = false; return (at) => {
  const d = Math.abs(at.y - Y) > 2 ? Infinity : Math.hypot(at.x - COUNTER.x, at.z - COUNTER.z); if (said && d > 40) said = false; if (said || d > COUNTER.near || !shut()) return null; said = true; return LINES[day % LINES.length]!;
}; };
