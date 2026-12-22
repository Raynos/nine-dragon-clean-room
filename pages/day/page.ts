// One resident, followed for a whole day (row R2), on plain ground. The clock alone says where everybody is.
//   ?t=3000      so many seconds into the city     ?rate=60   so much faster     ?people=120   how many others
//   ?who=…       somebody else than the cook       &gl=1      WebGL2
// Tools read window.__day.
import * as THREE from 'three/webgpu';
import { CrowdView } from '../../src/crowd/view';
import { Things } from '../../src/crowd/things';
import { Days, type Hour } from '../../src/residents/day';
import { passersBy } from '../../src/residents/lives';
import { Residents, type Person } from '../../src/residents/residents';
import { Ways } from '../../src/residents/ways';
import { clearWay } from '../../src/town/clearing';
import { Clock, DAY } from '../../src/zone/clock';
import cook from './cook.json';
import { BOXES, NET, PLACES } from './ground';

const q = new URLSearchParams(location.search), num = (k: string, or: number): number => { const v = Number(q.get(k) ?? or); return Number.isFinite(v) ? v : or; }, $ = (id: string): HTMLElement => document.getElementById(id)!;
const small = matchMedia('(pointer: coarse)').matches || innerWidth < 720;
// (a clock of this page's own: a visitor's city is not touched)
const time = { t: Math.max(0, num('t', DAY * 10 / 24)), seed: 7 }, clock = new Clock(time), days = new Days(new Ways(NET), PLACES);
const COOK = cook as unknown as Person, folk: Person[] = [COOK, ...passersBy(days, num('people', 120), 5, [COOK])], residents = new Residents(days, clock, folk);
for (const f of days.faults(folk)) console.error(f); residents.settle({ x: 0, y: 0, z: 0 });

const canvas = $('gl') as HTMLCanvasElement, renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' });
await renderer.init();
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), sky = new THREE.Color(), fog = new THREE.Fog(sky, 40, 170), sun = new THREE.DirectionalLight(0xffffff, 3), air = new THREE.HemisphereLight(0xcfdcea, 0x7d766c, 1.5);
scene.background = sky; scene.fog = fog;
sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 });
scene.add(sun, sun.target, air);
const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
const size = (): void => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 68 : 52; camera.updateProjectionMatrix(); };
addEventListener('resize', size); size();
{
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.92 }), BOXES.length), to = new THREE.Matrix4(), c = new THREE.Color();
  BOXES.forEach((b, i) => { m.setMatrixAt(i, to.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z)); m.setColorAt(i, c.setHex(b.tone)); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
}
/** the light of each hour: sky, sun, how much of it, how much air */
const LIGHT: readonly (readonly [number, number, number, number, number])[] = [[0, 0x1b2233, 0x9fb4ea, 1.5, 1.5], [4.5, 0x222c40, 0x9fb4ea, 1.5, 1.5], [6.5, 0xc99a7c, 0xffc18a, 1.8, 1.1], [9, 0xb9c4cc, 0xfff0dd, 3.2, 1.6], [16, 0xb9c0c4, 0xfff0dd, 3.2, 1.6], [18.5, 0xc7805c, 0xff9a5c, 1.9, 1.05], [20, 0x2b3550, 0x9fb4ea, 1.5, 1.5], [24, 0x1b2233, 0x9fb4ea, 1.5, 1.5]];
const a = new THREE.Color(), b = new THREE.Color();
function light(hour: number, at: THREE.Vector3): void {
  const i = Math.max(1, LIGHT.findIndex((l) => l[0] >= hour)), p = LIGHT[i - 1], n = LIGHT[i], k = (hour - p[0]) / (n[0] - p[0]);
  sky.copy(a.setHex(p[1])).lerp(b.setHex(n[1]), k); fog.color.copy(sky); sun.color.copy(a.setHex(p[2])).lerp(b.setHex(n[2]), k); sun.intensity = p[3] + (n[3] - p[3]) * k; air.intensity = p[4] + (n[4] - p[4]) * k;
  const turn = Math.max(-1, Math.min(1, (hour - 12.5) / 6.5)), day = hour > 5.5 && hour < 19.2;
  sun.target.position.copy(at); sun.position.set(at.x + (day ? turn * 34 : 14), at.y + (day ? 46 - Math.abs(turn) * 26 : 40), at.z + 16);
}

