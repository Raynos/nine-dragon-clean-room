// A talk on the move (row T4): Yun walks beside him and talks, out of mission 2, on the plain ground for foes. A fight stops
// her on the word, and she goes on when it is over. So does running away from her, and so does pressing T, for a talk box.
//   ?quiet   no voices     &n=2   how many attack     &bot=1   an ordinary player walks and fights     &lv=2
//   ?film=1  nothing runs by itself: window.moving.step(ticks)
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../src/actors/camera';
import { Mover } from '../../src/actors/mover';
import { Bot, Hand } from '../../src/combat/bot';
import { feel } from '../../src/combat/feel';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Kit } from '../../src/combat/kit';
import { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { M } from '../../src/metrics';
import { TickClock } from '../../src/render/frames';
import { touchControls } from '../../src/ui/touch';
import { fieldOf } from '../../src/foes/field';
import { send } from '../../src/foes/kinds';
import { GridNav } from '../../src/foes/nav';
import { Body } from '../../src/foes/plain/body';
import { Crowd } from '../../src/foes/plain/crowd';
import { COURIER } from '../../src/foes/plain/dress';
import { furnish, GAP, GROUND, HALF } from '../../src/foes/plain/ground';
import { Marks } from '../../src/foes/plain/marks';
import { Pool } from '../../src/foes/plain/pool';
import { LINES, TALKS } from '../../src/talk/book';
import { TalkBox } from '../../src/talk/box';
import { Captions } from '../../src/talk/caption';
import { takesOf } from '../../src/talk/clips';
import { Log } from '../../src/talk/log';
import { Voices } from '../../src/talk/voice';

const q = new URLSearchParams(location.search), num = (k: string, or: number): number => Number(q.get(k) ?? or) || or, film = q.get('film') === '1';
const canvas = document.getElementById('gl') as HTMLCanvasElement, says = document.getElementById('says')!;
/** she keeps this far to his right (m), and walks no faster than this (m/s) */
const BESIDE = 1.7, PACE = 5.2;

async function boot(): Promise<Record<string, unknown>> {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: q.get('gl') === '1' }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 300);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true;
  const air = new THREE.Color(0xaeb8bd), sun = new THREE.DirectionalLight(0xffe6c4, 3.2);
  scene.background = air; scene.fog = new THREE.Fog(air, 40, 120);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(2048); sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  scene.add(new THREE.HemisphereLight(0xdfeaf2, 0x6b645c, 1.7), sun, sun.target);
  for (const s of GROUND) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(s.hx * 2, s.hy * 2, s.hz * 2), new THREE.MeshStandardNodeMaterial({ color: s.tone === 'floor' ? 0x8d8c86 : 0x76777a, roughness: 0.9 }));
    b.position.set(s.x, s.y, s.z); b.castShadow = s.tone !== 'floor'; b.receiveShadow = true; scene.add(b);
  }
  const grid = new THREE.GridHelper(HALF * 2, HALF, 0x6d6c67, 0x7f7e78); grid.position.y = 0.01; scene.add(grid);
  await renderer.init();

  const phys = await Physics.create(), spawn = { x: 0, y: M.bodySkin, z: 20 }, place = new Place(phys, { solids: GROUND, anchors: [], updrafts: [], labels: [], spawn });
  const nav = new GridNav(phys, { min: { x: -HALF, y: -1, z: GAP.far }, max: { x: HALF, y: 6, z: HALF } });
  const hero = new Mover(place, spawn), fight = new Fight({ place, hero, nav, level: num('lv', 2), seed: 'moving' }), field = fieldOf(fight), crowd = new Crowd(fight), marks = new Marks(fight);
  furnish(field, false);
  scene.add(crowd.group, marks.group);
  const cam = new SpringCamera(phys), framing = new Framing(cam, fight), input = new Input(canvas), hand = new Hand(), kit = new Kit(fight), bot = q.get('bot') === '1' ? new Bot(fight, undefined, 'moving', { heavy: true }) : null;
  feel(fight, cam);

  // ---- Yun, and what she says
  const pool = new Pool(), body = new Body({ ...COURIER, tall: 1.66, top: 0x2aa7a0, gear: COURIER.gear.filter((g) => g.on !== 'tool') }), yun = { x: BESIDE, z: 18, facing: Math.PI, vx: 0, vz: 0 };
  scene.add(pool.group);
  const log = new Log(), sound = q.has('quiet') || film ? null : new AudioContext(), voices = sound && new Voices(sound, takesOf);
  for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => void sound?.resume());
  const scenes = LINES.m2.scenes, begin = (id: string): Captions => new Captions('m2', scenes.find((s) => s.id === id)!, { log, voices });
  let talk = begin('wall'), part = 0, box: TalkBox | null = null;
  const went: { t: number; what: string }[] = [];
  let time = 0, walked = 0, waves = 0, fallen = 0, last = '';
  const tellBox = (): void => { box ??= new TalkBox(TALKS['m1/bucket'], { log, voices, over: () => { box = null; } }); };
  addEventListener('keydown', (e) => { if (e.code === 'KeyT') tellBox(); });

  const attack = (): void => {
    waves++;
    for (let i = 0; i < num('n', 2); i++) send(fight, 'baton', num('lv', 2), nav.nearest({ x: hero.pos.x + (i - 0.5) * 3, y: 0, z: hero.pos.z - 11 }, 5) ?? { x: 0, y: 0, z: 0 }).wake();
  };
  const walk = (dt: number): void => {
    // (in a fight she stands back)
    const c = Math.cos(hero.facing), n = Math.sin(hero.facing), back = fight.fighting ? 7 : 0;
    const dx = hero.pos.x - c * BESIDE - n * back - yun.x, dz = hero.pos.z + n * BESIDE - c * back - yun.z, d = Math.hypot(dx, dz), pace = d < 0.25 ? 0 : Math.min(PACE, d * 3), k = 1 - Math.exp(-9 * dt);
    yun.vx += ((d ? dx / d : 0) * pace - yun.vx) * k; yun.vz += ((d ? dz / d : 0) * pace - yun.vz) * k;
    yun.x += yun.vx * dt; yun.z += yun.vz * dt;
    const face = Math.hypot(yun.vx, yun.vz) > 0.4 ? Math.atan2(yun.vx, yun.vz) : Math.atan2(hero.pos.x - yun.x, hero.pos.z - yun.z);
    yun.facing += Math.atan2(Math.sin(face - yun.facing), Math.cos(face - yun.facing)) * k;
  };
  const tick = (): void => {
    time += M.tick; hand.now += M.tick; input.update(time); fight.thumb = input.device !== 'desktop';
    if (box) { hand.move.x = hand.move.y = 0; fight.tick(hand, cam); }
    else if (bot && fight.fighting) { bot.think(); fight.tick(bot.hand, bot.look); }
    else if (bot) { hand.move.y = 0.45; if (hero.pos.z < -18) cam.yaw = Math.PI; else if (hero.pos.z > 18) cam.yaw = 0; fight.tick(hand, cam); }
    else fight.tick(film ? hand : input, cam);
    field.tend(); walk(M.tick);
    walked += Math.hypot(hero.vel.x, hero.vel.z) * M.tick;
    // two of them come when he has gone a little way, and once more later on
    if (!fight.fighting && !box && ((waves === 0 && walked > 7) || (waves === 1 && walked > 45))) attack();
    if (!fight.fighter.down) fallen = 0;
    else if ((fallen += M.tick) > 2.5) { for (const f of fight.foes) field.leave(f); fight.revive({ ...spawn }); }
    talk.tick(M.tick, { fight: fight.fighting, busy: !!box, far: (who) => (who === 'yun' ? Math.hypot(hero.pos.x - yun.x, hero.pos.z - yun.z) : null) });
    if (talk.talk.quiet && part === 0) { part = 1; talk.remove(); talk = begin('view'); }
    const { caption, waits, quiet } = talk.talk, now = caption ? caption.said.voice : waits ? `(${waits})` : '-';
    if (now !== last) { went.push({ t: Math.round(time * 100) / 100, what: now }); last = now; }
    says.textContent = box ? 'A talk box is open. She waits.' : waits === 'fight' ? (fight.fighting ? 'She has stopped. The fight comes first.' : 'She gets her breath back.')
      : waits === 'far' ? 'You have left her behind. She waits.' : quiet && part ? 'That was all she had to say.' : 'Yun walks with you and talks. Run off, or press T for a talk box.';
  };
  const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 };
  const show = (dt: number, k: number): void => {
    const gone = fight.slowed(dt);
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k;
    framing.update(dt, feet, camera.aspect);
    cam.update(dt, feet, camera.aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
    camera.position.set(cam.eye.x, cam.eye.y, cam.eye.z); camera.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); camera.fov = cam.fov; camera.near = cam.near; camera.updateProjectionMatrix();
    crowd.draw(gone, feet, cam.eye); marks.draw();
    const c = Math.cos(yun.facing), n = Math.sin(yun.facing);
    pool.begin(); body.draw({ x: yun.x, y: 0, z: yun.z, facing: yun.facing, ahead: yun.vx * n + yun.vz * c, aside: yun.vx * c - yun.vz * n, grounded: true, stance: 'ready', blow: null, reel: 0, lie: 0, spent: false }, gone, pool); pool.end();
    sun.target.position.set(feet.x, feet.y, feet.z); sun.position.set(feet.x - 12, feet.y + 20, feet.z + 12);
    renderer.render(scene, camera);
  };
  const fit = (): void => { renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  fit(); addEventListener('resize', fit);
  if (!film) {
    const touch = touchControls(input, matchMedia('(pointer: coarse)').matches), clock = new TickClock();
    let before = 0;
    renderer.setAnimationLoop((now: number) => {
      const dt = before ? Math.min((now - before) / 1000, 0.1) : 0; before = now;
      input.consumeLook(turned); if (!bot) cam.turn(turned.x, turned.y);
      for (let n = clock.advance(fight.pace(dt)); n > 0; n--) { Object.assign(was, hero.pos); tick(); }
      show(dt, clock.between); touch(hero.hook !== null, kit.now());
    });
  }
  const step = (n = 1): void => { for (let i = 0; i < n; i++) { Object.assign(was, hero.pos); tick(); } show(n * M.tick, 1); };
  return { done: true, fight, hero, yun, cam, hand, step, went, log, tellBox, now: () => talk };
}
const page = window as unknown as { moving: Record<string, unknown> };
page.moving = { done: false };
boot().then((o) => { page.moving = o; }, (e: unknown) => { page.moving.done = 'error ' + String(e instanceof Error ? e.stack : e); });
