// What the main drain looks like and what of it is solid; and its water, drawn from flood.ts.
import { cameraPosition, dot, float, mix, mx_noise_float, normalize, positionWorld, sin, smoothstep, time, transformNormalToView, uniform, vec2, vec3 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Extra, Game, PlaceParts } from '../../../pages/one/types';
import { Set4 } from '../../one/m4/build';
import { P, type Paint } from '../../one/m4/paints';
import { Flood, SWEEPS } from './flood';
import { CHANNEL, DEEP, GAPS, HIGH, mark, MOUTH, STEP, STEPS, v, WALL, Z } from './where';

const BRICK: Paint = { scan: 'paving-blocks', tint: [0.34, 0.29, 0.25], wet: 0.5, grime: 1 }, FLOOR: Paint = { ...P.stone, tint: [0.36, 0.37, 0.36], wet: 0.7 }, BED: Paint = { ...P.stone, tint: [0.2, 0.22, 0.22], wet: 1 };
const IRON: Paint = { ...P.iron, tint: [0.28, 0.23, 0.19] }, WARM = [1, 0.62, 0.3] as const, COLD = [0.55, 0.72, 1] as const, T = 0.5;
export const SPOTS = {
  start: mark(0, -2.4, 0), hatch: mark(-2.9, -3.9, -Math.PI / 2), sluice: mark(0, 39, Math.PI), 'find mouth': mark(8, 27.5, Math.PI / 2, MOUTH.floor),
} as const;

