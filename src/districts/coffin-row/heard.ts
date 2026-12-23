// What is heard on the way up through the three homes (src/zone/open/over-beds.ts asks). The words are in remarks.ts.
import type { Heard } from '../../zone/open/over-beds';
import { homeAt, Remarks } from './remarks';
import { into } from './where';

export const heard: Heard = (day) => { const says = new Remarks(day); return (at, dt) => { const p = into(at); if (p.y > 8.4 || Math.abs(p.x) > 5) says.left(); return says.at(homeAt(p.x, p.y, p.z), dt); }; };
