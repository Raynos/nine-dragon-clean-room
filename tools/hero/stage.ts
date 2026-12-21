// The viewer's stage: a wet square at night with neon behind, a ramp and a
// flight of stairs to walk. A stand-in for the city, only good enough to judge
// a figure in the light it will live in.
import * as THREE from 'three/webgpu';
import { color, float, floor, fract, mix, mx_noise_float, positionWorld, smoothstep, vec2, vec3, abs, max, normalWorld } from 'three/tsl';

export interface Stage {
  scene: THREE.Scene;
  /** Ground height under a point. */
  ground(x: number, z: number): number;
  lights: { key: THREE.SpotLight; rimA: THREE.SpotLight; rimB: THREE.SpotLight; fill: THREE.PointLight; hemi: THREE.HemisphereLight };
  /** Studio look for form checks: even grey light, no neon. */
  setStudio(on: boolean): void;
}

export const RAMP = { x0: 6, x1: 9, z0: -2, z1: 6, rise: 2.2 };
export const STAIRS = { x0: -9, x1: -6, z0: -2, n: 12, rise: 0.175, run: 0.3 };

const LANDING = 9;

export function ground(x: number, z: number): number {
  if (x >= RAMP.x0 && x <= RAMP.x1 && z >= RAMP.z0) {
    if (z <= RAMP.z1) return ((z - RAMP.z0) / (RAMP.z1 - RAMP.z0)) * RAMP.rise;
    if (z <= RAMP.z1 + 3) return RAMP.rise;
  }
  if (x >= STAIRS.x0 && x <= STAIRS.x1 && z >= STAIRS.z0) {
    const i = Math.floor((z - STAIRS.z0) / STAIRS.run) + 1;
    if (i <= STAIRS.n) return i * STAIRS.rise;
    if (z <= STAIRS.z0 + STAIRS.n * STAIRS.run + LANDING) return STAIRS.n * STAIRS.rise;
  }
  return 0;
}

function wetStone(tint: number, puddles = true): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial();
  const p = positionWorld, n = abs(normalWorld);
  const at = mix(p.xz, vec2(p.x.add(p.z), p.y), smoothstep(0.4, 0.6, max(n.x, n.z)));
  const tile = at.mul(1 / 0.6), cell = floor(tile), f = fract(tile);
  const edge = smoothstep(0.0, 0.035, f.x).mul(smoothstep(0.0, 0.035, f.y)).mul(smoothstep(0.0, 0.035, f.x.oneMinus())).mul(smoothstep(0.0, 0.035, f.y.oneMinus()));
  const tone = mx_noise_float(vec3(cell, 3.1)).mul(0.25).add(0.8);
  const puddle = smoothstep(0.05, 0.4, mx_noise_float(vec3(p.xz.mul(0.45), 1.7)).add(mx_noise_float(vec3(p.xz.mul(1.9), 4.2)).mul(0.35)));
  const grain = mx_noise_float(vec3(at.mul(30), 0.3)).mul(0.08).add(1);
  m.colorNode = color(tint).mul(tone).mul(grain).mul(mix(0.35, 1, edge)).mul(mix(1, 0.55, puddle));
  m.roughnessNode = puddles ? mix(mix(float(0.42), float(0.6), tone.sub(0.7)), float(0.06), puddle.mul(edge)).add(edge.oneMinus().mul(0.3)) : mix(float(0.6), float(0.8), tone.sub(0.7)).add(edge.oneMinus().mul(0.2));
  m.metalnessNode = float(0);
  return m;
}

function neon(scene: THREE.Scene, hex: number, power: number, x: number, y: number, z: number, w: number, h: number, ry: number) {
  const m = new THREE.MeshBasicNodeMaterial();
  m.colorNode = color(hex).mul(power);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  mesh.position.set(x, y, z); mesh.rotation.y = ry;
  scene.add(mesh);
  return mesh;
}

