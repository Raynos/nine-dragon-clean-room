// The signals beside the line of the 6:10: seven iron masts, each with an arm as long as the track is wide, painted red and cream. They stand up out of the way until the Rail King's fight
// lets them down before the train (src/rides/city-king.ts says when, and where each one stands): then an arm lies over the roofs at the height of a head, and its lamp burns red.
import * as THREE from 'three/webgpu';
import { normalGeometry, normalWorldGeometry, overrideNodes, positionGeometry, positionWorld } from 'three/tsl';
import type { Wear } from '../../../pages/one/stage';
import { type Paint, Shape } from '../../look/parts/shape';
import { scanMaterial, weather } from '../../look/scans/material';
import { type Arm, HANGS, SIGNALS } from '../../rides/city-king';
import { TRACK } from '../../rides/city-train';
import { BEAM } from '../../rides/line';
import { CAR } from '../../rides/train';

/** from the middle of the track to a mast (m), how far its arm goes, how high the mast stands over the pivot, the pivot over the rails, half an arm's height; and how steep an arm stands when it is up (rad) */
const OUT = 3.05, LONG = 5.7, OVER = 1.9, HIGH = CAR.rails + HANGS, HALF = (BEAM.high - BEAM.low) / 2, UP = 1.5;
const IRON: Paint = { scan: 'metal-flaking', tint: [0.8, 0.8, 0.85], grime: 0.8, wet: 0.2 }, RED: Paint = { scan: 'metal-flaking', tint: [2.1, 0.32, 0.2], grime: 0.5, wet: 0.25 }, CREAM: Paint = { scan: 'plain', tint: [0.62, 0.54, 0.38], grime: 0.6, wet: 0.2 }, FOOT: Paint = { scan: 'plain', tint: [0.2, 0.19, 0.18], grime: 0.9 };
const DARK: Paint = { ...IRON, tint: [0.16, 0.16, 0.18] }, AMBER: Paint = { scan: 'plain', tint: [1, 0.6, 0.2], glow: 2.4 };

/** four angle irons with laths between them, and the head with its lamp. Its middle at 0, 0; the track lies towards -z */
function mast(s: Shape): void {
  const top = HIGH + OVER, a = 0.17; s.box([-0.36, 0, -0.36], [0.36, 0.34, 0.36], FOOT, { bevel: 0.03 });
  for (const x of [-a, a]) for (const z of [-a, a]) s.box([x - 0.03, 0.3, z - 0.03], [x + 0.03, top, z + 0.03], IRON);
  for (let y = 0.5, k = 0; y < top - 0.4; y += 0.55, k++) { const d = k % 2 ? 1 : -1; for (const e of [-a, a]) { s.tube([[-a * d, y, e], [a * d, y + 0.55, e]], 0.012, IRON, 4); s.tube([[e, y, -a * d], [e, y + 0.55, a * d]], 0.012, IRON, 4); } }
  for (const x of [-a, a]) s.box([x * 1.25 - 0.05, HIGH - 0.22, -0.28], [x * 1.25 + 0.05, HIGH + 0.22, 0.2], IRON, { bevel: 0.01 });
  s.box([-0.24, top, -0.24], [0.24, top + 0.06, 0.24], IRON, { bevel: 0.01 });
  // (the head hangs out towards the track, and shows its lamp to both sides)
  s.box([-0.12, top - 0.62, -0.72], [0.12, top - 0.04, -0.3], DARK, { bevel: 0.02 });
  for (const x of [-1, 1]) s.tube([[x * 0.12, top - 0.33, -0.51], [x * 0.26, top - 0.33, -0.51]], 0.15, DARK, 14);
}
/** told from its pivot, lying: it goes out over the track towards -z, with its weight on the other end */
function arm(s: Shape): void {
  const n = 11, d = BEAM.thick / 2; for (let i = 0; i < n; i++) { const z0 = -LONG * ((i + 1) / n), z1 = -LONG * (i / n); s.box([-0.03, -HALF, z0], [0.03, HALF, z1], i % 2 ? CREAM : RED, { skip: 'zZ' }); }
  // the frame round the boards: it is this that one runs into
  for (const y of [-HALF, HALF]) s.box([-d * 0.55, y - 0.035, -LONG], [d * 0.55, y + 0.035, 0.1], IRON, { bevel: 0.008 });
  for (let i = 0; i <= 4; i++) s.box([-0.055, -HALF, -LONG * (i / 4) - 0.03], [0.055, HALF, -LONG * (i / 4) + 0.03], IRON);
  s.tube([[-0.3, 0, 0], [0.3, 0, 0]], 0.07, IRON, 12, true); s.box([-0.06, -0.09, 0], [0.06, 0.09, 1.05], IRON); s.box([-0.17, -0.3, 0.62], [0.17, 0.3, 1.1], { ...IRON, tint: [0.3, 0.3, 0.33] }, { bevel: 0.04 });
  for (const z of [-1.55, -OUT, -4.55]) for (const x of [-1, 1]) s.box([x * 0.08 - 0.035, -HALF - 0.11, z - 0.07], [x * 0.08 + 0.035, -HALF - 0.035, z + 0.07], AMBER);
}
/** it falls faster and faster, and gives a little as it lands */
const falls = (k: number): number => (k < 0.8 ? (k / 0.8) ** 2 : 1 - 0.05 * Math.sin((Math.PI * (k - 0.8)) / 0.2));

