// Guards who look for him (row R4), on the ten grey streets of the walking page, by their routes in tiles. On three of the streets
// stand a knot of people and two small rooms: the people of the lit one hide him, those of the dark one call the guards in.
//   ?show=crowd | home | caught   one chase by itself (pilot.ts)     ?new=1   they do not know him     ?at=low   another street     ?gl=1  WebGL2
// Tools read window.__guards.
import '../../src/talk/caption.css';
import * as THREE from 'three/webgpu';
import { length, oneMinus, pow, smoothstep, uv } from 'three/tsl';
import { BodySounds } from '../../src/audio/body-sounds';
import { AudioEngine, listenToPage, wantsSilence } from '../../src/audio/engine';
import type { Vec } from '../../src/core/hook';
import { Things } from '../../src/crowd/things';
import { CrowdView, type Live } from '../../src/crowd/view';
import { Chase, type Told } from '../../src/guards/chase';
import type { Runner } from '../../src/guards/guard';
import { Marks } from '../../src/guards/marks';
import type { Deed } from '../../src/guards/rules';
import { Street } from '../../src/guards/street';
import { GuardSounds } from '../../src/guards/sounds';
import { apart } from '../../src/life/shelf';
import { M } from '../../src/metrics';
import { Page } from '../../src/page/engine';
import { grounds } from '../../src/page/grounds/levels';
import { Ways } from '../../src/ways/bundle';
import guardsPart from '../../src/zone/parts/guards';
import timePart from '../../src/zone/parts/time';
import { Keeper } from '../../src/zone/keeper';
import { City, Visit } from '../../src/zone/visit';
import file from '../walk/ways/levels.ways?url';
import { Pilot, SHOWS } from './pilot';
import { BEAT, innAt, INNS, level, PEOPLE, POSTS, shutWalls, withRooms } from './town';

const q = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!, coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 720;
document.body.classList.toggle('film', q.has('film'));

