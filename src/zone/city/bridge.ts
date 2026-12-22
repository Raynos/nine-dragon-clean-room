// The long bridge from the start square to the west: somebody is in trouble on it now and then, so that the 170 m over it are no empty walk.
import type { GangRole } from '../../hero/gang';
import type { Outfit, RGB } from '../../hero/garments';
import type { TroubleAt } from '../open/trouble';

const LEGS: RGB = [0.04, 0.045, 0.06], BOOT: RGB = [0.04, 0.03, 0.025];
const plain = (coat: RGB, hair: RGB): Outfit => ({ coat: { col: coat, trim: coat.map((v) => v * 0.6) as RGB, hem: 0.72, flare: 0.08, sleeve: 1.8, sash: null, belt: null }, trousers: LEGS, boots: { col: BOOT, top: 1.2, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: hair, style: 'short' }, held: null });
const man: GangRole = { seed: 1407, params: { height: 1.71, build: 0.2, muscle: 0.3, sex: 0, age: 51, skin: 0.4 }, outfit: plain([0.13, 0.09, 0.05], [0.2, 0.2, 0.21]) }, thief: GangRole = { seed: 1412, params: { height: 1.69, build: -0.3, muscle: 0.2, sex: 0, age: 22, skin: 0.46 }, outfit: plain([0.06, 0.08, 0.09], [0.014, 0.012, 0.012]) };
/** along it: metres from its eastern end (x -40) to the west. A stall narrows it from 96 to 106 */
export const BRIDGE: TroubleAt = { from: { x: -40, z: 141.6, yaw: -Math.PI / 2 }, spots: [60, 80, 122], ends: [6, 146], floor: () => 250.06, half: 3.3, man, thief };
