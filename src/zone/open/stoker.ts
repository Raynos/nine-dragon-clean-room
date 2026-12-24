// The Stoker at the slag heap (story-v2/bosses-and-zone.md; his rules: src/foes/bosses/stoker.ts): a torch whose hose reaches six metres from a tank that stands on the ground. The tank and his
// furnace are the district's; here is the hose that hangs between the tank and him, the needle on the tank, and what goes on burning on the ground. A place without his mark has no Stoker.
import * as THREE from 'three/webgpu';
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Boss } from '../../foes/bosses/bodies';
import { STOKER, stokerIn } from '../../foes/bosses/stoker';
import { Bits } from '../../yard/bits';
import { FoeBody, roleOf } from '../../yard/bodies';
import { worldBoss } from '../world-boss';

const ID = 'stoker', LEVELS = [11, 12] as const, /** pieces of the hose, and how thick it is (m) */ PIECES = 26, THICK = 0.026;
/** (a torch man, and the biggest of them) */
const BODY: Boss = (() => { const as = roleOf('torch', 0); return { ...as, params: { ...as.params, height: 1.9, build: 0.8, muscle: 0.95, age: 56 } } as Boss; })();
/** behind his mark as he looks out of it: the tank, and where he stands to pump */
export const tankOf = ({ at, facing }: Mark): { tank: Vec; pump: Vec } => { const s = Math.sin(facing), c = Math.cos(facing), on = (left: number, ahead: number): Vec => ({ x: at.x + c * left + s * ahead, y: at.y, z: at.z - s * left + c * ahead }); return { tank: on(-0.31, -3.75), pump: on(-0.78, -2.55) }; };
export default worldBoss({
  id: ID, name: 'The Stoker', body: BODY, reach: 3.2, near: 30, floor: [6.6, 2.5], left: { m: 16, s: 4 }, level: (o) => Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level)),
  rule: 'His hose reaches six metres from the tank. After three flames he has to pump: hit him then.',
  learns: { flame: 'He turns slowly. Run round him while it burns, or step back: the hose is short.', shove: 'Parry the shove, or stay behind him.', lump: 'Red slag comes down where the ring is. Walk out of it.' },
  stands({ o, mark, tries, level, parts, nav, beaten }) {
    const { game, fight } = o, floor = mark.at.y - 0.05, { tank, pump } = tankOf(mark), says = (text: string): void => { o.mmo.note({ type: 'say', text }); }; let on = false, emptied = false;
    const { foe, stoker } = stokerIn(fight, level, { ...mark.at }, mark.facing, { tank, pump, tries, on: (e) => {
      if (e.type === 'empty') { game.sound('dry_fire', foe.chest); if (!emptied) { emptied = true; says('The tank is empty. He has to walk back and pump.'); } } else if (e.type === 'pumps') game.sound('lever', tank); else if (e.type === 'full') game.sound('flame_burst', foe.chest);
      else if (e.type === 'lump') game.sound('jian_swing', foe.chest); else if (e.type === 'burns') game.sound('flame_burst', e.at); else if (e.type === 'half') says('What he burns goes on burning now. Look where you step.'); else { on = false; beaten(); }
    } }, { nav });
    const body = new FoeBody(foe, 'npc', BODY, parts), group = new THREE.Group(), stuff = new THREE.Group(), fire = new Bits(260, 'fire'); group.add(body.body.group);
    const piece = new THREE.CylinderGeometry(THICK, THICK, 1, 7).translate(0, 0.5, 0), rubber = new THREE.MeshStandardNodeMaterial({ color: 0x2b2521, roughness: 0.9 }), hose = new THREE.InstancedMesh(piece, rubber, PIECES); hose.castShadow = true; hose.frustumCulled = false; hose.name = 'his hose';
    const dial = new THREE.CircleGeometry(0.15, 20), white = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.75, 0.7, 0.55) }), face = new THREE.Mesh(dial, white), hand = new THREE.PlaneGeometry(0.022, 0.13).translate(0, 0.055, 0.004), red = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(0.8, 0.05, 0.02) }), needle = new THREE.Mesh(hand, red), gauge = new THREE.Group();
    gauge.add(face, needle); gauge.position.set(tank.x + Math.sin(mark.facing) * 0.45, floor + 1.45, tank.z + Math.cos(mark.facing) * 0.45); gauge.rotation.y = mark.facing; stuff.add(hose, gauge, fire.mesh); game.scene.add(stuff);
    const up = new THREE.Vector3(0, 1, 0), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), m = new THREE.Matrix4(), one = new THREE.Vector3(); let owes = 0;
    /** from the foot of the tank over the ground to his back: what is not needed lies in a bend */
    const line = (k: number, to: THREE.Vector3): THREE.Vector3 => {
      const bx = foe.pos.x - Math.sin(foe.facing) * 0.24, bz = foe.pos.z - Math.cos(foe.facing) * 0.24, dx = bx - tank.x, dz = bz - tank.z, l = Math.hypot(dx, dz) || 1, slack = Math.max(0, STOKER.hose + 0.4 - l) * 0.24, side = Math.sin(k * Math.PI * 2) * slack * (1 - k * k * 0.6), rise = k < 0.72 ? THICK + 0.3 * Math.max(0, 1 - k * 9) ** 2 : THICK + 1.12 * ((k - 0.72) / 0.28) ** 2 * (3 - 2 * (k - 0.72) / 0.28);
      return to.set(tank.x + dx * k - (dz / l) * side, floor + rise, tank.z + dz * k + (dx / l) * side);
    };
    return {
      foe, wears: { group, draw: (dt, him) => { body.draw(dt, him, ''); } }, begins() { on = true; },
      draw(dt) {
        for (let i = 0; i < PIECES; i++) { line(i / PIECES, a); line((i + 1) / PIECES, b); d.copy(b).sub(a); const l = d.length() || 1e-4; q.setFromUnitVectors(up, d.divideScalar(l)); hose.setMatrixAt(i, m.compose(a, q, one.set(1, l * 1.04, 1))); } hose.instanceMatrix.needsUpdate = true; needle.rotation.z = 2.1 - 4.2 * stoker.gas;
        const { round, lasts } = STOKER.after; owes += dt * 95 * stoker.embers.length; for (; owes >= 1; owes--) { const e = stoker.embers[Math.floor(fire.dice(0, stoker.embers.length))]; if (!e) break; const w = fire.dice(0, 6.283), r = round * 0.95 * Math.sqrt(fire.dice(0, 1)), k = Math.min(1, e.t / 1.4, (lasts - e.t) * 4 + 0.2); fire.add(e.at.x + Math.sin(w) * r, floor + 0.05, e.at.z + Math.cos(w) * r, fire.dice(-0.12, 0.12), fire.dice(0.6, 1.7) * k, fire.dice(-0.12, 0.12), fire.dice(0.3, 0.7), fire.dice(0.16, 0.42) * k, 0.35); }
        fire.draw(dt, floor);
      },
      count: () => (!on ? null : stoker.state === 'pumps' ? 'He pumps: now' : stoker.state === 'back' ? 'The tank is empty' : `${Math.ceil(stoker.gas * STOKER.flames - 0.01)} ${Math.ceil(stoker.gas * STOKER.flames - 0.01) === 1 ? 'flame' : 'flames'} left`),
      end() { on = false; stuff.removeFromParent(); fire.end(); hose.dispose(); for (const x of [piece, rubber, dial, white, hand, red]) x.dispose(); },
    };
  },
});