export function build(): PlaceParts {
  const s = new Set4(), { shape } = s, { back, drain, sluice, end } = Z;
  // under the hatch, and the platform over the sluice: dry floors as high as the walkways
  s.floor(-WALL, WALL, 0, back, drain, FLOOR, 1.2); s.floor(-WALL, WALL, 0, sluice, end, FLOOR, 0.22);
  // the channel's bed; two steps down to it; and a walkway on each side with its gap, where the pieces lie in the water
  s.floor(-WALL, WALL, DEEP, drain, end, BED);
  for (const side of [-1, 1]) {
    const gap = GAPS.find((g) => g.side === side)!, x = (a: number, b: number): [number, number] => (side < 0 ? [-b, -a] : [a, b]);
    for (const [z0, z1] of [[drain, gap.z0], [gap.z1, sluice]] as const) { s.floor(...x(STEPS, WALL), 0, z0, z1, FLOOR, 0.6); s.floor(...x(CHANNEL, STEPS), STEP, z0, z1, FLOOR, 0.3); }
    // steps out of the channel at both ends of the gap
    s.floor(...x(STEPS, WALL), STEP, gap.z0, gap.z0 + 0.55, FLOOR, 0.3); s.floor(...x(STEPS, WALL), STEP, gap.z1 - 0.55, gap.z1, FLOOR, 0.3);
    shape.box([x(3.2, 4.4)[0], DEEP, gap.z0 + 1.5], [x(3.2, 4.4)[1], DEEP + 0.16, gap.z0 + 2.7], FLOOR, { bevel: 0.04 });
  }
  s.floor(-CHANNEL, CHANNEL, STEP, drain, drain + 0.55, FLOOR, 0.3); s.floor(-CHANNEL, CHANNEL, STEP, sluice - 0.55, sluice, FLOOR, 0.3);
  // walls, the side mouth in the east one, and the roof
  s.box(-WALL - T, -WALL, DEEP - T, HIGH, back, end, BRICK); s.box(WALL, WALL + T, DEEP - T, HIGH, back, MOUTH.z0, BRICK); s.box(WALL, WALL + T, DEEP - T, HIGH, MOUTH.z1, end, BRICK); s.box(WALL, WALL + T, MOUTH.ceil, HIGH, MOUTH.z0, MOUTH.z1, BRICK);
  s.box(-WALL - T, WALL + T, DEEP - T, HIGH, back - T, back, BRICK); s.box(-WALL - T, WALL + T, DEEP - T, HIGH, end, end + T, BRICK); s.box(-WALL - T, WALL + T, HIGH, HIGH + T, back - T, end + T, BRICK);
  const m = MOUTH; s.floor(m.x0, m.x1, m.floor, m.z0, m.z1, FLOOR, 0.5); s.box(m.x0 + T, m.x1, m.floor - T, m.ceil, m.z0 - T, m.z0, BRICK); s.box(m.x0 + T, m.x1, m.floor - T, m.ceil, m.z1, m.z1 + T, BRICK); s.box(m.x1, m.x1 + T, m.floor - T, m.ceil, m.z0 - T, m.z1 + T, BRICK); s.box(m.x0 + T, m.x1 + T, m.ceil, m.ceil + T, m.z0 - T, m.z1 + T, BRICK);
  // ribs over the drain, the slanted brick between wall and roof, a pipe along each wall
  for (let z = drain + 1; z < end; z += 4) { shape.box([-WALL, HIGH - 0.45, z], [WALL, HIGH, z + 0.5], BRICK); for (const x of [-1, 1]) shape.box([x < 0 ? -WALL : WALL - 0.3, STEP, z], [x < 0 ? -WALL + 0.3 : WALL, HIGH, z + 0.5], BRICK, { bevel: 0.03 }); }
  for (const x of [-1, 1]) { shape.box([x < 0 ? -WALL : WALL - 1.1, HIGH - 0.9, back], [x < 0 ? -WALL + 1.1 : WALL, HIGH, end], BRICK, { bevel: 0.3 }); shape.tube([[x * (WALL - 0.42), HIGH - 1.25, back], [x * (WALL - 0.42), HIGH - 1.25, end]], 0.15, IRON, 10); }
  // the sluice: bars under the platform where the water comes from, and under the hatch's floor where it goes
  for (const z of [sluice + 0.05, drain - 0.05]) for (let x = -1.8; x <= 1.81; x += 0.36) shape.tube([[x, DEEP, z], [x, -0.05, z]], 0.03, IRON, 6);
  // the wheel that lets it go, on the end wall; and the rungs he came down by
  shape.tube(Array.from({ length: 17 }, (_, i): [number, number, number] => [Math.cos(i / 8 * Math.PI) * 0.55, 1.5 + Math.sin(i / 8 * Math.PI) * 0.55, end - 0.35]), 0.045, IRON, 8); shape.tube([[0, 1.5, end], [0, 1.5, end - 0.4]], 0.07, IRON, 8);
  for (let y = 0.35; y < HIGH; y += 0.32) shape.tube([[-WALL + 0.16, y, -4.25], [-WALL + 0.16, y, -3.55]], 0.022, IRON, 6); for (const z of [-4.25, -3.55]) shape.tube([[-WALL + 0.16, 0, z], [-WALL + 0.16, HIGH, z]], 0.03, IRON, 6);
  // the red lamps' cages: a plate on the wall, an arm, three bars round the glass
  for (const [x, z] of REDS) { const sx = Math.abs(x) > 1 ? Math.sign(x) : 0, sz = sx ? 0 : Math.sign(z - 10), at = (o: number, y: number): [number, number, number] => [x + sx * o, y, z + sz * o]; shape.tube([at(0.16, 3.16), at(0, 3.16), at(0, 3.08)], 0.022, IRON, 6); shape.tube([at(0.16, 2.96), at(0.16, 3.26)], 0.05, IRON, 6, true); for (const a of [0, 1, 2]) { const c = Math.cos(a * 2.094) * 0.105, d = Math.sin(a * 2.094) * 0.105; shape.tube([[x + c, 2.9, z + d], [x + c, 3.1, z + d]], 0.008, IRON, 5); } }
  // light: evening through the hatch, a works lamp over every second rib, none by the side mouth
  shape.lamp({ at: [-2.6, HIGH - 0.4, -3.6], colour: COLD, power: 24, reach: 11, kind: 'lamp' });
  for (const [x, z] of [[-4.6, 7.4], [4.6, 11.4], [-4.6, 20], [4.6, 21.5], [-4.6, 31.5], [4.6, 38.6], [-4.6, 38.6]] as const) s.lamp([x, 2.7, z], WARM, 15, 10);
  return {
    look: { shapes: { all: shape } }, ground: { solids: s.solids }, solids: s.light, lamps: shape.lamps, lights: { clock: 23.5, open: 0, faces: 0.5 }, marks: SPOTS,
    // (under its lowest floor: whoever lands on that must still be over the box's foot)
    box: { min: v(-WALL, DEEP - 0.6, back), max: v(MOUTH.x1, 2.4, end) },
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** black, and the lamps broken up on its ripples, as on the river (src/districts/black-streets/gorge.ts); it runs toward the hatch. Behind the front of a flood (`front`, z) it is white with
 *  foam, torn into streaks the further back it lies */
function blackWater(front: N): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, metalness: 0 }), p: N = vec2(positionWorld.x, positionWorld.z), t: N = time; let lean: N = vec2(0, 0);
  for (const [x, z, long, pace, tall] of [[0.2, 0.98, 1.3, -1.6, 1], [-0.5, 0.86, 0.7, -1.9, 0.8], [0.6, 0.8, 0.38, -2.2, 0.6]] as const) lean = lean.add(vec2(x, z).mul(sin(dot(p, vec2(x, z)).sub(t.mul(pace)).div(long).mul(6.283)).mul(tall * 0.07)));
  m.normalNode = normalize(transformNormalToView(normalize(vec3(lean.x, 1, lean.y)))); const back: N = positionWorld.z.sub(front), band: N = smoothstep(-0.12, 0.12, back).mul(float(1).sub(smoothstep(0.7, 6, back)));
  const torn: N = mx_noise_float(vec3(positionWorld.x.mul(5), positionWorld.z.mul(1.6).add(t.mul(3)), t.mul(1.5))).mul(0.5).add(mx_noise_float(vec3(positionWorld.x.mul(17), positionWorld.z.mul(9).add(t.mul(9)), t.mul(3))).mul(0.4));
  const foam: N = band.mul(1.35).add(torn).sub(0.45).clamp(0, 1).mul(band.greaterThan(0.01).select(1, 0));
  m.colorNode = mix(mix(vec3(0.012, 0.018, 0.02), vec3(0.03, 0.04, 0.042), float(1).sub(normalize(cameraPosition.sub(positionWorld)).y.abs())), vec3(0.62, 0.66, 0.64), foam); m.roughnessNode = mix(float(0.2), float(0.9), foam); return m;
}
/** m over the channel's floor: beside the channel, under the walkways and in their gaps, it never gets higher, and so never over a dry floor */
export const BRIM = 0.5;
/** foam and spray at the head of the wave */
const DROPS = 420;
/** where the red lamps hang: x and z */
const REDS: readonly (readonly [number, number])[] = [[0, Z.end - 0.3], [0, Z.back + 0.3], ...[7, 15, 23, 31].flatMap((z) => [[-WALL + 0.16, z], [WALL - 0.16, z + 2]] as const)];
/** The water: a dark sheet in the channel that rises behind a white front, red lamps along the whole drain that wake when it is let go, and what it does to them all */
export function water(game: Game): Extra & { flood: Flood } {
  const flood = new Flood(), g = new THREE.Group(), N = 170, long = Z.sluice - Z.drain;
  const front = uniform(1e4), wetSkin = blackWater(front), foam = new THREE.MeshStandardNodeMaterial({ color: 0xc4cdca, roughness: 0.7 }), red = new THREE.MeshBasicNodeMaterial({ color: 0x200202 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(WALL * 2, long, WALL * 2, N).rotateX(-Math.PI / 2), wetSkin); sheet.position.set(0, DEEP, (Z.drain + Z.sluice) / 2); sheet.frustumCulled = false; g.add(sheet);
  const head = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.024, 0), foam, DROPS), m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(); head.frustumCulled = false; head.visible = false; g.add(head);
  // (whichever way he looks, and with the sound off, he sees one of them; and one red light goes along with him, so that walls, floor and men turn red round him)
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 14, 10), red, REDS.length), light = new THREE.PointLight(new THREE.Color().setRGB(1, 0.12, 0.05), 0, 18, 1.4); REDS.forEach(([x, z], i) => bulb.setMatrixAt(i, m.makeTranslation(x, 3, z))); bulb.frustumCulled = false; g.add(bulb, light); game.scene.add(g);
  const y = sheet.geometry.attributes.position as THREE.BufferAttribute, taken = new Set<object>(); let t = 0, heard = false;
  return {
    flood,
    tick(dt) {
      const { fight } = game, { hero, fighter } = fight, p = hero.pos, go = flood.tick(dt);
      if (flood.warns > 0 && !heard) { heard = true; game.sound('bell', v(0, 1.5, Z.end)); } if (go) { heard = false; taken.clear(); game.sound('flame_burst', v(0, 0, Z.sluice)); }
      if (flood.front === null) return;
      if (!taken.has(hero) && flood.takes(p)) { taken.add(hero); const share = Math.min(SWEEPS.share, (fighter.hp - 2) / fighter.maxHp); if (share > 0) fighter.scathe('water', share, { x: 0, y: 0, z: -1 }, SWEEPS.knock, 'stagger'); }
      for (const f of fight.foes) if (f.alive && !taken.has(f) && flood.takes(f.pos)) { taken.add(f); f.hurl(0, -SWEEPS.foe, SWEEPS.lift); }
    },
    draw(dt) {
      t += dt; const f = flood.front; front.value = f ?? 1e4; for (let i = 0; i <= N; i++) { const z = -long / 2 + (long * i) / N, h = 0.03 + flood.over(z + sheet.position.z) + 0.02 * Math.sin(z * 2.1 + t * 7) * (0.3 + flood.level); for (let k = 0; k <= WALL * 2; k++) y.setY(i * (WALL * 2 + 1) + k, Math.abs(k - WALL) < CHANNEL ? h : Math.min(h, BRIM)); } y.needsUpdate = true; sheet.geometry.computeVertexNormals();
      head.visible = f !== null; if (f !== null) { for (let i = 0; i < DROPS; i++) {
        // one in four rides on the crest, the others are thrown ahead of it and fall; each is drawn out along its way
        const a = i * 2.399, x = -CHANNEL + ((i * 0.618) % 1) * CHANNEL * 2, age = (t * 2.3 + i * 0.377) % 1, flies = i % 4 > 0, z = flies ? f + 0.5 - age * 1.9 : f + 0.55 + 0.5 * Math.sin(a * 5) * age;
        at.set(x, DEEP + (flies ? 0.75 + 1.5 * age - 2.3 * age * age : flood.over(z) + 0.02), z); const s = (0.35 + 0.9 * ((i * 0.731) % 1)) * (1 - 0.6 * age); size.set(s, s * (flies ? 0.8 : 0.45), s * (flies ? 2.2 : 1.7)); head.setMatrixAt(i, m.compose(at, q, size)); } head.instanceMatrix.needsUpdate = true; }
      const on = flood.warns > 0 ? 0.5 + 0.5 * Math.sin(t * 18) : f !== null ? 1 : 0; red.color.setRGB(0.025 + 6 * on, 0.002 + 0.35 * on, 0.002 + 0.12 * on); light.intensity = (f === null ? 55 : /* (or the foam is red) */ 5) * on; light.position.set(0, 3.2, Math.max(Z.back + 1, Math.min(Z.end - 1.1, game.hero.pos.z + 2)));
    },
    stop() { game.scene.remove(g); for (const o of [sheet, head, bulb]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } },
  };
}
