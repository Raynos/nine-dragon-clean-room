// Mrs Yiu's hands on her lever: however she stands and turns to him, and however far it leans, her palm is on the grip and the grip runs through her fist.
import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { BLOWS } from '../../src/hero/anim/blows';
import { FOE_BLOWS } from '../../src/foes/clips';
import { grips } from '../../src/foes/bosses/grips';
import { YIU_BODY } from '../../src/foes/bosses/yiu-body';
import { YiuRig } from '../../src/foes/bosses/yiu-rig';
import { Stand } from '../hero/clip-check';

Object.assign(BLOWS, FOE_BLOWS);
it('does not let the counterweight fall before a lens that hangs over the open side', () => {
  const rig = new YiuRig({ x: -0.52, z: 2.6 }, [0, 2.4]), weight = rig.group.children.find((o) => o.position.x > 4)!, still = { chains: -1, passing: 0.9 };
  rig.draw(1 / 60, still, new Vector3(1, 3, 2)); expect(weight.visible).toBe(true); rig.draw(1 / 60, still, new Vector3(6.4, 3, 2)); expect(weight.visible).toBe(false);
});
// (an arm may be a few centimetres short when she leans away with all her weight: the fist still covers that)
it('holds the lever from wherever she looks at him', () => {
  const rig = new YiuRig({ x: -0.52, z: -0.11 }, [0, 2.4]), at = new Vector3(), along = new Vector3(), palm = new Vector3(), runs = new Vector3(); rig.group.rotation.y = Math.PI;
  for (const [stance, chains, hands] of [['yiu_lever', -1, ['L']], ['yiu_heavy', 1, ['L', 'R']]] as const) for (const turn of [-1, -0.5, 0, 0.5, 1]) {
    const s = new Stand(YIU_BODY.params as never, YIU_BODY.seed, 1); s.st.stance = stance; s.st.facing = turn; s.rest(3); let worst = 0, bent = 0;
    for (let i = 0; i < 24; i++) {
      s.rest(1 / 8); rig.draw(1 / 8, { chains, passing: -1, held: true }); s.hero.group.updateMatrixWorld(true);
      for (const side of hands) {
        rig.grip(at, along, side === 'R' ? 0.06 : chains > 0 ? -0.05 : 0); grips(s.hero, side, at, along); s.hero.group.updateMatrixWorld(true); const { matrixWorld } = s.hero.sockets[`grip${side}`];
        worst = Math.max(worst, palm.setFromMatrixPosition(matrixWorld).distanceTo(at)); bent = Math.max(bent, 1 - Math.abs(runs.setFromMatrixColumn(matrixWorld, 1).normalize().dot(along)));
      }
    }
    expect(worst, `${stance}, turned ${turn}: her palm is so far from the grip (m)`).toBeLessThan(0.05); expect(bent, `${stance}, turned ${turn}`).toBeLessThan(0.02);
  }
});