/** Dressing for the proof scene: a wall beside the stairs, a rail, a gate on the landing, Old Yeung's stall and its lamp. */
export function buildSet(scene: THREE.Scene) {
  const stone = wetStone(0x2a2d31, false), wood = wetStone(0x3a2a1c, false), cloth = wetStone(0x4a1a16, false);
  const box = (m: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, rz = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z); b.rotation.set(rx, 0, rz); b.castShadow = b.receiveShadow = true; scene.add(b); return b;
  };
  const top = STAIRS.n * STAIRS.rise, zt = STAIRS.z0 + STAIRS.n * STAIRS.run, slope = Math.atan2(top, zt - STAIRS.z0);
  // the wall the stairs run along, with pipes and a sign
  box(stone, -9.6, 5, 1, 1.2, 10, 30);
  for (const [y, r] of [[2.9, 0.05], [3.15, 0.035], [6.2, 0.07]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 30, 8).rotateX(Math.PI / 2), wood); p.position.set(-8.95, y, 1); scene.add(p); }
  scene.add(neon(scene, 0x19e6d2, 2.2, -8.98, 4.6, -0.6, 0.5, 2.2, Math.PI / 2), neon(scene, 0xff2a6d, 4, -8.98, 4.9, 5.2, 2.2, 0.6, Math.PI / 2));
  // a rail on the open side
  const rl = Math.hypot(top, zt - STAIRS.z0);
  box(wood, -6.05, top / 2 + 0.95, (STAIRS.z0 + zt) / 2, 0.06, 0.06, rl, -slope);
  for (let i = 0; i <= 4; i++) { const u = i / 4; box(wood, -6.05, u * top + 0.475, STAIRS.z0 + u * (zt - STAIRS.z0), 0.05, 0.95, 0.05); }
  box(wood, -6.05, top + 0.95, zt + 4.5, 0.06, 0.06, 9); for (let i = 1; i <= 4; i++) box(wood, -6.05, top + 0.475, zt + i * 2.25, 0.05, 0.95, 0.05);
  // a gate on the landing
  box(stone, -8.6, top + 1.7, zt + 6.2, 0.5, 3.4, 0.5); box(stone, -6.4, top + 1.7, zt + 6.2, 0.5, 3.4, 0.5); box(wood, -7.5, top + 3.5, zt + 6.2, 3.4, 0.35, 0.7);
  scene.add(neon(scene, 0xffb347, 4, -7.5, top + 4.15, zt + 6.0, 1.5, 0.5, Math.PI));
  // the stall: a counter, a cabinet behind, an awning on posts, a lamp
  box(wood, -4.7, 0.42, -3.1, 1.7, 0.84, 0.75); box(wood, -4.1, 0.9, -2.3, 0.6, 1.8, 0.7);
  for (const [x, z] of [[-5.6, -3.7], [-3.7, -3.7], [-5.6, -2.3], [-3.7, -2.3]]) box(wood, x, 1.15, z, 0.06, 2.3, 0.06);
  box(cloth, -4.65, 2.34, -3.05, 2.3, 0.05, 1.9, 0.16);
  for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.09, 14), wood); c.position.set(-4.5, 0.89 + i * 0.095, -3.1); c.castShadow = true; scene.add(c); }
  // across the square: a lamp post and a lit shop front, so a face shot toward the square has something behind it
  box(wood, -4.4, 1.6, -8.0, 0.08, 3.2, 0.08); box(stone, -3.6, 1.5, -10.6, 3.2, 3, 0.4);
  for (let i = 0; i < 3; i++) neon(scene, 0xc8641e, 0.22 + 0.08 * i, -4.4 + i * 0.8, 1.6, -10.38, 0.62, 1.3, 0);
  neon(scene, 0xff2a6d, 2.2, -1.75, 2.6, -10.38, 0.3, 2, 0);
  const lampM = new THREE.MeshBasicNodeMaterial(); lampM.colorNode = color(0xffa24a).mul(6);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 10).scale(1, 1.25, 1), lampM); lamp.position.set(-5.5, 1.98, -3.75); scene.add(lamp);
  const glow = new THREE.PointLight(0xffa050, 14, 9, 1.8); glow.position.set(-5.55, 1.9, -3.95); scene.add(glow);
  const lamp2 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 10), lampM); lamp2.position.set(-4.4, 3.25, -8.0); scene.add(lamp2);
}

