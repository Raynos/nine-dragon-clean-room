// Talks in tight places: ten of them, with the camera that the game uses for a talk. ?place=0 to 9 begins with that one, ?bare
// hides what is over the picture, and window.tight.go(seconds) steps it for a still.
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../src/actors/camera';
import { type BoxCol, Physics } from '../../src/core/physics';
import { Person } from '../../src/film/people';
import { TIGHT } from '../../src/film/tight';
import { TalkCam } from '../../src/game/talk-cam';

const box = (x: number, y: number, z: number, hx: number, hy: number, hz: number): BoxCol => ({ x, y, z, hx, hy, hz });
const q = new URLSearchParams(location.search), names = Object.keys(TIGHT), pick = document.getElementById('place') as HTMLSelectElement;
const renderer = new THREE.WebGPURenderer({ canvas: document.getElementById('gl') as HTMLCanvasElement, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true;
await renderer.init();
for (const n of names) pick.append(new Option(n, n));
if (q.has('bare')) for (const id of ['place', 'words']) document.getElementById(id)!.hidden = true;

const scene = new THREE.Scene(), lens = new THREE.PerspectiveCamera(52, 1, 0.1, 80), room = new THREE.Group(), wall = new THREE.MeshStandardNodeMaterial({ color: 0x8a8f95, roughness: 0.9 });
scene.background = new THREE.Color(0x8f9aa6); scene.add(room, new THREE.HemisphereLight(0xdfe8f2, 0x5b554c, 1.8));
const sun = new THREE.DirectionalLight(0xffe2bd, 2); sun.position.set(-4, 9, 5); sun.castShadow = true; scene.add(sun);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardNodeMaterial({ color: 0x6d7278 })); floor.receiveShadow = true; scene.add(floor);
const still = { x: 0, y: 0, z: 0 }, people = [new Person('tao'), new Person('ho'), new Person('guard')];
for (const p of people) scene.add(p.mesh);

let cam!: SpringCamera, talk!: TalkCam, t = 0, at!: (typeof TIGHT)[string];
async function open(name: string): Promise<void> {
  const phys = await Physics.create(); at = TIGHT[name]; pick.value = name; t = 0;
  phys.addStatic([box(0, -0.5, 0, 30, 0.5, 30), ...at.walls.map(([x, y, z, hx, hy, hz]) => box(x, y, z, hx, hy, hz))]); phys.step();
  room.clear(); for (const [x, y, z, hx, hy, hz] of at.walls) { const m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, hy * 2, hz * 2), wall); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; room.add(m); }
  cam = new SpringCamera(phys); talk = new TalkCam(cam, phys); cam.yaw = Math.atan2(at.him[0] - at.them[0][0], at.him[1] - at.them[0][1]) + 0.6;
}
function frame(dt: number): void {
  const w = innerWidth, h = innerHeight, feet = { x: at.him[0], y: 0.02, z: at.him[1] }, who = Math.floor(t / 3) % at.them.length, them = at.them.map(([x, z]) => ({ x, y: 0.02, z }));
  t += dt; cam.shot.boom = 1; talk.update(dt, who, them[who], feet, w / h); cam.update(dt, feet, w / h);
  people.forEach((p, i) => {
    const me = i ? them[i - 1] : feet, to = i ? feet : them[who]; p.mesh.visible = !!me && (!!i || cam.heroShown); if (!me) return;
    p.show({ pos: me, facing: Math.atan2(to.x - me.x, to.z - me.z), vel: still, lookAt: { ...to, y: 1.6 }, gaze: null, action: null, face: {}, line: null }, dt, still);
  });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false);
  lens.position.set(cam.eye.x, cam.eye.y, cam.eye.z); lens.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); lens.aspect = w / h; lens.fov = cam.fov; lens.near = cam.near; lens.updateProjectionMatrix();
  renderer.render(scene, lens);
}
pick.onchange = () => { void open(pick.value); };
await open(names[Number(q.get('place') ?? 0)] ?? names[0]);
let run = true;
Object.assign(window, { tight: { names, open, cam: () => cam, async go(secs: number) { run = false; for (let i = 0; i < Math.round(secs * 60); i++) { if (i % 20 === 0) await new Promise(requestAnimationFrame); frame(1 / 60); } } } });
let was = performance.now();
renderer.setAnimationLoop((now: number) => { const dt = Math.min(0.05, (now - was) / 1000); was = now; if (run) frame(Math.max(1e-3, dt)); });
