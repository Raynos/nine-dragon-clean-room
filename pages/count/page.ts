// Looking at a thing for a full second, and counting a tower down as his eye passes its floors. ?at=tower begins there
// ?bot=1: somebody looks for him
import * as THREE from 'three/webgpu';
import { Input, type Action } from '../../src/core/input';
import { Asking, type Heard } from '../../src/play/ask';
import { pressPicture } from '../../src/play/button';
import { aside, eyeOf, Floors, Look, type Sight, type Tower } from '../../src/play/look';
import { apart } from '../../src/life/shelf';
import { Stage } from '../../src/life/stage';
import { M } from '../../src/metrics';
import { TickClock } from '../../src/render/frames';
import { touchControls } from '../../src/ui/touch';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';

const q = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!, stage = new Stage($('gl') as HTMLCanvasElement, 0x141a26, 1600), { scene, camera } = stage;
const shelf = await apart('count'), visit = new Visit(new City(shelf), shelf), keeper = new Keeper(visit), input = new Input(stage.canvas), clock = new TickClock(), touch = matchMedia('(pointer: coarse)').matches, thumbs = touchControls(input, touch);
camera.far = 2000; stage.sun.intensity = 0.7;

// ---- a round table, and three things on it that nobody points at
const HOME = { x: 0, y: 1.6, z: 0 };
const THINGS: readonly (Sight & { name: string; hue: number; size: [number, number, number] })[] = [
  { id: 'clean-bowl', name: 'a clean bowl', at: { x: -1.1, y: 0.86, z: -2.6 }, r: 0.1, hue: 0xe9e4d6, size: [0.2, 0.1, 0.2] },
  { id: 'white-card', name: 'a white card', at: { x: 0.2, y: 0.83, z: -3.2 }, r: 0.08, hue: 0xffffff, size: [0.16, 0.02, 0.1] },
  { id: 'empty-table', name: 'an empty table', at: { x: 3.4, y: 0.75, z: -5 }, r: 0.4, hue: 0x8a5a3a, size: [0.9, 0.05, 0.9] },
];
const solid = (hue: number): THREE.MeshStandardNodeMaterial => new THREE.MeshStandardNodeMaterial({ color: hue, roughness: 0.7 });
function box(at: { x: number; y: number; z: number }, size: readonly [number, number, number], m: THREE.Material): THREE.Mesh { const o = new THREE.Mesh(new THREE.BoxGeometry(...size), m); o.position.set(at.x, at.y, at.z); scene.add(o); return o; }
box({ x: 0, y: -0.05, z: -4 }, [14, 0.1, 12], solid(0x4a423c)); box({ x: -0.3, y: 0.76, z: -2.9 }, [2.6, 0.08, 1.5], solid(0x6b2f25));
const seen = THINGS.map((t) => { const m = solid(t.hue); m.emissive.set(0xffcf8a); m.emissiveIntensity = 0; box(t.at, t.size, m); return m; });

// ---- the tower across the valley: lit to sixty-one, dark above
const tower: Tower = { x: -160, z: -360, low: -110, storey: 4, top: 61, meet: 40 }, floors = new Floors(tower), WIDE = 9;
const wall = box({ x: tower.x, y: tower.low + 75 * 2, z: tower.z }, [34, 75 * 4, 34], solid(0x1c222c)); wall.lookAt(0, wall.position.y, 0);
const panes = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.4, 2.1), new THREE.MeshBasicNodeMaterial({ color: 0xffffff, fog: false }), tower.top * WIDE), hue = new THREE.Color(), front = new THREE.Vector3(-tower.x, 0, -tower.z).normalize(), side = new THREE.Vector3(front.z, 0, -front.x), turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), front);
for (let f = 0; f < tower.top; f++) for (let w = 0; w < WIDE; w++) {
  const p = new THREE.Vector3(tower.x, tower.low + (f + 0.5) * tower.storey, tower.z).addScaledVector(front, 17.3).addScaledVector(side, (w - (WIDE - 1) / 2) * 3.5);
  panes.setMatrixAt(f * WIDE + w, new THREE.Matrix4().compose(p, turn, new THREE.Vector3(1, 1, 1)));
}
panes.frustumCulled = false; scene.add(panes);
function light(): void {
  for (let f = 1; f <= tower.top; f++) { hue.set(floors.had.has(f) ? 0xffffff : f <= floors.hers ? 0x9fd6ff : 0xb8863f); if (f === floors.floor) hue.offsetHSL(0, 0, 0.16); for (let w = 0; w < WIDE; w++) panes.setColorAt((f - 1) * WIDE + w, hue); }
  panes.instanceColor!.needsUpdate = true;
}