export function buildStage(): Stage {
  const scene = new THREE.Scene();
  const night = new THREE.Color(0x05070b);
  scene.background = night;
  scene.fog = new THREE.FogExp2(0x070a10, 0.028);

  const floorM = wetStone(0x3a3d42);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), floorM);
  floor.receiveShadow = true;
  scene.add(floor);

  const block = wetStone(0x2c2f33);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), block);
    b.position.set(x, y, z); b.rotation.x = rx; b.castShadow = b.receiveShadow = true;
    scene.add(b);
  };
  // ramp, with a landing
  const rl = Math.hypot(RAMP.z1 - RAMP.z0, RAMP.rise), ra = Math.atan2(RAMP.rise, RAMP.z1 - RAMP.z0);
  box((RAMP.x0 + RAMP.x1) / 2, RAMP.rise / 2 - 0.1 * Math.cos(ra), (RAMP.z0 + RAMP.z1) / 2 + 0.1 * Math.sin(ra), RAMP.x1 - RAMP.x0, 0.2, rl, -ra);
  box((RAMP.x0 + RAMP.x1) / 2, RAMP.rise / 2, RAMP.z1 + 1.5, RAMP.x1 - RAMP.x0, RAMP.rise, 3);
  // stairs
  for (let i = 1; i <= STAIRS.n; i++) {
    const h = i * STAIRS.rise;
    box((STAIRS.x0 + STAIRS.x1) / 2, h / 2, STAIRS.z0 + (i - 0.5) * STAIRS.run, STAIRS.x1 - STAIRS.x0, h, STAIRS.run);
  }
  const top = STAIRS.n * STAIRS.rise;
  box((STAIRS.x0 + STAIRS.x1) / 2, top / 2, STAIRS.z0 + STAIRS.n * STAIRS.run + LANDING / 2, STAIRS.x1 - STAIRS.x0, top, LANDING);
  // walls that carry the signs
  const n0 = scene.children.length;
  box(0, 5, -14, 40, 10, 1); box(-16, 5, 2, 1, 10, 40); box(16, 5, 2, 1, 10, 40); box(0, 5, 18, 40, 10, 1);
  const walls = scene.children.slice(n0);

  const signs = new THREE.Group();
  scene.add(signs);
  const sg = (hex: number, pw: number, x: number, y: number, z: number, w: number, h: number, ry: number) => signs.add(neon(scene, hex, pw, x, y, z, w, h, ry));
  sg(0xff2a6d, 5, -5.5, 4.2, -13.4, 1.1, 4.5, 0); sg(0x19e6d2, 4, 4.5, 5.0, -13.4, 3.6, 0.9, 0); sg(0xffb347, 3, 9, 2.6, -13.4, 1.6, 1.6, 0);
  sg(0x19e6d2, 4, -15.4, 3.8, 3, 0.9, 4.2, Math.PI / 2); sg(0xff2a6d, 4, 15.4, 4.4, -3, 3.2, 1, -Math.PI / 2);
  sg(0xff5a36, 4, 15.4, 3.2, 8, 1, 3.6, -Math.PI / 2); sg(0xffb347, 3, -6, 3.4, 17.4, 2.4, 1.2, Math.PI); sg(0x4d7cff, 4, 7, 5, 17.4, 1, 4, Math.PI);

  const hemi = new THREE.HemisphereLight(0x8fa8c8, 0x2a2018, 0.7);
  const key = new THREE.SpotLight(0xffe9cf, 105, 30, 0.5, 0.8, 1.6);
  key.position.set(3.5, 7.5, 5.5); key.target.position.set(0, 1, 0);
  key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  key.shadow.camera.near = 2; key.shadow.camera.far = 22;
  const rimA = new THREE.SpotLight(0xff3a78, 120, 30, 0.6, 0.8, 1.6);
  rimA.position.set(-5, 3.8, -6.5); rimA.target.position.set(0, 1.2, 0);
  const rimB = new THREE.SpotLight(0x35d6cc, 90, 30, 0.6, 0.8, 1.6);
  rimB.position.set(6, 4.5, -5); rimB.target.position.set(0, 1.2, 0);
  const fill = new THREE.PointLight(0xffa050, 22, 14, 1.8);
  fill.position.set(-2.6, 1.7, 3.4);
  scene.add(hemi, key, key.target, rimA, rimA.target, rimB, rimB.target, fill);

  const studioLights = new THREE.Group();
  const s1 = new THREE.DirectionalLight(0xffffff, 2.2); s1.position.set(2, 4, 5);
  const s2 = new THREE.DirectionalLight(0xdde6ff, 1.2); s2.position.set(-4, 3, -4);
  studioLights.add(s1, s2, new THREE.HemisphereLight(0xffffff, 0x777777, 1.3));
  studioLights.visible = false;
  scene.add(studioLights);

  const neonLights = [hemi, key, rimA, rimB, fill];
  return {
    scene, ground, lights: { key, rimA, rimB, fill, hemi },
    setStudio(on: boolean) {
      studioLights.visible = on;
      for (const l of neonLights) l.visible = !on;
      signs.visible = !on;
      for (const w of walls) w.visible = !on;
      scene.background = on ? new THREE.Color(0x8a8f96) : night;
      (scene.fog as THREE.FogExp2).density = on ? 0 : 0.028;
      (scene.fog as THREE.FogExp2).color.set(on ? 0x8a8f96 : 0x070a10);
    },
  };
}
