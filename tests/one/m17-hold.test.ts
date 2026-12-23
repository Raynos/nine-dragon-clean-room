// The first pictures of the dance showed her glove in his face and his legs in the crowd's marker blue. So: where their hands really are while they go round.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { KWAN_BODY } from '../../src/foes/bosses/kwan-body';
import { create, type Hero } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import { RING } from '../../src/one/m17/ballroom';
import { IN_BLACK, MEDALS, OLD_MAN, WAITER, WIFE, clasp } from '../../src/one/m17/people';

const at = (b: Hero, bone: 'handL' | 'handR' | 'head' | 'armR'): THREE.Vector3 => b.bones[b.rig.id[bone]]!.getWorldPosition(new THREE.Vector3());
const palm = (b: Hero, s: 'L' | 'R'): THREE.Vector3 => (s === 'L' ? b.sockets.gripL : b.sockets.gripR).getWorldPosition(new THREE.Vector3());
const NOW = IN_BLACK.params;
it.each([['as he is', 'Miss Kwan', NOW, KWAN_BODY], ['as he is', 'the wife', NOW, WIFE], ['at 1.75 m', 'Miss Kwan', COURIER, KWAN_BODY], ['at 1.75 m', 'the wife', COURIER, WIFE]] as const)('%s, he and %s hold each other as one does in a waltz', (_, __, his, lady) => {
  const him = create(his, IN_BLACK.seed, 'npc', { outfit: IN_BLACK.outfit }), her = create(lady.params, lady.seed, 'npc', { outfit: { ...lady.outfit, held: null } });
  const yaw = 0.7, f = { x: Math.sin(yaw), z: Math.cos(yaw) }, side = { x: Math.cos(yaw), z: -Math.sin(yaw) }, w = RING.apart / 2, both = clasp({ x: 0, z: 0 }, f, side, 0, him, her), goal = both.his.right;
  const st = (k: number, facing: number, c: HeroState['contact']): HeroState => ({ pos: { x: f.x * k, y: 0, z: f.z * k }, facing, vel: { x: f.x * RING.goes, y: 0, z: f.z * RING.goes }, grounded: true, mode: 'move', armed: false, contact: c } as HeroState);
  let palms = 0, face = 9, shoulder = 0, back = 0;
  for (let i = 0; i < 240; i++) {
    him.update(1 / 60, st(-w, yaw, { weight: 1, ...both.his })); her.update(1 / 60, st(w, yaw + Math.PI, { weight: 1, ...both.hers })); if (i < 60) continue; him.group.updateMatrixWorld(true); her.group.updateMatrixWorld(true);
    palms = Math.max(palms, palm(him, 'L').distanceTo(palm(her, 'R'))); shoulder = Math.max(shoulder, palm(her, 'L').distanceTo(at(him, 'armR'))); const eyes = at(him, 'head'); for (const h of [at(her, 'handL'), at(her, 'handR'), palm(her, 'L'), palm(her, 'R'), at(him, 'handL')]) face = Math.min(face, h.distanceTo(eyes));
    const r = palm(him, 'R'); back = Math.max(back, r.distanceTo(new THREE.Vector3(goal.x, goal.y, goal.z)));
  }
  console.log(`HOLD ${him.rig.m.H.toFixed(2)} ${her.rig.m.H.toFixed(2)}: palms ${palms.toFixed(3)} shoulder ${shoulder.toFixed(3)} back ${back.toFixed(3)} face ${face.toFixed(3)}`); expect(palms).toBeLessThan(0.08); expect(shoulder).toBeLessThan(0.16); expect(back).toBeLessThan(0.06); expect(face).toBeGreaterThan(0.17);
});
it('and nobody wears the colour the crowd is dyed by', () => { for (const r of [IN_BLACK, OLD_MAN, MEDALS, WAITER]) expect(Math.max(...r.outfit.trousers)).toBeLessThan(0.1); });
