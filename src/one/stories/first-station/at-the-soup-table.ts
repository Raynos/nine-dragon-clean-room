// What Let Him Sleep leaves down here (../four-towers/let-him-sleep.ts): from the night she has come down until the story's end Mui ladles soup in the station's hall. A girl with
// short hair stands beside her, very close, not touching; and Mui looks into the pot, so as not to scare her off.
import * as THREE from 'three/webgpu';
import type { Extra } from '../../../../pages/one/types';
import { FLOOR } from '../../../districts/first-station/where';
import { DAUGHTER, NANNY } from '../../../districts/four-towers/nanny';
import type { Shape } from '../../../look/parts/shape';
import { INOX } from '../../../look/things/make';
import type { Story, Tools } from '../../../zone/stories/story';

const ID = 'let-him-sleep', MUI = 'mui', NIN = 'nin', NORTH = Math.PI, SHE = { x: -64.35, y: FLOOR, z: -2.2, facing: NORTH }, GIRL = { x: -64.92, y: FLOOR, z: -2.3, facing: NORTH - .35 };
const ladle = (s: Shape): void => { s.tube([[0, .16, 0], [0, -.3, 0]], .008, INOX, 6); s.tube([[0, -.3, 0], [0, -.34, 0]], .045, INOX, 12, true); };
const all = new WeakMap<Tools, { spoon: THREE.Group; stirs: Extra }>(), P = new THREE.Vector3();
const there = (o: Tools['o']): boolean => o.visit.quests.past(ID, 'lift') && !o.visit.quests.done('m20');
export const story: Story = {
  quest: ID, giver: MUI, roles: { [MUI]: NANNY, [NIN]: DAUGHTER }, places: { 'station-soup-table': SHE }, traces: there,
  begin(t) {
    const spoon = t.props.add(ladle); let time = 0;
    const stirs: Extra = { tick(dt) { time += dt; }, draw() { if (!spoon.visible) return; t.cast.get(MUI).body.sockets.gripR.getWorldPosition(P); spoon.position.set(P.x + Math.sin(time * 1.5) * .012, P.y, P.z + Math.cos(time * 1.5) * .012); spoon.rotation.set(-.34, 0, Math.sin(time * 1.5) * .05); }, stop() {} }; t.o.game.extras.add(stirs); all.set(t, { spoon, stirs });
  },
  sets(t) {
    const { cast } = t, on = there(t.o), { spoon } = all.get(t)!; spoon.visible = on; if (!on) { cast.hide(MUI, NIN); return; }
    const m = cast.put(MUI, SHE), n = cast.put(NIN, GIRL); m.bears = 'load'; m.looks = null; n.bears = 'before'; n.looks = () => m.pos;
  },
  end(t) { const it = all.get(t); if (it) t.o.game.extras.delete(it.stirs); },
};
