// One exchange in plain grey: Ren Tao's cut, and Zhen's parry with one hand. Seen from the side and over his shoulder, each at
// full speed and then slowed. On the game's own bodies; the swords meet by src/scene/clash.ts.
//   ?film=1&w=1280&h=720   nothing runs by itself: window.film.frame() goes on by a sixtieth of a second (tools/film/shoot.mjs)
import * as THREE from 'three/webgpu';
import { sound } from '../../src/film/noise';
import { COURIER_OUTFIT } from '../../src/hero/garments';
import { create, type Hero } from '../../src/hero/hero';
import { COURIER } from '../../src/hero/params';
import type { HeroState } from '../../src/hero/state';
import { nextPicture } from '../../src/render/step';
import { Clash, type Touch } from '../../src/scene/clash';
import { CROSS, nameOf } from '../../src/scene/clash-clips';

const q = new URLSearchParams(location.search), film = q.get('film') === '1', says = document.getElementById('says')!;
const renderer = new THREE.WebGPURenderer({ canvas: document.getElementById('gl') as HTMLCanvasElement, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const grey = (hex: number, rough = 0.8) => new THREE.MeshStandardNodeMaterial({ color: hex, roughness: rough });
const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(34, 16 / 9, 0.08, 60);
scene.background = new THREE.Color(0x8f9aa6); scene.add(new THREE.HemisphereLight(0xdfe8f2, 0x5b554c, 1.4));
const sun = new THREE.DirectionalLight(0xffe2bd, 3); sun.position.set(4, 7, -3); sun.target.position.set(0, 1, 0.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 16 }); scene.add(sun, sun.target);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), grey(0x6d7278)); floor.receiveShadow = true; scene.add(floor);

const stands = (x: number, z: number, facing: number): HeroState => ({ pos: { x, y: 0, z }, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', armed: true });
/** a body in one plain colour, its loose cloth left off */
function plain(hero: Hero, cloth: number): Hero {
  const m = grey(cloth), steel = new THREE.MeshStandardNodeMaterial({ color: 0xd5dade, roughness: 0.3, metalness: 0.6 });
  for (const mesh of hero.meshes) { if (mesh.name === 'cloth' || mesh.name === 'eyeShade' || mesh.name === 'umbrella') mesh.visible = false; else (mesh as THREE.Mesh).material = mesh.name === 'sword' ? steel : m; }
  scene.add(hero.group);
  return hero;
}
const tao = plain(create(COURIER, 1, 'heroPhone', { outfit: COURIER_OUTFIT }), 0x8a8680), zhen = plain(create({ ...COURIER, height: 1.72, sex: 1 }, 2, 'heroPhone', { outfit: { ...COURIER_OUTFIT, hat: null } }), 0x5f5560);

// sparks: thin streaks that fly the way both blades were going, and are gone in a quarter of a second
const N = 26, streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.006, 0.006, 1), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(6, 3.6, 1.4), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), N);
streaks.frustumCulled = false; streaks.visible = false; scene.add(streaks);
const glint = new THREE.PointLight(0xffc98a, 0, 3, 2); scene.add(glint);
const sparks = Array.from({ length: N }, () => ({ at: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }));
let lit = 0, seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function strike(where: THREE.Vector3): void {
  for (const s of sparks) { s.at.copy(where); s.v.set(rnd() * 2 - 0.4, rnd() * 1.8 - 0.3, rnd() * 2 - 1).normalize().multiplyScalar(1.5 + rnd() * 3.5); s.life = 0.12 + rnd() * 0.16; }
  glint.position.copy(where); lit = 1; streaks.visible = true;
}
const m4 = new THREE.Matrix4(), turn = new THREE.Quaternion(), size = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), way = new THREE.Vector3();
function fly(dt: number): void {
  sparks.forEach((s, i) => {
    s.life -= dt; s.v.y -= 9.8 * dt; s.at.addScaledVector(s.v, dt);
    const long = s.life > 0 ? Math.min(0.12, s.v.length() * 0.022) : 0;
    turn.setFromUnitVectors(Z, way.copy(s.v).normalize()); streaks.setMatrixAt(i, m4.compose(s.at, turn, size.set(long ? 1 : 0, long ? 1 : 0, long)));
  });
  streaks.instanceMatrix.needsUpdate = true;
  lit = Math.max(0, lit - dt / 0.09); glint.intensity = 7 * lit;
}

