// The watcher drone, the company's eye (mission 7): a flat ring in the air with four fans in it and one round eye hung under it. The
// shape and the size of the plain one (foes/plain/machines.ts), so its lamp, its hits and the way it is known stay what they are: the
// ring 0.62 m, the eye 0.28 m under it. Pale plates with seams, one amber band, a gimbal, a lens that goes from white to red.
import * as THREE from 'three/webgpu';
import { uniform, vec3, mix } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const PI = Math.PI, R = 0.62, FAN = 0.235, OUT = 0.335;
const tint = (g: THREE.BufferGeometry, hue: number): THREE.BufferGeometry => {
  const a = g.index ? g.toNonIndexed() : g, c = new THREE.Color(hue), n = a.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  a.setAttribute('color', new THREE.BufferAttribute(col, 3)); a.deleteAttribute('uv'); return a;
};
const PALE = 0xb4bbbe, PLATE = 0x7d878d, DARK = 0x23282d, AMBER = 0xe0982e, STEEL = 0x9aa3a8;
const SHELL = new THREE.MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.25 });
const BLUR = new THREE.MeshBasicNodeMaterial({ color: 0x15181b, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });

/** the ring's outline, round in front and flat above, as a band of a lathe from one angle to another */
const rim = (from: number, long: number, grow: number, seg: number): THREE.BufferGeometry => new THREE.LatheGeometry([[-0.052, -0.02], [-0.03, -0.052], [0.03, -0.056], [0.062, -0.024], [0.066, 0.016], [0.034, 0.05], [-0.04, 0.05], [-0.054, 0.03], [-0.052, -0.02]].map(([x, y]) => new THREE.Vector2(R + x * (1 + grow), y * (1 + grow))), seg, from, long);
function shell(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], gap = 0.012;
  // eight plates with a dark seam between them; the amber band lies over two of them, left and right
  parts.push(tint(rim(0, PI * 2, -0.12, 56), DARK));
  for (let i = 0; i < 8; i++) parts.push(tint(rim((i / 8) * PI * 2 + gap, PI / 4 - gap * 2, 0, 7), i % 2 ? 0xa6adb1 : PALE));
  for (const a of [PI / 2, (3 * PI) / 2]) parts.push(tint(rim(a - 0.13, 0.26, 0.07, 4), AMBER));
  // the fans' tubes, a spider in each, and the arms that carry them
  for (let i = 0; i < 4; i++) {
    const a = (i / 4 + 0.125) * PI * 2, x = Math.cos(a) * OUT, z = Math.sin(a) * OUT;
    parts.push(tint(new THREE.LatheGeometry([[FAN, 0.03], [FAN + 0.012, 0.036], [FAN + 0.014, -0.03], [FAN, -0.034], [FAN, 0.03]].map(([r, y]) => new THREE.Vector2(r, y)), 26).translate(x, 0, z), PLATE));
    parts.push(tint(new THREE.CylinderGeometry(0.032, 0.026, 0.06, 12).translate(x, -0.004, z), DARK));
    for (let k = 0; k < 3; k++) parts.push(tint(new THREE.BoxGeometry(FAN * 2, 0.008, 0.012).rotateY((k * PI) / 3).translate(x, -0.026, z), DARK));
  }
  // the belly: a flat pod, its lid with vents, two aerials behind, the yoke the eye hangs in
  parts.push(tint(new THREE.SphereGeometry(0.15, 24, 14).scale(1, 0.62, 1).translate(0, -0.05, 0), PLATE), tint(new THREE.CylinderGeometry(0.098, 0.112, 0.03, 24).translate(0, 0.045, 0), PALE));
  for (let k = -2; k <= 2; k++) parts.push(tint(new THREE.BoxGeometry(0.1, 0.006, 0.01).translate(0, 0.062, k * 0.024), DARK));
  for (const x of [-0.05, 0.05]) parts.push(tint(new THREE.CylinderGeometry(0.003, 0.005, 0.2, 5).rotateX(-0.5).translate(x, 0.12, -0.13), DARK));
  for (const x of [-0.118, 0.118]) parts.push(tint(new THREE.BoxGeometry(0.014, 0.16, 0.05).translate(x, -0.17, 0.04), STEEL), tint(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 10).rotateZ(PI / 2).translate(x * 1.06, -0.23, 0.045), DARK));
  return mergeGeometries(parts)!;
}
/** the eye, its middle at the origin, looking along +z */
const eye = (): THREE.BufferGeometry => mergeGeometries([
  tint(new THREE.SphereGeometry(0.098, 24, 16), 0x343a40), tint(new THREE.TorusGeometry(0.066, 0.013, 8, 28).translate(0, 0, 0.074), STEEL), tint(new THREE.CylinderGeometry(0.074, 0.066, 0.04, 26, 1, true).rotateX(PI / 2).translate(0, 0, 0.092), DARK),
  // (a hood over the lens, as on a camera out in the rain)
  tint(new THREE.CylinderGeometry(0.086, 0.08, 0.07, 18, 1, true, PI * 0.62, PI * 0.76).rotateX(PI / 2).translate(0, 0, 0.105), PLATE),
])!;
let made: { shell: THREE.BufferGeometry; eye: THREE.BufferGeometry; lens: THREE.BufferGeometry; disc: THREE.BufferGeometry } | null = null;

