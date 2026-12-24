// The Man in the Tank, down in the First Station: the station keeps a book of everybody who has come down, and Kam's wife and boys are in it. The clerk at the register runs a finger along the
// line. (The rest of the story is at home on the stair with the tank: ../kitchen-line/the-man-in-the-tank.ts)
import * as THREE from 'three/webgpu';
import type { Vec } from '../../../core/hook';
import type { BoxCol } from '../../../core/physics';
import { FLOOR, ROWS } from '../../../districts/first-station/where';
import type { Shape } from '../../../look/parts/shape';
import { BARE, BRASS, dyed, PALE, plain, RED_WOOD, WOOD, worn } from '../../../look/things/make';
import type { Act, Story, Tools } from '../../../zone/stories/story';

const ID = 'the-man-in-the-tank', CLERK = 'register-clerk', EAST = Math.PI / 2;
/** between two piers of the west row, its face to the tables: the desk's middle, whoever writes behind it, and whoever asks before it */
const DESK: Vec = { x: ROWS[0], y: FLOOR, z: -29 }, BEHIND = { x: DESK.x - 0.62, y: FLOOR, z: DESK.z }, HIGH = 1.02;
export const ASKS: Vec = { x: DESK.x + 0.85, y: FLOOR, z: DESK.z };

/** a tall desk to stand at, its slope to the clerk (-x), drawers, and names on tags along its front */
function desk(s: Shape): void {
  worn(s, [-0.3, 0.12, -0.72], [0.3, HIGH - 0.06, 0.72], RED_WOOD, BARE, 0.012); s.box([-0.26, 0, -0.68], [0.26, 0.12, 0.68], WOOD); worn(s, [-0.36, HIGH - 0.06, -0.78], [0.36, HIGH, 0.78], WOOD, BARE, 0.014);
  for (let i = 0; i < 4; i++) { const z = -0.53 + i * 0.353; s.box([0.3, 0.2, z - 0.15], [0.312, 0.86, z + 0.15], WOOD, { bevel: 0.006 }); s.box([0.312, 0.62, z - 0.06], [0.318, 0.7, z + 0.06], PALE); s.box([0.312, 0.5, z - 0.03], [0.335, 0.52, z + 0.03], BRASS, { bevel: 0.005 }); }
  // (the books that are full, a pot with two pens)
  for (let i = 0; i < 4; i++) s.at([0.02 * (i % 2), HIGH + i * 0.055, 0.55], i * 7 - 9, () => { s.box([-0.17, 0, -0.12], [0.17, 0.05, 0.12], dyed(i % 2 ? [0.05, 0.022, 0.018] : [0.03, 0.05, 0.045]), { bevel: 0.006 }); s.box([-0.172, 0.007, -0.112], [0.16, 0.043, 0.124], PALE); });
  s.tube([[0.1, HIGH, -0.55], [0.1, HIGH + 0.09, -0.55]], 0.035, BRASS, 12); for (const [x, z] of [[0.13, -0.53], [0.08, -0.58]]) s.tube([[0.1, HIGH + 0.05, -0.55], [x, HIGH + 0.2, z]], 0.005, plain([0.02, 0.02, 0.02]), 5);
}
/** the one that is open, thick as a brick: lines of names in both its pages, written to be read from -x */
function book(s: Shape): void {
  const ink = plain([0.02, 0.025, 0.06]); s.box([-0.2, 0, -0.33], [0.2, 0.012, 0.33], dyed([0.12, 0.03, 0.025])); for (const e of [-1, 1]) { s.box([-0.19, 0.012, Math.min(e * 0.005, e * 0.315)], [0.19, 0.06, Math.max(e * 0.005, e * 0.315)], PALE, { bevel: 0.01 }); for (let i = 0; i < 11; i++) { const x = -0.16 + i * 0.031, a = e * 0.03, b = e * (0.16 + ((i * 7 + (e > 0 ? 3 : 0)) % 5) * 0.028); s.box([x, 0.06, Math.min(a, b)], [x + 0.007, 0.0608, Math.max(a, b)], ink); } }
}
interface Things { desk: THREE.Group; book: THREE.Group; solid: ReturnType<Tools['o']['fight']['phys']['addStatic']> | null }
const things = new WeakMap<Tools, Things>(), SOLID: BoxCol = { x: DESK.x, y: DESK.y + HIGH / 2, z: DESK.z, hx: 0.34, hy: HIGH / 2, hz: 0.76 };

function reads(t: Tools): Act {
  let time = -1; const ask = { id: `${ID} register`, at: ASKS, reach: 1.9, word: 'Ask for Kam', press() { if (time >= 0) return; time = 0; t.o.game.sound('cloth', DESK); t.cast.get(CLERK).looks = () => ({ x: DESK.x, y: DESK.y - 0.6, z: DESK.z + 0.1 }); t.scene('register'); } };
  return {
    offers: () => (time < 0 ? [ask] : []), to: () => ASKS,
    tick(dt) { if (time < 0) return; const was = time; time += dt; if (was < 1.2 && time >= 1.2) t.cue('finger-on-the-line'); if (time > 2.6) t.cast.get(CLERK).looks = () => t.o.game.hero.pos; if (time > 3.4 && t.quiet) t.done(); }, end: () => t.scene(null),
  };
}
export const story: Story = {
  quest: ID, giver: CLERK, tells: (step) => step === 'register', places: { 'station-register': ASKS }, acts: { register: reads },
  roles: { [CLERK]: { seed: 7075, params: { sex: 1, age: 61, height: 1.6, build: 0.05, muscle: -0.2, skin: 0.42, face: { fat: 0.1, brow: -0.2, eyeSize: 0.05 } }, outfit: { coat: { col: [0.05, 0.065, 0.075], trim: [0.03, 0.04, 0.045], hem: 0.6, flare: 0.05, sleeve: 1.7, sash: null, belt: null }, trousers: [0.028, 0.03, 0.036], boots: { col: [0.02, 0.017, 0.015], top: 1.1, sole: 0.014 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: [0.24, 0.23, 0.22], style: 'bun' }, held: null } } },
  begin(t) { things.set(t, { desk: t.props.add(desk, DESK), book: t.props.add(book, { x: DESK.x, y: DESK.y + HIGH, z: DESK.z }), solid: null }); },
  // (the desk stays as long as the story runs: he may still be there when he has heard it)
  sets(t, step) {
    const it = things.get(t)!, { quests } = t.o.visit, { phys } = t.o.fight, now = quests.step(ID), here = step === 'stair' || step === 'kept' || (step === 'register' && !!now && quests.ready(now)); it.desk.visible = it.book.visible = here;
    if (here && !it.solid) it.solid = phys.addStatic([SOLID]); if (!here && it.solid) { phys.world.removeRigidBody(it.solid); it.solid = null; }
    if (here) t.cast.put(CLERK, { ...BEHIND, facing: EAST }).bears = 'before'; else t.cast.hide(CLERK);
  },
  end(t) { const it = things.get(t); if (it?.solid) t.o.fight.phys.world.removeRigidBody(it.solid); things.delete(t); },
};