const view = new CrowdView(scene, camera, { bodies: small ? 6 : 12, things: new Things() }); await view.make();
let who = folk.some((p) => p.id === q.get('who')) ? q.get('who')! : COOK.id, rate = num('rate', 1), seconds = 0;
const RATES: readonly (readonly [number, string])[] = [[1, 'As it goes'], [8, '8 times'], [60, 'A day in 48 s']], acts = $('acts');
const button = (text: string, press: (b: HTMLButtonElement) => void): HTMLButtonElement => { const el = document.createElement('button'); el.textContent = text; el.onclick = () => press(el); acts.append(el); return el; };
const speeds = RATES.map(([r, text]) => button(text, () => { rate = r; pressed(); }));
const pressed = (): void => speeds.forEach((el, i) => el.setAttribute('aria-pressed', String(RATES[i][0] === rate))); pressed();
const person = (): Person => folk.find((p) => p.id === who)!;
/** to that hour: today's or tomorrow's, never back past the city's first moment */
const to = (hour: number): void => { time.t += clock.until(hour); eye.set(NaN, 0, 0); };
button('What comes next', () => { const now = clock.hour(), day = person().day, next = day.find((h) => h.from > now) ?? day[0]; to((next.from + 23.95) % 24); });
button('Follow somebody else', () => { const near = residents.street.filter((x) => x.who.id !== who).sort((p, n) => p.far - n.far), i = Math.floor(Math.random() * Math.min(8, near.length)); who = near[i]?.who.id ?? COOK.id; eye.set(NaN, 0, 0); strip(); });
button('Back to the cook', () => { who = COOK.id; eye.set(NaN, 0, 0); strip(); });

const bar = $('day'), hand = document.createElement('b');
const word = (s: string): string => s[0].toUpperCase() + s.slice(1);
function strip(): void {
  const { day } = person(), names = [...new Set(day.map((h) => h.do))];
  bar.replaceChildren(...day.flatMap((h: Hour, i) => { const end = day[i + 1]?.from ?? 24, one = (from: number, till: number): HTMLElement => { const el = document.createElement('i'); el.style.left = `${from / 24 * 100}%`; el.style.width = `${(till - from) / 24 * 100}%`; el.style.background = `hsl(${(names.indexOf(h.do) * 67 + 20) % 360} 28% 30%)`; el.textContent = word(h.do); return el; }; return i === day.length - 1 && day[0].from > 0 ? [one(h.from, end), one(0, day[0].from)] : [one(h.from, end)]; }), hand);
}
strip();
const pick = (e: PointerEvent): void => { const r = bar.getBoundingClientRect(); to(Math.max(0, Math.min(23.98, (e.clientX - r.left) / r.width * 24))); };
bar.addEventListener('pointerdown', pick);
bar.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 0.5 : e.key === 'ArrowLeft' ? -0.5 : 0; if (d) { e.preventDefault(); to((clock.hour() + d + 24) % 24); } });

const eye = new THREE.Vector3(NaN, 0, 0), at = new THREE.Vector3(), aim = new THREE.Vector3(), ms: number[] = []; let last = 0, before = { x: NaN, y: 0, z: 0 }, most = 0;
renderer.setAnimationLoop((now: number) => {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; seconds += dt;
  clock.tick(dt * rate);
  const from = performance.now(), him = residents.one(who)!, w = him.where, street = residents.tick(him.pos); ms.push(performance.now() - from); if (ms.length > 600) ms.shift();
  // (how far they went in this frame, against how far they can walk in it: the proof, measured where it is seen)
  if (!Number.isNaN(before.x) && !Number.isNaN(eye.x)) most = Math.max(most, Math.hypot(w.pos.x - before.x, w.pos.y - before.y, w.pos.z - before.z) - person().pace * dt * rate); before = { ...w.pos };
  // the lens: from the near end of the street, a little to its middle; before a door it waits in front of it
  const door = w.inside ? NET.points[`before ${w.hour.at}`] : null; at.set(door ? door[0] : w.pos.x, (door ? door[1] : w.pos.y) + 1.25, door ? door[2] : w.pos.z);
  aim.set(at.x > 5 ? 5.3 - (at.y > 3 ? 4.4 : 0) : at.x * 0.45 + 0.6, at.y + 1.5, at.z + (small ? 7 : 6));
  if (Number.isNaN(eye.x)) { eye.copy(aim); most = Math.max(0, most); } else eye.lerp(aim, 1 - Math.exp(-3 * dt * Math.min(rate, 10)));
  camera.position.copy(eye); camera.lookAt(at); camera.updateMatrixWorld(); clearWay(camera.position, at);
  light(clock.hour(), at);
  view.draw(dt, seconds, camera.position, street, (_x: number, _z: number, y: number) => y);
  renderer.render(scene, camera);
  const h = clock.hour(), text = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`;
  if ($('hour').textContent !== text) { $('hour').textContent = text; bar.setAttribute('aria-valuenow', h.toFixed(1)); bar.setAttribute('aria-valuetext', text); }
  hand.style.left = `${h / 24 * 100}%`;
  const does = w.onWay ? `On the way: ${w.hour.do} next` : `${word(w.hour.do)}${w.inside ? ', behind this door' : ''}`; if ($('does').textContent !== does) $('does').textContent = does;
  const says = `${word(who)}. ${street.length} people are out`; if ($('who').textContent !== says) $('who').textContent = says;
});
Object.assign(window, { __day: { clock, to, set: (r: number) => { rate = r; pressed(); }, one: () => residents.one(who), read: () => { const s = [...ms].sort((x, y) => x - y); return { hour: clock.hour(), day: clock.day(), out: residents.street.length, bodies: view.seen.bodies, figures: view.seen.figures, ms: [s[s.length >> 1], s[Math.floor(s.length * 0.95)]], /** m he was farther than his legs go */ most }; } } });