export interface WatcherDrone {
  group: THREE.Group;
  /** The middle of the lens, on the group: the light goes from here */ lens: THREE.Object3D;
  /** Before every picture. `at`: its middle; `hot` 0 to 1: how sure it is of him; `eyes`: what it looks at; `lie` 0 to 1: shot down; `ahead`, `aside`: m/s, it leans into its way */
  draw(dt: number, o: { at: { x: number; y: number; z: number }; facing: number; hot?: number; eyes?: { x: number; y: number; z: number } | null; lie?: number; ahead?: number; aside?: number }): void;
  end(): void;
}
/** one of them. Four draws: the shell, the eye, the lens, the fans */
export function watcherDrone(): WatcherDrone {
  made ??= { shell: shell(), eye: eye(), lens: new THREE.SphereGeometry(0.058, 20, 10, 0, PI * 2, 0, PI * 0.42).rotateX(PI / 2).translate(0, 0, 0.05), disc: mergeGeometries([0, 1, 2, 3].flatMap((i) => { const a = (i / 4 + 0.125) * PI * 2; return [new THREE.CircleGeometry(FAN - 0.008, 26).rotateX(-PI / 2).translate(Math.cos(a) * OUT, 0.008, Math.sin(a) * OUT)]; }))! };
  const group = new THREE.Group(), sure = uniform(0), body = new THREE.Mesh(made.shell, SHELL), ball = new THREE.Mesh(made.eye, SHELL), glass = new THREE.MeshStandardNodeMaterial({ color: 0x0c1216, roughness: 0.08, metalness: 0.3 }), lens = new THREE.Mesh(made.lens, glass), fans = new THREE.Mesh(made.disc, BLUR), at = new THREE.Object3D();
  glass.emissiveNode = mix(vec3(1.6, 2.6, 2.9), vec3(2.6, 0.05, 0.02), sure);
  body.castShadow = ball.castShadow = body.receiveShadow = true; ball.position.set(0, -0.235, 0.045); at.position.set(0, 0, 0.11); ball.add(lens, at); group.add(body, ball, fans); group.name = 'watcher';
  const look = new THREE.Vector3(), turn = new THREE.Quaternion(), way = new THREE.Vector3(0, 0, 1), Z = new THREE.Vector3(0, 0, 1); let t = 0, down = 0, tilt = 0, roll = 0;
  return {
    group, lens: at,
    draw(dt, { at: p, facing, hot = 0, eyes = null, lie = 0, ahead = 0, aside = 0 }) {
      t += dt; down += (lie - down) * (1 - Math.exp(-dt * 8)); const k = 1 - Math.exp(-dt * 5), lean = (v: number): number => Math.max(-0.4, Math.min(0.4, v * 0.06)); tilt += (lean(ahead) - tilt) * k; roll += (lean(aside) - roll) * k;
      const wild = down > 0.1 && down < 0.97 ? Math.sin(t * 23) * 0.3 : 0;
      group.position.set(p.x, p.y + 0.28 + Math.sin(t * 1.7) * 0.05 * (1 - down), p.z); group.rotation.set(tilt + wild, facing, -roll - down * 0.9, 'YXZ'); fans.visible = down < 0.5; sure.value = Math.min(1, Math.max(0, hot));
      // (the eye turns by itself, not further than its yoke lets it)
      if (eyes && down < 0.1) { group.updateMatrixWorld(true); group.worldToLocal(look.set(eyes.x, eyes.y, eyes.z)).sub(ball.position).normalize(); look.z = Math.max(0.12, look.z); } else look.set(0, -0.5, 1);
      way.lerp(look.normalize(), 1 - Math.exp(-dt * 9)).normalize(); ball.quaternion.copy(turn.setFromUnitVectors(Z, way));
    },
    end() { group.removeFromParent(); glass.dispose(); },
  };
}