// ---- where he looks
let yaw = 0, pitch = -0.25, counting = false, last = '';
const toward = (at: { x: number; y: number; z: number }): [number, number] => [Math.atan2(-(at.x - HOME.x), -(at.z - HOME.z)), Math.atan2(at.y - HOME.y, Math.hypot(at.x - HOME.x, at.z - HOME.z))];
const floorAt = (n: number) => ({ x: tower.x, y: tower.low + (n - 0.5) * tower.storey, z: tower.z });
const look = new Look(), hold = new Asking({ button: 'interact', how: 'hold', say: 'Count', secs: 1e9 }), turned = { x: 0, y: 0 };
const picture = pressPicture({ name: () => 'E', down: (b) => input.set(b as Action, true), up: (b) => input.set(b as Action, false) });
$('ask').append(picture.el);
const button = (text: string, act: () => void): HTMLButtonElement => { const b = document.createElement('button'); b.className = 'plain'; b.type = 'button'; b.textContent = text; b.onclick = () => { act(); b.blur(); }; return b; };
function go(there: boolean): void { counting = there; [yaw, pitch] = toward(there ? floorAt(66) : { x: 0, y: 0.6, z: -4 }); if (there) hold.start(); else hold.stop(); }
$('acts').append(button('The table', () => go(false)), button('The tower', () => go(true)), button('Forget all', () => { visit.looked.save.at.length = 0; floors.had.clear(); last = ''; keeper.now(); }));

/** on glass he only looks here: no button of the fight */
const LOOKS = { shown: [] };
let time = 0;
const bot = q.get('bot') === '1';
function tick(): void {
  time += M.tick; input.update(time);
  if (bot && counting) [yaw, pitch] = toward(floorAt(Math.max(39.5, 63 - Math.max(0, time - 1) * 4)));
  if (bot && !counting) [yaw, pitch] = toward(THINGS[Math.min(2, Math.floor(time / 1.6))].at);
  const eye = eyeOf(HOME, yaw, pitch);
  if (counting) {
    // (a hold that is never over: he only has to keep it down)
    if (bot) input.set('interact', true);
    hold.tick({ held: (b) => input.isHeld(b as Action), hit: (b, early) => input.consume(b as Action, early) });
    const n = floors.tick(M.tick, eye, bot || hold.down.first === 1);
    if (n) last = `Floor ${n}.`;
  } else {
    const id = look.tick(M.tick, eye, THINGS);
    if (id && !visit.looked.has(id)) { visit.looked.add(id); keeper.soon(); }
  }
  keeper.tick(M.tick);
}
go(q.get('at') === 'tower');
void stage.run((dt) => {
  input.consumeLook(turned);
  const slow = counting ? 0.35 : 1;
  yaw -= turned.x * slow; pitch = Math.max(-1.2, Math.min(1.2, pitch - turned.y * slow));
  for (let n = clock.advance(dt); n > 0; n--) tick();
  camera.fov += ((counting ? 24 : 52) - camera.fov) * Math.min(1, dt * 5); camera.position.set(HOME.x, HOME.y, HOME.z); camera.rotation.set(pitch, yaw, 0, 'YXZ'); camera.updateProjectionMatrix();
  stage.shine(HOME); light(); thumbs(false, LOOKS); picture.draw(counting ? hold : null, [] as Heard[], input.device === 'touch' || touch);
  THINGS.forEach((t, n) => { seen[n].emissiveIntensity = visit.looked.has(t.id) ? 0.55 : look.share(t.id) * 0.4; });
  const has = THINGS.filter((t) => visit.looked.has(t.id)).map((t) => t.name), skip = floors.skipped, eye = eyeOf(HOME, yaw, pitch), near = THINGS.find((t) => aside(eye, t).off < 0.09);
  const says = counting ? (floors.done ? `They meet at floor ${tower.meet}. He has ${floors.count}.` : floors.his ? `${last} She is at ${floors.hers}.` : 'Hold the button, find the highest light, and look slowly down.') : has.length ? `He has looked at ${has.join(', ')}.` : 'Nobody points at anything. Look at a thing for a full second.';
  const more = counting ? (skip.length && !floors.done ? `Too fast: he skipped ${skip.length > 6 ? `${skip.length} floors` : skip.join(', ')}. Look up again.` : 'White: his floors. Blue: hers, coming up.') : near ? `He is looking at ${near.name}.` : 'It is kept: open the page again, and he still knows.';
  if ($('says').textContent !== says) $('says').textContent = says;
  if ($('more').textContent !== more) $('more').textContent = more;
});
Object.assign(window, { count: { floors, visit, look: (y: number, p: number) => { yaw = y; pitch = p; } } });
