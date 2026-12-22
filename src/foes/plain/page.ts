// The page for foes (pages/foes/), on plain test ground with plain bodies.
//   ?kind=shield&n=2       that kind, so many of them; again when they are beaten
//   ?pack=baton:3,rifle    a mixed group                    &lv=6  the level of everybody
//   &night=1               dark, with four lamps (by itself when a lamp breaker is there)
//   ?line=1                all of them in a row, 20 m off   &ink=1 as black outlines   &from=20 how far
//   ?bot=1                 an ordinary player has the buttons
//   ?clips=cleaver_chop     their real moves on real bodies (clips-page.ts)
//   ?film=1&w=1280&h=720   nothing runs by itself: window.foes.step(ticks) goes on so many ticks and draws once
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../actors/camera';
import { Mover } from '../../actors/mover';
import { Bot, Hand } from '../../combat/bot';
import { feel } from '../../combat/feel';
import { Fight } from '../../combat/fight';
import { Framing } from '../../combat/framing';
import { Kit } from '../../combat/kit';
import { Input } from '../../core/input';
import { Physics } from '../../core/physics';
import { Place } from '../../core/place';
import { M } from '../../metrics';
import { TickClock } from '../../render/frames';
import { touchControls } from '../../ui/touch';
import { fieldOf } from '../field';
import type { Foe } from '../foe';
import { OWN, OWN_IDS, send } from '../kinds';
import { GridNav } from '../nav';
import { Crowd } from './crowd';
import { furnish, GAP, GROUND, HALF } from './ground';
import { Marks } from './marks';

const q = new URLSearchParams(location.search), canvas = document.getElementById('gl') as HTMLCanvasElement, says = document.getElementById('says')!;
const num = (k: string, or: number): number => (q.has(k) ? Number(q.get(k)) || 0 : or), on = (k: string): boolean => q.get(k) === '1';

function stage(): { scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGPURenderer; sun: THREE.DirectionalLight } {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: on('gl') }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 300);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const air = new THREE.Color(0xaeb8bd), sun = new THREE.DirectionalLight(0xffe6c4, 3.2);
  scene.background = air; scene.fog = new THREE.Fog(air, 40, 120);
  scene.add(new THREE.HemisphereLight(0xdfeaf2, 0x6b645c, 1.7), sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0005;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  const floor = new THREE.MeshStandardNodeMaterial({ color: 0x8d8c86, roughness: 0.9 }), block = new THREE.MeshStandardNodeMaterial({ color: 0x76777a, roughness: 0.9 }), box = new THREE.BoxGeometry(2, 2, 2);
  const solid = new THREE.InstancedMesh(box, block, GROUND.length), flat = new THREE.InstancedMesh(box, floor, GROUND.length), m = new THREE.Matrix4();
  let a = 0, b = 0;
  for (const s of GROUND) { m.makeScale(s.hx, s.hy, s.hz).setPosition(s.x, s.y, s.z); if (s.tone === 'floor') flat.setMatrixAt(a++, m); else solid.setMatrixAt(b++, m); }
  solid.name = 'blocks'; flat.count = a; solid.count = b; solid.castShadow = solid.receiveShadow = flat.receiveShadow = true; solid.frustumCulled = flat.frustumCulled = false;
  const grid = new THREE.GridHelper(HALF * 2, HALF, 0x6d6c67, 0x7f7e78); grid.position.y = 0.01;
  scene.add(flat, solid, grid);
  return { scene, camera, renderer, sun };
}
/** baton:3,rifle -> the ids, each as often as it says */
function wanted(): string[] {
  const list = q.get('pack') ?? `${q.get('kind') ?? 'baton'}:${num('n', 1)}`;
  return list.split(',').flatMap((x) => { const [id, n] = x.split(':'); return Array.from({ length: Number(n ?? 1) || 1 }, () => id); }).filter((id) => id in OWN);
}