async function open(): Promise<void> {
  if (!q.has('at')) q.set('at', 'mid');
  const built = withRooms(await grounds.find((g) => g.id === 'levels')!.make()), ways = new Ways(await (await fetch(file)).arrayBuffer());
  const page = await Page.open($('gl') as HTMLCanvasElement, built, { query: q, ways }), { hero, cam, drawing } = page; shutWalls(page.nav);
  // ---- what they remember of him, in a save of this page's own
  const shelf = await apart('guards'), city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), save = visit.file.mine.get(guardsPart), purse = visit.earner.person, time = city.file.city.get(timePart), { clock } = city;
  const forget = (): void => { Object.assign(save, guardsPart.fresh()); purse.coins = 100; keeper.soon(); }; const show = SHOWS[q.get('show') ?? ''] ?? null; if (visit.file.isNew || q.has('new') || show) forget();

  const people: Live[] = PEOPLE.map((p, i) => ({ who: { id: `p${i}`, role: 'stroller', voice: i % 2 ? 'porter' : 'shop', seed: p.seed, pace: 1, stops: [], walks: [] } as Live['who'], pos: { ...p.at }, vel: { x: 0, y: 0, z: 0 }, facing: p.facing, doing: 'stand', look: null, far: 0, idle: true, act: null, job: null })), spots = PEOPLE.map((p) => p.at);
  const street = new Street(page.phys, page.nav, { posts: POSTS, crowd: () => spots, home: (p: Vec) => innAt(p) }), chase = new Chase(street, { save, clock, purse, phone: page.tier.name === 'phone', ease: () => visit.ease }), marks = new Marks(chase); document.body.append(marks.el);
  chase.round(BEAT);

  // ---- bodies, and what each guard's lamp lights
  const crowd = new CrowdView(drawing.scene, drawing.camera, { bodies: coarse ? 8 : 12, things: new Things() }); await crowd.make();
  // (a pool of light on the ground before him, weaker with every metre, and the lamp at his chest: seen from far, and in nobody's way)
  const pool = new THREE.CircleGeometry(6.5, 24, Math.PI / 2 - 0.5, 1).rotateX(-Math.PI / 2).rotateY(Math.PI), bulb = new THREE.SphereGeometry(0.055, 10, 8), lamps = new Map<number, { all: THREE.Group; light: THREE.MeshBasicNodeMaterial; lamp: THREE.MeshBasicNodeMaterial }>();
  const lampOf = (): { all: THREE.Group; light: THREE.MeshBasicNodeMaterial; lamp: THREE.MeshBasicNodeMaterial } => {
    const light = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), lamp = new THREE.MeshBasicNodeMaterial(), all = new THREE.Group(), a = new THREE.Mesh(pool, light), b = new THREE.Mesh(bulb, lamp), far = length(uv().sub(0.5)).mul(2);
    light.opacityNode = pow(oneMinus(far).clamp(0, 1), 1.4).mul(smoothstep(0, 0.08, far)).mul(0.5); a.position.y = 0.05; b.position.set(0.1, 1.28, 0.24); all.add(a, b); return { all, light, lamp };
  };
  const lit = (r: typeof INNS[number]): THREE.PointLight => { const l = new THREE.PointLight(r.likes ? 0xffb35a : 0x6f8fb0, r.likes ? 26 : 7, 7); l.position.set(r.x, r.y + 2.2, r.z - 0.3); return l; }; for (const r of INNS) if (r.likes) drawing.scene.add(lit(r));
  for (const r of INNS) { const board = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.32, 0.08), new THREE.MeshBasicNodeMaterial({ color: r.likes ? 0xffc06a : 0x55636f })); board.position.set(r.x, r.y + 2.85, r.z - 1.75); drawing.scene.add(board); }

  // ---- sounds and words
  const audio = new AudioEngine(page.tier.name), sounds = new BodySounds(hero, audio), whistle = new GuardSounds(), silent = wantsSilence(q, navigator.webdriver); if (silent) audio.setMuted(true); else { listenToPage(audio, document, window); for (const e of ['pointerdown', 'keydown'] as const) addEventListener(e, () => whistle.wake()); }
  const caption = document.createElement('div'), name = document.createElement('b'), words = document.createElement('p'); caption.className = 'caption'; caption.setAttribute('role', 'status'); caption.append(name, words); document.body.append(caption);
  const log: (Told & { t: number })[] = []; let landed = 0, pinned: Vec | null = null;
  chase.on((h) => { log.push({ ...h, t: page.time }); if (h.type === 'whistle') whistle.blow(h.why, h.at, cam.eye, cam.look.yaw); if (h.type === 'held') pinned = { ...hero.pos }; if (h.type === 'over') { pinned = null; } if (h.type === 'over' || h.type === 'held') keeper.soon(); });
  const hears = hero.onMove; hero.onMove = (e) => { hears?.(e); if (e.type === 'land') landed = Math.max(landed, e.drop); };

  // ---- what he can do here
  const act = (text: string, run: () => void): void => { const b = document.createElement('button'); b.type = 'button'; b.textContent = text; b.onclick = () => { run(); $('acts').classList.remove('open'); $('more').setAttribute('aria-expanded', 'false'); b.blur(); }; $('acts').append(b); };
  const did = (deed: Deed): void => { const f = hero.facing; chase.begin(deed, { at: { ...hero.pos }, dir: { x: Math.sin(f), y: 0, z: Math.cos(f) } }); };
  act('Take something', () => did('theft')); act('As if a guard were hurt', () => did('blows')); act('As if a squad were beaten', () => did('squad'));
  act('A day later', () => { time.t += 2880; keeper.soon(); }); act('Nobody knows me', () => { forget(); }); act('Back to the start', () => { const s = built.stations.find((x) => x.id === 'mid')!; page.go(s.at, s.facing); });
  $('more').onclick = () => { const is = $('acts').classList.toggle('open'); $('more').setAttribute('aria-expanded', String(is)); };

  // ---- the loop
  const him: Runner = { pos: hero.pos, vel: hero.vel, grounded: true, yaw: 0 };
  page.ticks.push((dt) => {
    clock.tick(dt); if (pinned) hero.teleport(pinned, hero.facing); him.pos = hero.pos; him.vel = hero.vel; him.grounded = hero.grounded; him.yaw = cam.look.yaw; him.landed = landed; landed = 0; chase.tick(dt, him); keeper.tick(dt);
  });
  const at = new THREE.Vector3(), project = (x: number, y: number, z: number): { x: number; y: number; ahead: boolean } => { at.set(x, y, z).applyMatrix4(drawing.camera.matrixWorldInverse); const ahead = at.z < -0.1; at.applyMatrix4(drawing.camera.projectionMatrix); return { x: at.x / 2 + 0.5, y: 0.5 - at.y / 2, ahead }; };
  const set = (el: HTMLElement, text: string): void => { if (el.textContent !== text) el.textContent = text; };
  page.frames.push((dt, feet) => {
    const { eye, look } = cam, all: Live[] = [...people, ...chase.guards]; for (const p of all) p.far = Math.hypot(p.pos.x - eye.x, p.pos.y - eye.y, p.pos.z - eye.z);
    crowd.draw(dt, page.time, drawing.camera.position, all, (x, z, y) => street.floor({ x, y, z }) ?? y);
    for (const g of chase.guards) {
      let l = lamps.get(g.n); if (!l) { l = lampOf(); drawing.scene.add(l.all); lamps.set(g.n, l); }
      l.all.visible = chase.phase !== 'quiet' && chase.phase !== 'leaving'; l.all.position.set(g.pos.x, g.pos.y, g.pos.z); l.all.rotation.y = g.facing; const hex = g.sees ? 0xff5a3a : 0xffedc0; l.light.color.setHex(hex); l.lamp.color.setHex(hex);
    }
    for (const [n, l] of lamps) if (!chase.guards.some((g) => g.n === n)) { drawing.scene.remove(l.all); l.light.dispose(); l.lamp.dispose(); lamps.delete(n); }
    sounds.update(dt); audio.setListener(eye, { x: -Math.sin(look.yaw), y: 0, z: -Math.cos(look.yaw) }); audio.update(dt);
    marks.draw(project, feet); whistle.update(dt, chase, cam.eye, cam.look.yaw); const { line } = chase; caption.classList.toggle('on', !!line); if (line) { set(words, line.text); set(name, line.who); }
    const room = innAt(hero.pos), w = save.wanted && clock.now < save.wanted.until ? 'The guards know your face.' : 'No guard knows you.';
    set($('how'), `${chase.on_ ? room ? (room.likes ? 'They hide you here.' : 'They do not want you here.') : chase.crowded(him) ? 'You are one of the crowd.' : 'Lose them: out of their sight, over a roof, among people at a walk, or in the lit room.' : `${w} ${purse.coins} coins.`}`);
  });
  const pilot = show ? new Pilot(show, page, chase, did) : null; page.run();
  await new Promise<void>((done) => { let n = 0; const look = (): void => { if (!page.held && ++n > 3) { page.frames.splice(page.frames.indexOf(look), 1); done(); } }; page.frames.push(look); });
  /** The film: `n` frames of a sixtieth of a second each, however slow the machine, every second one sent to that address, with the signs and the words drawn in */
  const shoot = async (n: number, to: string): Promise<number> => {
    const { renderer } = drawing, gl = renderer.domElement, c = document.createElement('canvas'), g = c.getContext('2d')!, k = 1280 / innerWidth, real = performance.now.bind(performance); let now = real(), sent = 0; c.width = 1280; c.height = Math.round(innerHeight * k / 2) * 2;
    await renderer.setAnimationLoop(null); performance.now = () => now;
    const text = (s: string, x: number, y: number, size: number, hex = '#f4efe4'): void => { g.font = `650 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = size / 5; g.strokeStyle = '#000b'; g.strokeText(s, x, y); g.fillStyle = hex; g.fillText(s, x, y); };
    try { for (let i = 0; i < n && !pilot?.done; i++) {
      now += 1000 / 60; page.frame(now); if (i % 2) continue; g.drawImage(gl, 0, 0, c.width, c.height);
      for (const s of marks.el.querySelectorAll<HTMLElement>('span:not([hidden])')) { const x = parseFloat(s.style.left) / 100 * c.width, y = parseFloat(s.style.top) / 100 * c.height, r = 15 * Number(s.style.scale || 1); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = s.classList.contains('sees') ? '#d8321f' : s.classList.contains('nearly') ? '#ffc247' : '#14181de6'; g.fill(); text(s.textContent ?? '', x, y + 1, r * 1.35, s.classList.contains('nearly') ? '#14181d' : '#fff'); }
      const state = marks.el.querySelector('p')!.textContent ?? ''; if (state) text(state, c.width / 2, 34, marks.el.classList.contains('over') ? 32 : 24); if (chase.on_) { g.fillStyle = chase.phase === 'hunt' ? '#ff5a43' : '#f4efe4'; g.fillRect(c.width / 2 - 120, 54, 240 * chase.gives / chase.patience, 6); }
      if (chase.line) text(chase.line.text, c.width / 2, c.height - 54, 28);
      const b = await new Promise<Blob | null>((done) => c.toBlob(done, 'image/jpeg', 0.92)); await fetch(`${to}?n=${sent++}`, { method: 'POST', body: b, mode: 'no-cors' });
    } } finally { performance.now = real; page.run(); }
    return sent;
  };
  document.body.classList.add('ready'); Object.assign(window, { __guards: { page, chase, street, crowd, log, save, purse, did, level, M, forget, pilot, shoot } });
}
open().catch((e: unknown) => { $('wait').textContent = `This page could not start: ${e instanceof Error ? e.message : String(e)}`; throw e; });
