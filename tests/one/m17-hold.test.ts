// The first pictures of the dance showed her glove in his face and his legs in the crowd's marker blue. So: where their hands really are while they go round.
import { expect, it } from 'vitest';
import * as THREE from 'three/webgpu';
import { KWAN_BODY } from '../../src/foes/bosses/kwan-body';
import { create, type Hero } from '../../src/hero/hero';
import type { HeroState } from '../../src/hero/state';
import { RING } from '../../src/one/m17/ballroom';
import { IN_BLACK, MEDALS, OLD_MAN, WAITER, WIFE, clasp } from '../../src/one/m17/people';

const at = (b: Hero, bone: 'handL' | 'handR' | 'head' | 'armR'): THREE.Vector3 => b.bones[b.rig.id[bone]]!.getWorldPosition(new THREE.Vector3());
const palm = (b: Hero, s: 'L' | 'R'): THREE.Vector3 => (s === 'L' ? b.sockets.gripL : b.sockets.gripR).getWorldPosition(new THREE.Vector3());
it.each([['Miss Kwan', KWAN_BODY], ['the old gentleman\'s wife', WIFE]] as const)('he and %s hold each other as one does in a waltz', (_, lady) => {
  const him = create(IN_BLACK.params, IN_BLACK.seed, 'npc', { outfit: IN_BLACK.outfit }), her = create(lady.params, lady.seed, 'npc', { outfit: { ...lady.outfit, held: null } });
  const yaw = 0.7, f = { x: Math.sin(yaw), z: Math.cos(yaw) }, side = { x: Math.cos(yaw), z: -Math.sin(yaw) }, w = RING.apart / 2, both = clasp({ x: 0, z: 0 }, f, side, 0);
  const st = (k: number, facing: number, c: HeroState['contact']): HeroState => ({ pos: { x: f.x * k, y: 0, z: f.z * k }, facing, vel: { x: f.x * RING.goes, y: 0, z: f.z * RING.goes }, grounded: true, mode: 'move', armed: false, contact: c } as HeroState);
  let palms = 0, face = 9, shoulder = 0, back = 0;
  for (let i = 0; i < 240; i++) {
    him.update(1 / 60, st(-w, yaw, { weight: 1, ...both.his })); her.update(1 / 60, st(w, yaw + Math.PI, { weight: 1, ...both.hers })); if (i < 60) continue; him.group.updateMatrixWorld(true); her.group.updateMatrixWorld(true);
    palms = Math.max(palms, palm(him, 'L').distanceTo(palm(her, 'R'))); shoulder = Math.max(shoulder, palm(her, 'L').distanceTo(at(him, 'armR'))); const eyes = at(him, 'head'); for (const h of [at(her, 'handL'), at(her, 'handR'), palm(her, 'L'), palm(her, 'R'), at(him, 'handL')]) face = Math.min(face, h.distanceTo(eyes));
    const r = palm(him, 'R'); back = Math.max(back, Math.hypot(r.x - f.x * 0.2 + side.x * 0.2, r.z - f.z * 0.2 + side.z * 0.2));
  }
  console.log('HOLD', { palms, shoulder, back, face }); expect(palms).toBeLessThan(0.08); expect(shoulder).toBeLessThan(0.16); expect(back).toBeLessThan(0.06); expect(face).toBeGreaterThan(0.17);
});
it('and nobody wears the colour the crowd is dyed by', () => { for (const r of [IN_BLACK, OLD_MAN, MEDALS, WAITER]) expect(Math.max(...r.outfit.trousers)).toBeLessThan(0.1); });