async function boot(): Promise<Record<string, unknown>> {
  const { scene, camera, renderer, sun } = stage();
  await renderer.init();
  if (q.has('clips')) return (await import('./clips-page')).clipsPage(q, canvas, scene, renderer, sun, says);
  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 8 }, place = new Place(phys, { solids: GROUND, anchors: [], updrafts: [], labels: [], spawn });
  const nav = new GridNav(phys, { min: { x: -HALF, y: -1, z: GAP.far }, max: { x: HALF, y: 6, z: HALF } });
  const ids = wanted(), level = num('lv', Math.max(...ids.map((id) => OWN[id].levels[0]), 1)), seed = q.get('seed') ?? 'foes';
  const hero = new Mover(place, spawn), line = on('line'), fight = new Fight({ place, hero, nav, level, seed }), field = fieldOf(fight), crowd = new Crowd(fight), marks = new Marks(fight);
  const night = !line && (on('night') || ids.includes('lampbreaker'));
  furnish(field, night);
  const lights = night ? field.lamps.map((l) => { const p = new THREE.PointLight(0xffc987, 90, 13, 1.6); p.position.copy(l.at); scene.add(p); return p; }) : [];
  if (night) { sun.intensity = 0.25; for (const o of scene.children) if (o instanceof THREE.HemisphereLight) o.intensity = 0.42; (scene.background as THREE.Color).set(0x11161d); scene.fog!.color.set(0x11161d); } scene.add(crowd.group, marks.group);
  const film = on('film'), size = (w: number, h: number, r: number) => { renderer.setPixelRatio(r); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  const look = (eye: THREE.Vector3Like, at: THREE.Vector3Like, fov: number) => { camera.position.copy(eye); camera.lookAt(at.x, at.y, at.z); camera.fov = fov; camera.updateProjectionMatrix(); };
  const shine = (p: THREE.Vector3Like) => { sun.target.position.copy(p); sun.position.set(p.x - 12, p.y + 20, p.z + 12); };

  if (line) return lineup();
  const cam = new SpringCamera(phys), framing = new Framing(cam, fight), input = new Input(canvas), hand = new Hand(), kit = new Kit(fight), bot = on('bot') ? new Bot(fight, undefined, seed, { ranged: on('bow'), hook: on('bow'), heavy: true }) : null;
  bot?.holds(cam); feel(fight, cam);
  let time = 0, wait = 0, wave = 0, fallen = 0;
  const call = () => {
    wave++;
    ids.forEach((id, i) => {
      const k = OWN[id], high = id === 'marksman' || id === 'slinger' || id === 'dropper', p = high ? field.perches[(i + wave) % field.perches.length] : null;
      const at = p ? p.at : nav.nearest({ x: hero.pos.x + (i - (ids.length - 1) / 2) * 2.2, y: 0, z: hero.pos.z - 10 - (k.keep > 6 ? 4 : 0) }, 4) ?? { x: 0, y: 0, z: -4 };
      const f = send(fight, id, level, at); if (p) field.take(p, f); f.facing = Math.atan2(hero.pos.x - at.x, hero.pos.z - at.z); f.wake();
    });
    const kinds = [...new Set(ids)];
    says.textContent = kinds.length < 3 ? kinds.map((id) => `${OWN[id].name}: ${OWN[id].asks}`).join('  ') : kinds.map((id) => OWN[id].name).join(', ');
  };
  const up = (f: Foe) => f.alive && !f.yielded && !f.gone;
  const tick = () => {
    time += M.tick; hand.now += M.tick; input.update(time); input.rangedMode = fight.fighter.drawn === 'ranged'; fight.thumb = input.device !== 'desktop';
    if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(film ? hand : input, cam);
    field.tend();
    // he fell: up again in a moment, with a new lot of them
    if (!fight.fighter.down) fallen = 0;
    else if ((fallen += M.tick) > 2.5) { for (const f of fight.foes) field.leave(f); fight.revive({ ...spawn }); for (const l of field.lamps) l.lit = true; wait = 1; }
    if (fight.foes.some(up)) wait = 0; else if ((wait += M.tick) > (wave ? 2.2 : 0.3)) call();
  };
  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 }, spent: number[] = [];
  const show = (dt: number, k: number) => {
    const gone = fight.slowed(dt);
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    framing.update(dt, feet, camera.aspect);
    cam.update(dt, feet, camera.aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    camera.position.set(cam.eye.x, cam.eye.y, cam.eye.z); camera.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); camera.fov = cam.fov; camera.near = cam.near; camera.updateProjectionMatrix();
    const t = performance.now();
    crowd.draw(gone, feet, cam.eye); marks.draw(); field.lamps.forEach((l, i) => { lights[i].intensity = l.lit ? 90 : field.mended(l) * 25; });
    spent.push(performance.now() - t); if (spent.length > 240) spent.shift();
    shine(feet); renderer.render(scene, camera);
  };
  const step = (n = 1) => { for (let i = 0; i < n; i++) { Object.assign(was, hero.pos); tick(); } show(n * M.tick, 1); };
  /** the middle and the worst of the last frames (ms, on the processor), the draws, and the pieces in them */
  const cost = () => { const s = [...spent].sort((x, y) => x - y); return { ms: s[s.length >> 1], worst: s[s.length - 1], draws: renderer.info.render.drawCalls, pieces: crowd.cloth.pieces, foes: fight.foes.length }; };
  if (film) size(num('w', 1280), num('h', 720), 1); else {
    const fit = () => size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2));
    addEventListener('resize', fit); fit();
    const touch = touchControls(input, matchMedia('(pointer: coarse)').matches || on('touch')), clock = new TickClock();
    let last = 0;
    renderer.setAnimationLoop((now: number) => {
      const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
      input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
      for (let n = clock.advance(fight.pace(dt)); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
      show(dt, clock.between); touch(hero.hook !== null, kit.now());
    });
  }
  return { fight, hero, cam, hand, input, bot, field, crowd, step, cost };

  /** all in a row, as they stand when they are about to fight, `from` metres off */
  function lineup(): Record<string, unknown> {
    const only = q.has('kind') || q.has('pack') ? ids : OWN_IDS, gap = num('gap', 1.9), far = num('from', 20), turn = num('turn', 0) * Math.PI / 180, z = -6;
    const all = only.map((id, i) => { const f = send(fight, id, level, { x: (i - (only.length - 1) / 2) * gap, y: M.bodySkin, z }); f.facing = turn; return f; });
    hero.teleport({ x: 0, y: M.bodySkin, z: HALF - 1 });
    for (const o of scene.children) if (o.name === 'blocks') o.visible = false;
    if (on('ink')) { scene.background = new THREE.Color(0xffffff); scene.fog = null; const ink = new THREE.MeshBasicNodeMaterial({ color: 0x000000, side: THREE.DoubleSide, toneMapped: false }); crowd.cloth.group.traverse((o) => { if (o instanceof THREE.InstancedMesh) { o.material = ink; o.instanceColor = null; } }); for (const o of scene.children) if (o instanceof THREE.InstancedMesh || o instanceof THREE.LineSegments) o.visible = false; }
    if (film) size(num('w', 1600), num('h', 500), 1); else size(innerWidth, innerHeight, Math.min(devicePixelRatio, 2));
    const wide = only.length * gap + 1, tall = Math.max(2.6, wide / camera.aspect), eye = { x: 0, y: 1.5, z: z + far }, fov = q.has('fov') ? num('fov', 52) : 2 * Math.atan(tall / 2 / far) * 180 / Math.PI;
    const draw = (secs = 1) => { for (const f of all) f.facing = turn; crowd.draw(secs, hero.pos, eye, false); look(eye, { x: 0, y: 1.05, z }, fov); shine({ x: 0, y: 0, z }); renderer.render(scene, camera); };
    for (let i = 0; i < 40; i++) fight.tick(new Hand(), { yaw: 0, pitch: 0 }); // (until they stand on the floor)
    says.textContent = only.map((id) => OWN[id].name).join(', '); draw(0); draw(0);
    return { fight, crowd, draw, order: only };
  }
}
const page = window as unknown as { foes: Record<string, unknown> };
page.foes = { done: false };
boot().then((o) => Object.assign(page.foes, o, { done: true }), (e: unknown) => { page.foes.done = 'error ' + String(e instanceof Error ? e.stack : e); });
