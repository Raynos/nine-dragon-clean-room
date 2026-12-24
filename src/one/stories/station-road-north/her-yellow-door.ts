// What The Wall leaves above the gate (../riverside/the-wall.ts): if he told her husband, she has a room there after mission 9, behind a yellow door. It stands open by a hand's breadth.
// She asks him one thing, thinks about what he says, and shuts it; a bolt, and another one. After that it stays shut.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import type { Physics } from '../../../core/physics';
import { FRONTS } from '../../../districts/station-road-north/plan';
import { inFront } from '../../../districts/station-road/indoors';
import type { Shape } from '../../../look/parts/shape';
import { BRASS, ball, plain, turned } from '../../../look/things/make';
import type { Story, Tools } from '../../../zone/stories/story';
import { ROLES } from '../riverside/wall/who';

const ID = 'the-wall', HER = 'mrs-leung', SHUT = 'yellow-door-room';
/** the door of the third house, on the side away from the street: from there its own x goes along the wall to the south, where one comes from, and z out of it */
const { at: [X, Y, Z], out: OUT } = inFront(FRONTS.find((f) => f.id === 'house 3, west')!), spot = (x: number, z: number): { x: number; y: number; z: number } => ({ x: X + Math.cos(OUT) * x + Math.sin(OUT) * z, y: Y, z: Z - Math.sin(OUT) * x + Math.cos(OUT) * z });
/** a door case as deep as somebody who stands in it; the leaf hangs in its mouth, on the north side */
const WIDE = 0.54, HIGH = 2.2, DEEP = 0.56, LEAF = WIDE * 2 - 0.03, AJAR = 0.95, /** s that she thinks about it, that the door takes, and to each bolt */ THINKS = 1.9, SHUTS = 0.8, BOLTS = [0.7, 1.5] as const;
const YELLOW = plain([0.58, 0.36, 0.03], { wet: 0.45, grime: 0.4 }), FRAME = plain([0.34, 0.2, 0.025], { wet: 0.3, grime: 0.7 }), DARK = plain([0.014, 0.012, 0.011]);
function porch(s: Shape): void {
  for (const x of [-1, 1]) s.box([x < 0 ? -WIDE - 0.09 : WIDE, 0, 0], [x < 0 ? -WIDE : WIDE + 0.09, HIGH + 0.09, DEEP], FRAME, { bevel: 0.012 }); s.box([-WIDE - 0.09, HIGH, 0], [WIDE + 0.09, HIGH + 0.09, DEEP], FRAME, { bevel: 0.012 }); s.box([-WIDE - 0.2, HIGH + 0.09, 0], [WIDE + 0.2, HIGH + 0.15, DEEP + 0.2], FRAME, { bevel: 0.015 });
  s.box([-WIDE, 0, 0.02], [WIDE, HIGH, 0.05], DARK); s.box([-WIDE - 0.14, 0, 0], [WIDE + 0.14, 0.05, DEEP + 0.24], plain([0.2, 0.19, 0.17]), { bevel: 0.01 });
  // (her own light, over her head)
  turned(s, [0.2, HIGH - 0.2, 0.2], [[0, 0], [0.03, 0.01], [0.037, 0.045], [0.012, 0.08], [0.012, 0.2]], plain([1, 0.7, 0.38], { glow: 0.9 }), 12);
}
/** from its hinges on */
function leaf(s: Shape): void {
  s.box([0, 0.06, -0.045], [LEAF, HIGH - 0.01, 0], YELLOW, { bevel: 0.008 }); for (const [y0, y1] of [[0.2, 0.95], [1.12, 2.02]] as const) for (const z of [-0.055, 0.004]) s.box([0.13, y0, z], [LEAF - 0.13, y1, z + 0.006], YELLOW, { bevel: 0.004 });
  for (const z of [-0.085, 0.04]) ball(s, [LEAF - 0.08, 1.03, z], 0.028, BRASS); /* (on the inside, both of them) */ for (const y of [0.78, 1.42]) { s.box([LEAF - 0.32, y, -0.07], [LEAF - 0.02, y + 0.03, -0.045], BRASS, { bevel: 0.004 }); }
}
interface Door { case: THREE.Group; leaf: THREE.Group; asks: Extra; body: ReturnType<Physics['addStatic']> | null }
const all = new WeakMap<Tools, Door>();
const there = (o: Tools['o']): boolean => { const { quests } = o.visit; return quests.done('m9') && quests.done(ID) && quests.chose(ID, 'leung') === 'told'; };
/** the leaf stands so far open (rad) */
const stands = (it: Door, by: number): void => { it.leaf.rotation.y = OUT - by; };
/** it is as solid as the wall it hangs on, as long as it is there */
function solid(t: Tools, it: Door, on: boolean): void {
  const { phys } = t.o.fight; if (on === !!it.body) return; if (!on) { phys.removeBody(it.body!); it.body = null; return; }
  const { x, z } = spot(0, DEEP / 2); it.body = phys.addStatic([{ x, y: Y + (HIGH + 0.15) / 2, z, hx: WIDE + 0.09, hy: (HIGH + 0.15) / 2, hz: DEEP / 2, rot: { x: 0, y: Math.sin(OUT / 2), z: 0, w: Math.cos(OUT / 2) } }]);
}
export const story: Story = {
  quest: ID, giver: HER, roles: { [HER]: ROLES[HER]! }, places: { [SHUT]: spot(0.2, 1.4) }, traces: there,
  begin(t) {
    const { o } = t, { looked } = o.visit, before = spot(0.3, 1.2); let asked = false, time = 0;
    const asks: Extra = {
      tick(dt) {
        const it = all.get(t); if (!it?.case.visible || looked.has(SHUT)) return; if (!asked) { if (!o.calm || !o.near(before, 3.4)) return; asked = true; t.scene('yellow-door'); t.cue('passing-by'); return; }
        // (she thinks about that. Then the door, and there is nobody to be seen behind it any more)
        if (!t.quiet && time <= 0) return; const was = time, now = (s: number): boolean => was < s && time >= s; time += dt; stands(it, AJAR * (1 - Math.min(1, Math.max(0, (time - THINKS) / SHUTS)) ** 2)); if (now(THINKS + SHUTS)) { t.cast.hide(HER); o.game.sound('door', spot(0, DEEP)); }
        for (const s of BOLTS) if (now(THINKS + SHUTS + s)) o.game.sound('lock', spot(0.3, DEEP)); if (now(THINKS + SHUTS + BOLTS[1] + 0.4)) { looked.add(SHUT); t.scene(null); o.soon(); }
      }, stop() {},
    };
    all.set(t, { case: t.props.add(porch, spot(0, 0), OUT), leaf: t.props.add(leaf, spot(-WIDE + 0.015, DEEP + 0.03), OUT), asks, body: null }); o.game.extras.add(asks);
  },
  sets(t) {
    const it = all.get(t)!, on = there(t.o), open = on && !t.o.visit.looked.has(SHUT); it.case.visible = it.leaf.visible = on; solid(t, it, on); stands(it, open ? AJAR : 0);
    if (open) t.cast.put(HER, { ...spot(0.14, 0.27), y: Y + 0.05, facing: OUT + 0.3 }).bears = 'before'; else t.cast.hide(HER);
  },
  end(t) { const it = all.get(t); if (!it) return; t.o.game.extras.delete(it.asks); solid(t, it, false); all.delete(t); },
};
