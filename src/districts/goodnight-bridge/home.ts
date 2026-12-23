// The house of the Tongs, in the low house between the red gate and the gap: one room one can walk into, over the edge of the bridge. The square lies to the
// south under its back wall. Hers is the half at the door, and it has its light from below, through the cracks between the boards; his is the half at the back
// wall, with a lamp over it. What moves in it or changes (the line, the mat, the fourth chair, the kettle) belongs to their story, not to the house.
import type * as THREE from 'three/webgpu';
import { openHome, type HomeName } from '../../look/catalogue/home';
import { Green } from '../../look/green/green';
import type { Block } from '../../look/kit/block';
import { dyed, p, plain, WOOD } from '../../look/things/make';
import { facade } from '../../look/street/dress';
import { hut, hutBoxes, inHut, type Hut } from '../../look/street/hut';
import { DECK, HOMES, MID } from './where';

const H = HOMES[0]!, WALL = .26, X0 = H.x0 + .05, X1 = H.x1 - WALL, Q = (H.from + H.to) / 2;
/** its ground floor. The storey over it and the roof stay what they were */
export const ROOM: Hut = {
  at: [(X0 + X1) / 2, DECK, MID + Q], size: [X1 - X0, H.to - H.from, 3],
  openings: [{ side: 'n', at: -.7, wide: 1.25, high: 2.3 }, { side: 'n', at: 2.1, wide: 1.6, low: .95, high: 2.15 }],
  outer: { scan: 'wood-planks', tint: [.34, .5, .46], wet: .45, grime: .7 }, inner: { scan: 'plaster-teal', tint: [.92, .84, .68], grime: .5 }, floor: { scan: 'wood-planks', tint: [.72, .5, .34], grime: .45 }, roof: { scan: 'wood-dark', tint: [.6, .5, .42], grime: .6 }, frame: { scan: 'wood-dark', tint: [.5, .2, .13], grime: .4 },
};
/** west of this wall (from the middle of the floor, along the bridge) nobody gets: the stair to the people upstairs, who have a door of their own */
const PARTY = -1.95, /** the back wall's second skin */ SKIN = .2;
/** the room as one walks in it, from the middle of its floor: x along the bridge, z towards the gorge */
export const INSIDE = { x0: PARTY + .05, x1: (X1 - X0) / 2 - .16, z0: -(H.to - H.from) / 2 + .16, z1: (H.to - H.from) / 2 - .16 } as const;
/** where the line was in the first year, a hand's width, and where it is now, after eleven */
export const LINE = { first: 0, hand: .15, now: 11 * .15 } as const;
/** the lamp over his half: their story puts it out, and the house keeps to that (look.ts) */
export const HIS = { lit: true, at: [1.5, 2.05, 2.25] as const };
/** a place in the room, as the city has it */
export const inRoom = (x: number, z: number, up = 0): { x: number; y: number; z: number } => ({ x: ROOM.at[0] + x, y: DECK + .03 + up, z: ROOM.at[2] + z });

/** from the art set: from the middle of the floor, its turn, how high it stands, and half its size where one would walk into it */
const STANDS: readonly (readonly [HomeName, x: number, z: number, turn: number, up?: number, stops?: readonly [hx: number, hz: number, high: number]])[] = [
  ['wardrobe', 3.68, .55, 270, 0, [.29, .56, 1.65]], ['bedside', 3.7, -.42, 270, 0, [.22, .27, .44]],
  ['cane-chair', 1.02, -.62, 80], ['cane-chair', 2.5, -.5, 275], ['cane-chair', 1.8, .2, 185],
  ['gas-stove', -1.55, -2.35, 90, .78], ['teacups', 1.55, -.5, 20, .76], ['wall-shelf', -1.76, -2.35, 90, 1.6], ['rice-cooker', -1.6, -1.75, 90, .78], ['alarm-clock', 3.7, -.42, 280, .44], ['curtain', 2.1, -2.93, 0, 1.12],
];
const TABLE = { x: 1.76, z: -.55, hx: .5, hz: .42, high: .76 } as const, COUNTER = { x: -1.6, z: -2.2, hx: .28, hz: .75, high: .78 } as const, BED = { x: 2.98, z: -2.42, hx: .98, hz: .5, high: .46 } as const;
/** his, on its end against the party wall: by day he has no room for it otherwise */
const ON_END = { x: -1.72, z: 2.45, hx: .16, hz: .44, high: 1.95 } as const;

