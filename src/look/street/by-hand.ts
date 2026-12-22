// What a street gets by hand, after the kit has dressed it: pieces of the art catalogue, each where somebody would have put it. The list goes by the
// plan's name, so whoever takes a street with streetLook() gets them by themselves.
// Nothing stands in the free way (tests/look/by-hand.test.ts holds that), and what is large stops feet and light.
import * as THREE from 'three/webgpu';
import { STREET, openStreet, type StreetName } from '../catalogue/red-door';
import { Green } from '../green/green';
import type { Turned } from '../light/boxes';

type V3 = readonly [number, number, number];
/** `turn` in degrees: 0 faces +z, 90 faces +x. `small`: it hangs, lies on something or is thin, and nothing stops at it */
export interface Placed { name: StreetName; at: V3; turn: number; small?: boolean }
const FOOT = -7.82, WALL = 4.4;
export const BY_HAND: Readonly<Record<string, readonly Placed[]>> = {
  // mission 3's stair, from its foot: he starts at z 41 and looks up towards z 0
  'stair-street': [
    // the barber's, on the left, and a gate with two lanterns before the next house's door
    { name: 'barber-pole', at: [-WALL + .02, FOOT + 1.5, 34.2], turn: 90, small: true }, { name: 'lantern-gate', at: [-WALL + .29, FOOT, 41.8], turn: 90, small: true },
    // tonight's plays: a stand at the foot of the steps, and bills beside the doors
    { name: 'poster-stand', at: [-WALL + .28, FOOT, 29.1], turn: 84 }, { name: 'opera-poster', at: [WALL - .02, FOOT + 1.15, 38.3], turn: -90, small: true }, { name: 'opera-poster', at: [WALL - .02, FOOT + 1.2, 33.4], turn: -90, small: true }, { name: 'opera-poster', at: [-WALL + .02, FOOT + 1.15, 44.6], turn: 90, small: true },
    // coloured lanterns along the shops on the right
    { name: 'lantern-string', at: [WALL - .32, FOOT + 2.75, 37.6], turn: -90, small: true }, { name: 'lantern-string', at: [WALL - .32, FOOT + 2.75, 40.4], turn: -90, small: true },
    // behind him, where the way ends: somebody's table with the tea still on it, and their washing
    { name: 'round-table', at: [2.75, FOOT, 45.5], turn: 20 }, { name: 'teapot', at: [2.62, FOOT + .798, 45.42], turn: -40, small: true }, { name: 'carved-stool', at: [1.95, FOOT, 46.05], turn: 35, small: true }, { name: 'carved-stool', at: [3.55, FOOT, 44.85], turn: -20, small: true }, { name: 'washing-line', at: [-2.7, FOOT, 46.4], turn: 4 },
  ],
};
/** what of it stands in the way of feet and light */
export const handSolids = (plan: string): (Turned & { yaw: number })[] => (BY_HAND[plan] ?? []).filter((q) => !q.small).map(({ name, at, turn }) => { const [w, h, d] = STREET[name].size as [number, number, number], yaw = turn * Math.PI / 180; return { x: at[0], y: at[1] + h / 2, z: at[2], hx: w / 2, hy: h / 2, hz: d / 2, yaw, rot: { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) } }; });
/** All of it as one mesh, one draw; nothing for a street without a list */
export async function handMesh(plan: string): Promise<THREE.Mesh | null> {
  const list = BY_HAND[plan]; if (!list) return null; const props = await openStreet(), g = new Green(); for (const { name, at, turn } of list) g.at(at, turn, () => { props.put(g, name); }); return props.mesh(g);
}
/** The same for whoever can't wait */
export function byHand(plan: string): THREE.Group { const g = new THREE.Group(); g.name = 'ByHand'; void handMesh(plan).then((m) => { if (m) g.add(m); }); return g; }