/** the four times it is shown: from where, and how fast */
type Spot = readonly [number, number, number];
const CAMS: Record<'side' | 'shoulder', { eye: Spot; at: Spot }> = { side: { eye: [2.75, 1.45, 0.75], at: [0, 1.12, 0.85] }, shoulder: { eye: [-0.95, 1.72, -1.15], at: [0.12, 1.25, 0.95] } };
const SHOWN = [{ cam: 'side', slow: 1 }, { cam: 'side', slow: 0.22 }, { cam: 'shoulder', slow: 1 }, { cam: 'shoulder', slow: 0.22 }] as const;
const HIT = 0.95;
const marks: { id: string; t: number; gain: number }[] = [], touched: string[] = [];
let ctx: AudioContext | null = null, clock = 0, i = -1, t = 0, clash!: Clash, swung = false;
const play = (id: string, gain: number) => { if (ctx) sound(ctx, ctx.destination, id, ctx.currentTime, gain); else marks.push({ id, t: clock, gain }); };
function next(): void {
  i++; t = 0; swung = false;
  const s = SHOWN[i % SHOWN.length];
  clash = new Clash({ hero: tao, st: stands(0, 0, 0), ...CROSS.tao, clip: nameOf(CROSS.tao.clip) }, { hero: zhen, st: stands(CROSS.x, CROSS.gap, Math.PI), ...CROSS.zhen, clip: nameOf(CROSS.zhen.clip) }, HIT, (where, how: Touch) => {
    strike(where); play('clash', 0.8); touched.push(`${s.cam} ${s.slow}: ${(how.gap * 100).toFixed(1)} cm`);
    says.textContent = `The blades meet, ${(how.gap * 100).toFixed(1)} cm from middle to middle.`;
  });
}
function step(real: number): void {
  if (i < 0 || t > clash.length + 0.35) { if (film && i === SHOWN.length - 1) { api.scenes.main = null; return; } next(); }
  const s = SHOWN[i % SHOWN.length], dt = real * (t > HIT - 0.16 && t < HIT + 0.42 ? s.slow : 1);
  // (a picture never steps over the hit: it stops at it)
  t = t < HIT - 1e-9 && t + dt > HIT ? HIT : t + dt;
  if (!swung && t > HIT - 0.14) { swung = true; play('swing', 0.5); }
  clash.show(t, dt); fly(dt);
  const c = CAMS[s.cam], tall = lens.aspect < 1;
  lens.position.set(...c.eye); if (tall) lens.position.sub(way.set(...c.at)).multiplyScalar(1.25).add(way);
  lens.fov = tall ? 52 : 34; lens.lookAt(...c.at); lens.updateProjectionMatrix();
  renderer.render(scene, lens);
}
const api = {
  scenes: { main: true as unknown, last: touched, stop() {} }, game: { told: touched }, marks, clash: () => clash, at: () => t, step,
  draws: () => renderer.info.render.drawCalls,
  frame(): number { nextPicture(renderer); clock += 1 / 60; step(1 / 60); return clock; },
  paint() {},
  async wave(): Promise<Blob> {
    const rate = 48000, off = new OfflineAudioContext(1, Math.ceil((clock + 0.5) * rate), rate);
    for (const m of marks) sound(off, off.destination, m.id, m.t, m.gain);
    const d = (await off.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2)), text = (o: number, s: string) => [...s].forEach((x, k) => v.setUint8(o + k, x.charCodeAt(0)));
    text(0, 'RIFF'); v.setUint32(4, 36 + d.length * 2, true); text(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); text(36, 'data'); v.setUint32(40, d.length * 2, true);
    d.forEach((x, k) => v.setInt16(44 + k * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
    return new Blob([v.buffer], { type: 'audio/wav' });
  },
};
Object.assign(window, { film: api });

async function boot(): Promise<void> {
  await renderer.init();
  const fit = (w: number, h: number, ratio: number) => { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); lens.aspect = w / h; };
  if (film) { says.hidden = true; fit(Number(q.get('w') ?? 1280), Number(q.get('h') ?? 720), 1); }
  else {
    const now = () => fit(innerWidth, innerHeight, Math.min(2, devicePixelRatio)); addEventListener('resize', now); now();
    addEventListener('pointerdown', () => { ctx ??= new AudioContext(); });
    let last = 0; renderer.setAnimationLoop((ms: number) => { const dt = last ? Math.min(0.05, (ms - last) / 1000) : 1 / 60; last = ms; step(dt); });
  }
  document.body.dataset.ready = '1';
}
boot().catch((e: unknown) => { document.body.dataset.ready = 'error ' + String(e instanceof Error ? e.stack : e); console.error(e); });
