// What The Other Uncle leaves on Station Road, if Mr Tai spoke for himself (../sunken-court/the-other-uncle.ts): after the end he sits at the noodle cart before the station, in a
// jersey, with a bowl. The old woman has the next stool, and says who he is.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import { HIS, OLD_WOMAN, wears } from '../../../districts/sunken-court/folk';
import type { Shape } from '../../../look/parts/shape';
import { INOX, plain, WOOD } from '../../../look/things/make';
import type { Story, Tools } from '../../../zone/stories/story';

const ID = 'the-other-uncle', TAI = 'mr-tai', SHE = 'court-old-woman', ROAD = 250.12, SEAT = .45, COOK = { x: 170.65, z: 4.4 };
/** the cart's third stool, which nobody else has, and one that she has brought up beside it */
const HIS_STOOL = { x: 171.76, y: ROAD, z: 3.59 }, HERS = { x: 171.32, y: ROAD, z: 2.8 }, to = (p: { x: number; z: number }): number => Math.atan2(COOK.x - p.x, COOK.z - p.z);
const bowl = (s: Shape): void => { s.tube([[0, 0, 0], [0, .035, 0], [0, .07, 0]], .07, plain([.62, .64, .6], { wet: .6 }), 14); s.tube([[0, .05, 0], [0, .058, 0]], .062, plain([.4, .24, .09], { wet: .9 }), 14, true); };
const stool = (s: Shape): void => { s.box([-.16, SEAT - .05, -.16], [.16, SEAT, .16], WOOD, { bevel: .012 }); for (const x of [-1, 1]) for (const z of [-1, 1]) s.tube([[x * .16, 0, z * .16], [x * .12, SEAT - .05, z * .12]], .013, INOX, 6); };
const there = (o: Tools['o']): boolean => { const { quests } = o.visit; return quests.done(ID) && quests.done('m20') && quests.chose(ID, 'voice') === 'own'; };
const all = new WeakMap<Tools, { bowl: THREE.Group; stool: THREE.Group; eats: Extra }>(), P = new THREE.Vector3();
export const story: Story = {
  quest: ID, giver: TAI, places: { 'next-stool': HERS }, traces: there,
  roles: { [TAI]: { seed: 9155, params: HIS, outfit: wears([.07, .13, .1], .3, 1.5, { col: [.05, .044, .04], style: 'short' }) }, [SHE]: OLD_WOMAN },
  begin(t) {
    const { cast, o } = t, dish = t.props.add(bowl); let said = false;
    const eats: Extra = {
      tick() { if (!dish.visible) return; const near = o.near(HIS_STOOL, 6); if (near && !said) { said = true; t.scene('week-later'); t.cue('passing-by'); } else if (!near && said && !o.near(HIS_STOOL, 14)) t.scene(null); },
      draw() { if (!dish.visible) return; cast.get(TAI).body.sockets.gripR.getWorldPosition(P); dish.position.set(P.x, P.y + .02, P.z); }, stop() {},
    };
    o.game.extras.add(eats); all.set(t, { bowl: dish, stool: t.props.add(stool, HERS, to(HERS)), eats });
  },
  sets(t) {
    const { cast } = t, on = there(t.o), it = all.get(t)!; it.bowl.visible = it.stool.visible = on; if (!on) { cast.hide(TAI, SHE); return; }
    cast.put(TAI, { ...HIS_STOOL, facing: to(HIS_STOOL), sits: SEAT }).looks = null; const s = cast.put(SHE, { ...HERS, facing: to(HERS), sits: SEAT }); s.looks = () => (cast.far(SHE) < 5 ? t.o.game.hero.pos : cast.get(TAI).pos);
  },
  end(t) { const it = all.get(t); if (it) t.o.game.extras.delete(it.eats); },
};
