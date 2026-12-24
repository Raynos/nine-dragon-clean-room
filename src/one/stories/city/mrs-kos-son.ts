// He Never Used to Write, down in the First Station: whoever has told Mrs Ko who writes her letters asks for her son at the long tables. He tears the corner off a sheet and writes standing up,
// and that is what she gets. (The rest of the story is at home on the landing: ../coffin-row/he-never-used-to-write.ts)
import * as THREE from 'three/webgpu';
import { FLOOR, TABLE } from '../../../districts/first-station/where';
import type { RGB } from '../../../hero/garments';
import type { Shape } from '../../../look/parts/shape';
import { PALE, plain } from '../../../look/things/make';
import type { Act, Story, Tools } from '../../../zone/stories/story';

const ID = 'he-never-used-to-write', BOY = 'ko-boy', NORTH = Math.PI;
/** at the end of a length of the west table, in the way across to the next */
export const HE = { x: TABLE.rows[0], y: FLOOR, z: TABLE.lengths[0][1] + 0.5 } as const, TOP = FLOOR + TABLE.high;
/** s: he turns to the table and tears, he writes, he has it */ const TEARS = 0.9, HAS = 4.6;
const ink = plain([0.02, 0.02, 0.03]), scrawl = (s: Shape, x0: number, x1: number, z: number): void => s.box([x0, 0.002, z], [x1, 0.0026, z + 0.006], ink);
/** the sheet it comes off: a list of the kitchen's, one corner gone. And the corner, two short lines on it */
const sheet = (s: Shape): void => { s.box([-0.105, 0, -0.15], [0.105, 0.002, 0.06], PALE); s.box([-0.105, 0, 0.06], [0.01, 0.002, 0.15], PALE); for (let i = 0; i < 6; i++) scrawl(s, -0.085, 0.02 + (i % 3) * 0.025, -0.125 + i * 0.03); };
const corner = (s: Shape): void => { s.box([-0.045, 0, -0.045], [0.045, 0.002, 0.04], PALE); scrawl(s, -0.032, 0.012, -0.018); scrawl(s, -0.032, 0.026, 0.006); };
const COAT: RGB = [0.075, 0.07, 0.05], HAIR: RGB = [0.014, 0.012, 0.012], SHOE: RGB = [0.02, 0.017, 0.015];
const things = new WeakMap<Tools, { sheet: THREE.Group; corner: THREE.Group }>();
const stands = (t: Tools, facing: number): void => { const s = t.cast.put(BOY, { ...HE, facing }); s.bears = 'before'; };

function asks(t: Tools): Act {
  let time = -1, torn = false; const { o } = t, it = things.get(t)!;
  const ask = { id: `${ID} boy`, at: HE, reach: 2.3, word: 'Ask for Ko', press() { if (time >= 0) return; time = 0; stands(t, NORTH); t.cast.get(BOY).looks = () => ({ x: HE.x, y: TOP - 1.5, z: HE.z - 0.75 }); } };
  return {
    offers: () => (time < 0 ? [ask] : []), to: () => HE,
    tick(dt) {
      if (time < 0) return; time += dt; if (!torn && time > TEARS) { torn = it.corner.visible = true; o.game.sound('cloth', HE); }
      /* (a goal to go to counts by itself as soon as its place has a name: it gets one only now that he has the letter) */ if (time > HAS && it.corner.visible) { it.corner.visible = false; o.game.sound('cloth', HE); stands(t, 0); t.cast.get(BOY).looks = () => o.game.hero.pos; o.knows({ 'station-long-tables': HE }); }
    },
  };
}
export const story: Story = {
  quest: ID, giver: BOY, tells: (step) => step === 'boy', places: {}, acts: { boy: asks },
  roles: { [BOY]: { seed: 8117, params: { sex: 0, age: 27, height: 1.71, build: -0.1, muscle: 0.25, skin: 0.45, face: { jawWidth: -0.2, brow: -0.3, browTilt: -0.2, eyeSize: 0.1 } }, outfit: { coat: { col: COAT, trim: [0.045, 0.042, 0.03], hem: 0.35, flare: 0.05, sleeve: 0.9, sash: null, belt: null }, trousers: [0.028, 0.03, 0.036], boots: { col: SHOE, top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: HAIR, style: 'short' }, held: null } } },
  begin(t) { const y = TOP + 0.002, z = TABLE.lengths[0][1] - 0.2; things.set(t, { sheet: t.props.add(sheet, { x: HE.x - 0.06, y, z }, 0.2), corner: t.props.add(corner, { x: HE.x + 0.13, y, z: z + 0.06 }, -0.3) }); },
  sets(t, step) {
    const it = things.get(t)!, { quests } = t.o.visit, now = quests.step(ID), here = step === 'letter' || (step === 'boy' && !!now && quests.ready(now)); it.sheet.visible = here; it.corner.visible = false;
    if (here) stands(t, 0); else t.cast.hide(BOY);
  },
  end(t) { things.delete(t); },
};
