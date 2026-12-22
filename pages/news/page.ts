// What people say about him, and when they can know it (row R6). One grey street stands for all nine districts: go to another one, and
// other people there know other things. Nothing is kept: open the page again, and nobody has heard of him.
//   ?t=…  seconds into the city     ?level=20     &gl=1  WebGL2
// Tools read window.__news.
import '../../src/talk/caption.css';
import * as THREE from 'three/webgpu';
import { Things, THINGS } from '../../src/crowd/things';
import { CrowdView, type Live } from '../../src/crowd/view';
import { FACTS, hats, hatted, N, News } from '../../src/news/news';
import { StreetTalk } from '../../src/news/street';
import { Days } from '../../src/residents/day';
import { passersBy } from '../../src/residents/lives';
import { Residents } from '../../src/residents/residents';
import { Ways } from '../../src/residents/ways';
import { clearWay } from '../../src/town/clearing';
import { Clock, DAY } from '../../src/zone/clock';
import newsPart from '../../src/zone/parts/news';
import { DISTRICTS, NEAR, type District } from '../../tests/news/land';
import { BOXES, NET, PLACES } from '../day/ground';

const q = new URLSearchParams(location.search), num = (k: string, or: number): number => { const v = Number(q.get(k) ?? or); return Number.isFinite(v) ? v : or; }, $ = (id: string): HTMLElement => document.getElementById(id)!;
const small = matchMedia('(pointer: coarse)').matches || innerWidth < 720;
const time = { t: Math.max(0, num('t', DAY * 22.6 / 24)), seed: 7 }, clock = new Clock(time), days = new Days(new Ways(NET), PLACES), save = newsPart.fresh(), news = new News(save, NEAR, clock);
// (the hat itself comes from whoever dresses the crowd: until it is there, it is counted and not seen)
const CUT = THINGS.find((t) => (t as string) === 'cut hat') ?? null;
let level = Math.max(1, Math.min(20, Math.round(num('level', 1)))), here: District = 'square';
const folk = passersBy(days, small ? 160 : 220, 5, []), seeds = new Map(folk.map((p) => [p.id, p.seed])), residents = new Residents(days, clock, folk, (p) => (CUT && hatted(p.seed, level) ? CUT : null));

residents.settle({ x: 0, y: 0, z: 0 });
const canvas = $('gl') as HTMLCanvasElement, renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' });
await renderer.init();
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffc695, 2.6), camera = new THREE.PerspectiveCamera(52, 1, 0.1, 400);
scene.background = new THREE.Color(0x9aa7ae); scene.fog = new THREE.Fog(0x9aa7ae, 40, 170); scene.add(sun, sun.target, new THREE.HemisphereLight(0xcfdcea, 0x7d766c, 1.6));
sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 });
const size = (): void => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < innerHeight ? 66 : 50; if (innerWidth > 900) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * 0.12, 0, innerWidth, innerHeight); else camera.clearViewOffset(); camera.updateProjectionMatrix(); };
addEventListener('resize', size); size();
{
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.92 }), BOXES.length), to = new THREE.Matrix4(), c = new THREE.Color();
  BOXES.forEach((b, i) => { m.setMatrixAt(i, to.makeScale(b.w, b.h, b.d).setPosition(b.x, b.y, b.z)); m.setColorAt(i, c.setHex(b.tone)); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
}
const view = new CrowdView(scene, camera, { bodies: small ? 6 : 12, things: new Things() }); await view.make();

/** the three deeds of the row's proof first, and all the others in a list */
const THREE_DEEDS: readonly (readonly [string, string, string, string?])[] = [['den', 'Beat the four at the tiles', 'the tiles'], ['race', 'Run the roofs', 'the race'], ['robbed', 'Take the cash tin', 'the tin', 'the cash tin']];
const shown = new Map<string, string>(THREE_DEEDS.map((d) => [d[0], d[2]]));
const word = (s: string): string => s[0].toUpperCase() + s.slice(1), min = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, set = (el: HTMLElement, text: string): void => { if (el.textContent !== text) el.textContent = text; };
const cells = new Map(DISTRICTS.map((d) => { const el = document.createElement('button'), name = document.createElement('strong'); el.type = 'button'; name.textContent = word(d); el.append(name, ...THREE_DEEDS.map(() => document.createElement('span'))); el.onclick = () => { here = d; cut(); }; $('map').append(el); return [d, el]; }));
const act = (text: string, f: () => void): void => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = f; $('acts').append(b); };
for (const [id, text, , what] of THREE_DEEDS) act(text, () => news.tell(id, here, what));
const list = document.createElement('select'); list.setAttribute('aria-label', 'Something else he did'); list.append(new Option('Something else he did', ''), ...[...FACTS.values()].filter((f) => !shown.has(f.id)).map((f) => new Option(`He ${f.about}`, f.id)));
list.onchange = () => { if (list.value) { news.tell(list.value, here); shown.set(list.value, list.selectedOptions[0].text); } list.value = ''; }; $('acts').append(list);
/** when somebody somewhere hears something new next */
const next = (): number => Math.min(...save.deeds.flatMap((d) => DISTRICTS.map((p) => news.arrives(d, p))).filter((t) => t > clock.now + 6));
act('To just before somebody hears of it', () => { const t = next(); if (Number.isFinite(t)) { time.t = t - 5; cut(); } });
act('An hour later', () => { time.t += N.again; cut(); });
($('level') as HTMLInputElement).value = String(level); $('level').oninput = () => { level = Number(($('level') as HTMLInputElement).value); eyeWas.set(NaN, 0, 0); };
$('fold').onclick = () => $('fold').setAttribute('aria-expanded', String($('side').classList.toggle('open')));