export function home(b: Block): void {
  hut(b, ROOM); const s = b.walls, { z0, z1, x1 } = INSIDE;
  s.at(ROOM.at, 0, () => {
    const TOP = p('wood-planks', [.95, .6, .36], { grime: .4, wet: .2 }), LEG = p('wood-dark', [.6, .42, .3]), SHEET = dyed([.5, .46, .38], { grime: .25 }), INNER = ROOM.inner, IRON = p('metal-flaking', [.42, .46, .44], { grime: .6 });
    s.box([PARTY - .05, 0, z0], [PARTY + .05, 3, z1], INNER);
    // the evening sun stands behind the house, and one thin wall lets it through at the corners
    s.box([-(X1 - X0) / 2, -.2, z1 + .16], [(X1 - X0) / 2 + WALL, 3.14, z1 + .16 + SKIN], ROOM.outer);
    // the light of the giant screen under the bridge comes up between the boards of her half: a board's width apart, here and there, and no crack as long as the
    // room. In his half they are there as well, but he has a lamp
    for (let k = 0, z = z0 + .24; z < z1 - .1; k++, z += .21) for (let x = PARTY + .15 + (k * 7 % 5) * .31; x < x1 - .4; x += 1.5 + (k * 3 % 4) * .33) { const long = .45 + ((k * 5 + Math.round(x * 3)) % 4) * .22, near = Math.max(0, 1 - Math.hypot(x + long / 2 - 1.2, z + .9) / 4.6); s.box([x, .029, z], [Math.min(x1 - .05, x + long), .033, z + .008 + (k % 3) * .003], plain([.1, .5, .85], { glow: z < LINE.now ? .12 + .34 * near : .04 }), { skip: 'y' }); }
    s.lamp({ at: [1.2, .3, -1.2], colour: [.3, .66, 1], power: 9, reach: 4.6, kind: 'sign' });
    // her table, the board the stove stands on, and her bed, made
    { const { x, z, hx, hz, high } = TABLE; s.box([x - hx, high - .045, z - hz], [x + hx, high, z + hz], TOP, { bevel: .01 }); for (const a of [-1, 1]) for (const c of [-1, 1]) s.box([x + a * (hx - .06) - .028, .03, z + c * (hz - .06) - .028], [x + a * (hx - .06) + .028, high - .045, z + c * (hz - .06) + .028], LEG); }
    { const { x, z, hx, hz, high } = COUNTER; s.box([x - hx, high - .05, z - hz], [x + hx, high, z + hz], TOP, { bevel: .01 }); for (const c of [-1, 1]) s.box([x - hx + .02, .03, z + c * (hz - .05) - .03], [x + hx - .02, high - .05, z + c * (hz - .05) + .03], LEG); s.box([x - hx + .02, .34, z - hz + .05], [x + hx - .03, .37, z + hz - .05], LEG); }
    { const { x, z, hx, hz } = BED; for (const a of [-1, 1]) { s.tube([[x + a * hx, .03, z - hz], [x + a * hx, .86, z - hz], [x + a * hx, .86, z + hz], [x + a * hx, .03, z + hz]], .02, IRON, 7); s.tube([[x + a * hx, .6, z - hz], [x + a * hx, .6, z + hz]], .012, IRON, 6); } s.box([x - hx, .26, z - hz], [x + hx, .3, z + hz], LEG); s.box([x - hx + .02, .3, z - hz + .01], [x + hx - .02, .46, z + hz - .01], SHEET, { bevel: .05 }); s.box([x - hx + .4, .44, z - hz - .01], [x + hx - .02, .49, z + hz + .02], dyed([.34, .1, .09], { grime: .3 }), { bevel: .02 }); s.box([x - hx + .06, .45, z - .3], [x - hx + .36, .56, z + .3], dyed([.6, .56, .48]), { bevel: .05 }); }
    // his bed on its end, its legs into the room, the blanket tied round it
    { const { x, z, hx, hz, high } = ON_END; s.box([x - hx, .03, z - hz], [x - hx + .06, high, z + hz], LEG); s.box([x - hx + .06, .08, z - hz + .02], [x + .06, high - .05, z + hz - .02], SHEET, { bevel: .05 }); for (const y of [.5, 1.35]) s.box([x - hx + .05, y, z - hz + .01], [x + .075, y + .04, z + hz - .01], dyed([.3, .2, .1])); for (const y of [.14, high - .1]) for (const c of [-1, 1]) s.box([x - .06, y - .025, z + c * (hz - .04) - .025], [x + hx, y + .025, z + c * (hz - .04) + .025], LEG); }
    // the lamp over his half: a tin shade on a wire. (His one coat hangs on a nail beside it: hands.ts)
    s.tube([[1.5, 3, 2.3], [1.5, 2.36, 2.3]], .007, plain([.03, .03, .03]), 4); s.tube([[1.5, 2.28, 2.3], [1.5, 2.36, 2.3]], .15, IRON, 12, true); s.tube([[1.5, 2.2, 2.3], [1.5, 2.29, 2.3]], .04, plain([1, .76, .42], { glow: .9 }), 8, true); s.lamp({ at: [...HIS.at], colour: [1, .74, .42], power: 17, reach: 5, kind: 'lamp' });
    // her lamp, which is out, over the table; and her mirror on the party wall
    s.tube([[1.76, 3, -.55], [1.76, 2.2, -.55]], .007, plain([.03, .03, .03]), 4); s.tube([[1.76, 2.1, -.55], [1.76, 2.2, -.55]], .16, IRON, 12, true); s.tube([[1.76, 2.03, -.55], [1.76, 2.11, -.55]], .04, plain([.3, .3, .28], { wet: .9 }), 8, true);
    s.box([PARTY + .05, 1.12, -.66], [PARTY + .075, 1.82, -.2], LEG, { bevel: .01 }); s.box([PARTY + .072, 1.16, -.62], [PARTY + .08, 1.78, -.24], plain([.3, .36, .38], { wet: 1 }));
    // a lamp by the door, so that one finds it
    s.box([.12, 2.05, z0 - .3], [.24, 2.3, z0 - .17], plain([1, .72, .4], { glow: .8 }), { bevel: .02 }); s.lamp({ at: [.18, 2.15, z0 - .55], colour: [1, .7, .4], power: 11, reach: 4.5, kind: 'lamp' });
  });
  // the storey over it, on the side of the street
  const over = DECK + ROOM.size[2] + .14; facade(b, { left: [H.x1, MID + H.from], right: [H.x0, MID + H.from], from: over, top: H.top, seed: 361, reach: .45, bare: true });
}
interface Flat { x: number; y: number; z: number; hx: number; hy: number; hz: number; yaw?: number }
const stop = (x: number, z: number, hx: number, hz: number, high: number, low = 0): Flat => inHut(ROOM, x, (low + high) / 2, z, hx, (high - low) / 2, hz);
/** walls, furniture, and the solid house over the room */
export const homeStops = (): Flat[] => {
  const over = DECK + ROOM.size[2] + .1, { z0, z1 } = INSIDE;
  return [...hutBoxes(ROOM), stop(PARTY, 0, .05, (z1 - z0) / 2, 3), stop(WALL / 2, z1 + .16 + SKIN / 2, (X1 - X0 + WALL) / 2, SKIN / 2, 3.14), { x: (H.x0 + H.x1) / 2, y: (over + H.top) / 2, z: MID + Q, hx: (H.x1 - H.x0) / 2, hy: (H.top - over) / 2, hz: (H.to - H.from) / 2 },
    { x: H.x1 - WALL / 2, y: (DECK + over) / 2, z: MID + Q, hx: WALL / 2, hy: (over - DECK) / 2, hz: (H.to - H.from) / 2 },
    ...[TABLE, COUNTER, BED, ON_END].map(({ x, z, hx, hz, high }) => stop(x, z, hx, hz, high)), ...STANDS.flatMap(([, x, z, , , stops]) => (stops ? [stop(x, z, stops[0], stops[1], stops[2])] : []))];
};
export async function homeThings(): Promise<THREE.Object3D[]> {
  if (typeof document === 'undefined') return [];
  const props = await openHome(), g = new Green(); for (const [name, x, z, turn, up = 0] of STANDS) { const at = inRoom(x, z, up); g.at([at.x, at.y, at.z], turn, () => { props.put(g, name); }); }
  const m = props.mesh(g); m.castShadow = false; m.receiveShadow = true; return [m];
}