export class Signals {
  readonly group = new THREE.Group();
  private readonly masts: THREE.InstancedMesh; private readonly arms: THREE.InstancedMesh; private readonly lamps: THREE.InstancedMesh; private readonly home: THREE.Matrix4[];
  private readonly m = new THREE.Matrix4(); private readonly turn = new THREE.Matrix4(); private readonly red = new THREE.Color(); private t = 0; private last = '';
  constructor() {
    const made = (draw: (s: Shape) => void): THREE.InstancedMesh => { const s = new Shape(); draw(s); const m = new THREE.InstancedMesh(s.build(), new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), SIGNALS.length); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.group.add(m); return m; };
    this.group.name = 'the signals beside the line'; this.masts = made(mast); this.arms = made(arm);
    this.lamps = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.5, 16).rotateZ(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ fog: false }), SIGNALS.length); this.lamps.frustumCulled = false; this.group.add(this.lamps);
    // (one on the one side of the line, the next on the other)
    this.home = SIGNALS.map((x, i) => new THREE.Matrix4().makeRotationY(i % 2 ? Math.PI : 0).setPosition(x, TRACK.y, TRACK.z + (i % 2 ? -OUT : OUT)));
    this.home.forEach((h, i) => { this.masts.setMatrixAt(i, h); this.lamps.setMatrixAt(i, this.m.makeTranslation(0, HIGH + OVER - 0.33, -0.51).premultiply(h)); }); this.draw(0, null);
  }
  dress(wear: Wear): void {
    const sky = weather(); sky.wet.value = 0.2; const m = scanMaterial(wear.scans, wear.dirt, sky), own = positionGeometry.toVarying();
    for (const k of ['colorNode', 'roughnessNode', 'metalnessNode', 'aoNode', 'normalNode', 'emissiveNode'] as const) if (m[k]) m[k] = overrideNodes([[positionWorld, own], [normalWorldGeometry, normalGeometry]] as never, m[k] as never) as never;
    m.name = 'the signals'; this.masts.material = this.arms.material = m;
  }
  /** once a picture. Without arms: all of them stand up */
  draw(dt: number, arms: readonly Arm[] | null): void {
    this.t += dt; const lit = (this.t * 2.2) % 1 < 0.6, is = SIGNALS.map((_, i) => `${(arms?.[i]?.k ?? 0).toFixed(3)}${arms?.[i]?.down && lit}`).join(); if (is === this.last) return; this.last = is;
    this.home.forEach((h, i) => {
      const a = arms?.[i], on = !!a?.down && lit; this.arms.setMatrixAt(i, this.m.copy(h).multiply(this.turn.makeRotationX(UP * (1 - falls(a?.k ?? 0))).setPosition(0, HIGH, 0)));
      this.lamps.setColorAt(i, on ? this.red.setRGB(5, 0.5, 0.25) : this.red.setRGB(0.12, 0.012, 0.01));
    });
    this.arms.instanceMatrix.needsUpdate = true; this.lamps.instanceColor!.needsUpdate = true;
  }
  stop(): void { this.group.removeFromParent(); for (const m of [this.masts, this.arms, this.lamps]) { m.geometry.dispose(); m.dispose(); } }
}