const said: { at: number; place: string; text: string; fact: string }[] = [], caption = $('caption'), words = caption.querySelector('p')!;
const talk = new StreetTalk(news, (s) => { said.push({ at: clock.now, place: here, text: s.text, fact: s.fact }); $('log').replaceChildren(...said.slice(-4).reverse().map((x) => { const li = document.createElement('li'); li.textContent = `${word(x.place)}: ${x.text}`; return li; })); });
// ---- the lens stands by whoever has most people round them, and looks for somebody else when they have gone
const eye = new THREE.Vector3(), eyeWas = new THREE.Vector3(NaN, 0, 0), at = new THREE.Vector3(), aim = new THREE.Vector3(), him = { x: 0, y: 0, z: 0 }; let last = 0, seconds = 0, by = '', stay = 0;
function cut(): void { eyeWas.set(NaN, 0, 0); by = ''; stay = 0; }
function middle(street: readonly Live[]): Live | undefined {
  const old = street.find((p) => p.who.id === by); if (old?.idle && stay > 0) return old; stay = 30; let best: Live | undefined, most = -1;
  for (const p of street) if (p.idle) { const n = street.filter((o) => Math.abs(o.pos.y - p.pos.y) < 1 && Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) < N.hears * 0.7).length; if (n > most) { most = n; best = p; } } by = best?.who.id ?? ''; return best;
}
renderer.setAnimationLoop((now: number) => {
  const dt = Math.min(0.1, last ? (now - last) / 1000 : 0); last = now; seconds += dt; stay -= dt; clock.tick(dt);
  const street = residents.tick(Number.isNaN(eyeWas.x) ? { x: 0, y: 0, z: 0 } : him), mid = middle(street); if (mid) Object.assign(him, mid.pos);
  talk.tick(dt, him, here, street);
  const speaks = talk.now?.who ?? null; at.set(him.x, him.y + 1.2, him.z); aim.set(at.x > 5 ? 5.3 - (at.y > 3 ? 4.4 : 0) : at.x * 0.45 + 0.6, at.y + 1.3, at.z + (small ? 7 : 6)); if (Number.isNaN(eyeWas.x)) eye.copy(aim); else eye.lerp(aim, 1 - Math.exp(-2.5 * dt)); eyeWas.copy(eye);
  camera.position.copy(eye); camera.lookAt(at); camera.updateMatrixWorld(); clearWay(camera.position, at); sun.target.position.copy(at); sun.position.set(at.x + 22, at.y + 30, at.z + 16);
  if (speaks) for (const p of street) if (p === speaks) p.look = { x: eye.x, y: eye.y, z: eye.z };
  view.draw(dt, seconds, camera.position, street, (_x: number, _z: number, y: number) => y); renderer.render(scene, camera);
  caption.classList.toggle('on', !!talk.now); if (talk.now) set(words, talk.now.text);
  const h = clock.hour(); set($('hour'), `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor(h % 1 * 60)).padStart(2, '0')}`); const known = news.known(here); set($('where'), `${word(here)}. ${known.length ? `They know that he ${known[0].fact.about}.` : 'Nobody here has heard of him.'}`);
  for (const [d, el] of cells) { el.setAttribute('aria-pressed', String(d === here)); THREE_DEEDS.forEach(([id, , short], i) => { const span = el.children[i + 1] as HTMLElement, all = save.deeds.filter((x) => x.id === id), first = all.length ? Math.min(...all.map((x) => news.arrives(x, d))) : Infinity, knows = first <= clock.now; span.classList.toggle('knows', knows); set(span, knows ? word(short) : Number.isFinite(first) ? `${short} ${min(first - clock.now)}` : ''); }); }
  const wear = street.filter((p) => hatted(seeds.get(p.who.id) ?? 0, level)).length; set($('hats'), `Level ${level}. Cut hats: ${Math.round(hats(level) * 100)} in 100 heads, ${wear} of the ${street.length} out here${CUT ? '' : ' (not drawn yet)'}`);
});
Object.assign(window, { __news: { news, save, clock, time, said, residents, view, go: (d: District) => { here = d; cut(); }, tell: (id: string, what?: string) => news.tell(id, here, what), set: (l: number) => { level = l; }, info: () => ({ calls: renderer.info.render.drawCalls, triangles: renderer.info.render.triangles }) } });
