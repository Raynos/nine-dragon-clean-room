// The drains' page (pages/drains): black tunnels, one flame, a deep shaft, and twenty-eight people coming down it.
//   ?at=shaft     start at a station      ?bot=1       somebody plays who sees only the flame; bot=wrong goes wrong first
//   ?tied=4       so many ropes are on    ?still=1     nothing runs by itself: drains.go(seconds) steps it, for films
//   ?gl=1         WebGL2                  ?tier=phone  as a phone has it
import * as THREE from 'three/webgpu';
import { AudioEngine, listenToPage, wantsSilence } from '../audio/engine';
import type { Look as Eyes, Controls } from '../actors/mover';
import { wanted, type Wanted } from '../crowd/cut';
import { CrowdView } from '../crowd/view';
import { nightRoster } from '../crowd/wardrobe';
import { Climber } from '../move/climber';
import { Page } from '../page/engine';
import type { MakeLook } from '../page/draw';
import { pressPicture } from '../play/button';
import type { Heard } from '../play/ask';
import { handsOf } from '../play/hands';
import { AIR } from './air';
import { DrainBot } from './bot';
import { BEAM, SLINGS } from './down';
import { Drift } from './drift';
import { LampArm, LampView } from './flame';
import { DrainGame, type Cue } from './game';
import { BOTTOM, buildDrains, DOOR, GRATE, RAGS, RINGS, ROOMS, RUNGS, SHAFT, SUMP, TOP } from './ground';
import { Rags } from './rag';
import { Rope } from './rope';
import { Round } from './round';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T, q = new URLSearchParams(location.search);
const phone = q.get('tier') === 'phone' || (q.get('tier') !== 'desktop' && matchMedia('(pointer: coarse)').matches);
const TELLS: Partial<Record<Cue, string>> = { out: 'The lamp is out.', fell: 'Bad air. He wakes where it was good.', come: 'Three bangs on the pipe.', air: 'Air\'s coming in. Flame leans away.', blows: 'Into the wind, then.' };

const THUMBS = 'Left thumb walks, right thumb looks.';

/** where the dust hangs: everywhere but in the rock */
const DRY = Object.values(ROOMS);

/** he obeys a pad when there is a bot */
class Tao extends Climber { pad: Controls | null = null; short: ((pad: Controls) => Controls) | null = null; override tick(c: Controls, look: Eyes): void { const pad = this.pad ?? c; super.tick(this.short ? this.short(pad) : pad, look); } }

/** no sun, no sky: next to nothing, and what his lamp gives */
const black: MakeLook = (renderer, scene) => {
  const dark = new THREE.Color(0x020304); scene.background = dark; scene.fog = new THREE.Fog(dark, 14, 74); renderer.toneMappingExposure = 1.25;
  scene.add(new THREE.HemisphereLight(0x2b3c4a, 0x14100c, 0.16));
  return { light: () => {} };
};

/** iron and rope: the rungs, four rings with a lamp at each, the ropes he ties and the slings hang from */
class Iron {
  readonly group = new THREE.Group(); readonly lamps: THREE.PointLight[] = [];
  private readonly ropes: Rope[] = []; private readonly rings: THREE.MeshStandardNodeMaterial[] = []; private t = 0; private readonly slings: { rope: THREE.Mesh; seat: THREE.Mesh; lamp: THREE.Mesh }[] = []; private readonly slung = new THREE.PointLight(new THREE.Color().setRGB(1, 0.66, 0.34), 0, 14, 1.6); private readonly heads: THREE.Mesh[] = [];
  private readonly belt = new THREE.Vector3();
  constructor() {
    const iron = new THREE.MeshStandardNodeMaterial({ color: 0x5a4a3e, roughness: 0.7, metalness: 0.35 }), rope = new THREE.MeshStandardNodeMaterial({ color: 0xa08a62, roughness: 0.95 }), g = this.group;
    const n = Math.round((TOP - BOTTOM) / 0.3), rungs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.016, 0.016, RUNGS.half * 2, 7), iron, n), m = new THREE.Matrix4(), turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < n; i++) rungs.setMatrixAt(i, m.compose(new THREE.Vector3(RUNGS.x + 0.13, BOTTOM + 0.3 * (i + 1), RUNGS.z), turn, one)); rungs.frustumCulled = false; g.add(rungs);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.05, TOP - BOTTOM, 0.03), iron, RUNGS.x + 0.13, (TOP + BOTTOM) / 2, RUNGS.z + s * RUNGS.half);
    let from = new THREE.Vector3(SHAFT.x0 + 0.1, TOP - 0.05, RUNGS.z - 1.1);
    for (const r of RINGS) {
      const at = new THREE.Vector3(r.at.x + 0.06, r.at.y, r.at.z), own = iron.clone(), ring = add(new THREE.TorusGeometry(0.15, 0.024, 8, 24), own, at.x, at.y - 0.12, at.z); ring.rotation.y = Math.PI / 2; own.emissive = new THREE.Color().setRGB(1, 0.5, 0.12); own.emissiveIntensity = 0; this.rings.push(own);
      const line = new Rope(rope, from, new THREE.Vector3(at.x, at.y - 0.24, at.z)); g.add(line.group); this.ropes.push(line);
      const light = new THREE.PointLight(new THREE.Color().setRGB(1, 0.6, 0.27), 0, 20, 2); light.position.set(at.x + 1.9, at.y + 0.9, at.z); g.add(light); this.lamps.push(light);
      const head = add(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicNodeMaterial({ color: new THREE.Color().setRGB(4, 2.4, 0.9) }), at.x + 1.9, at.y + 0.9, at.z); head.visible = false; this.heads.push(head);
      from = at;
    }
    // a lamp hangs under each sling, and one light does for the four of them
    const wick = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color().setRGB(3, 1.8, 0.7) }); this.slung.position.set(47.6, 0, 50.5); g.add(this.slung);
    // the grating: a black hole with bars before it
    add(new THREE.BoxGeometry(0.02, GRATE.high * 2, GRATE.half * 2), new THREE.MeshBasicNodeMaterial({ color: 0x010101 }), GRATE.x + 0.012, GRATE.y, GRATE.z);
    for (let i = 0; i < 7; i++) add(new THREE.CylinderGeometry(0.018, 0.018, GRATE.high * 2, 8), iron, GRATE.x + 0.07, GRATE.y, GRATE.z + (i / 3 - 1) * (GRATE.half - 0.05));
    for (const y of [-1, 1]) add(new THREE.BoxGeometry(0.09, 0.06, GRATE.half * 2 + 0.1), iron, GRATE.x + 0.05, GRATE.y + y * GRATE.high, GRATE.z);
    for (const s of SLINGS) {
      add(new THREE.BoxGeometry(0.3, 0.3, 0.3), iron, s.x, BEAM, s.z);
      this.slings.push({ rope: add(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), rope, s.x, 0, s.z), seat: add(new THREE.BoxGeometry(0.46, 0.05, 0.24), rope, s.x, 0, s.z), lamp: add(new THREE.SphereGeometry(0.06, 10, 8), wick, s.x, 0, s.z) });
    }
    for (const z of [47, 53.6]) add(new THREE.BoxGeometry(SHAFT.x1 - SHAFT.x0, 0.35, 0.3), iron, (SHAFT.x0 + SHAFT.x1) / 2, BEAM + 0.3, z);
    // the iron door at the end of it, one person wide, and the water under the rungs
    add(new THREE.BoxGeometry(0.12, 2.1, 1), iron, DOOR.x - 0.08, BOTTOM + 1.05, DOOR.z - 1);
    const water = add(new THREE.PlaneGeometry(SUMP.x1 - SUMP.x0, SUMP.z1 - SUMP.z0), new THREE.MeshStandardNodeMaterial({ color: 0x060c0e, roughness: 0.08, metalness: 0.2 }), (SUMP.x0 + SUMP.x1) / 2, SUMP.top, (SUMP.z0 + SUMP.z1) / 2); water.rotation.x = -Math.PI / 2;
  }
  draw(game: DrainGame, dt: number, feet: { x: number; y: number; z: number }): void {
    this.t += dt; const next = game.next, near = feet.x > SHAFT.x0 - 5, tying = game.asking && next >= 0 && game.ring === next ? 1 : 0;
    RINGS.forEach((_, i) => {
      const on = game.tied.has(i); this.heads[i].visible = on; this.lamps[i].intensity = on ? 30 : 0;
      // the one that is next glows, slowly; and the end of its rope is on his belt until it is tied
      this.rings[i].emissiveIntensity = i === next && near ? 1.6 + 1.1 * Math.sin(this.t * 3.2) + tying : 0;
      this.ropes[i].draw(dt, on, i === next && near && !on ? this.belt.set(feet.x, feet.y + 0.98, feet.z) : null);
    });
    const sit = game.people.people.filter((p) => p.sling), air = sit.filter((p) => p.hangs); this.slung.intensity = game.people.running && air.length ? 16 : 0; if (air.length) this.slung.position.y = air.reduce((sum, p) => sum + p.pos.y, 0) / air.length + 0.6;
    sit.forEach((p, i) => {
      const { rope, seat, lamp } = this.slings[i], on = game.people.running, y = p.hangs ? p.pos.y + 0.46 : p.phase === 'waits' ? TOP + 2.4 : BOTTOM + 0.5; rope.visible = seat.visible = lamp.visible = on; lamp.position.y = y - 0.16;
      seat.position.y = y - 0.03; const top = BEAM, low = y + 0.95; rope.scale.y = top - low; rope.position.y = (top + low) / 2;
    });
  }
}

const ROSTER = (): Wanted[] => { const night = nightRoster(24), more = [0, 1, 3, 5].map((i, k) => ({ ...wanted(i), key: `down ${k}`, variation: 5 + k })); return [...night, ...more]; };

async function boot(): Promise<void> {
  const built = buildDrains(), page = await Page.open($<HTMLCanvasElement>('gl'), built, { query: q, look: black, mover: (place, at, facing, b) => new Tao(place, at, facing, b.catches) });
  const hero = page.hero as Tao, { scene, camera } = page.drawing, game = new DrainGame(hero, (at, facing) => page.go(at, facing));
  hero.umbrella = false; hero.short = (pad) => game.hands(pad);
  // the same air that blows the flame over has hold of his scarf and his coat
  const air = { x: 0, y: 0, z: 0 }, drawn = page.body.hero, update = drawn.update.bind(drawn); drawn.update = (dt, state) => update(dt, { ...state!, wind: air });
  const lamp = new LampView(), arm = new LampArm(page.body.hero), iron = new Iron(), drift = new Drift(game.air, DRY, phone ? 90 : 180), rags = new Rags(game.air, RAGS), ring = new THREE.Vector3();
  // he carries the only lamp into a tunnel ahead of the lens: without a trace of light where the lens is, the wall round the mouth is a black hole
  const trace = new THREE.PointLight(0xffa860, 0, 6, 1.4); scene.add(trace); scene.add(lamp.group, iron.group, drift.mesh, rags.group); let blows = 0, seen = 0;
  for (let i = 0; i < Math.min(4, Number(q.get('tied') ?? 0)); i++) game.tied.add(i);
  const how = q.get('bot'), bot = how ? new DrainBot(game, () => ({ ...game.lamp.lean, tall: game.lamp.tall }), how === 'wrong' ? ['north'] : []) : null; if (bot) hero.pad = bot.pad;
  const crowd = new CrowdView(scene, camera, { roster: ROSTER() }); let cut = false;
  const audio = new AudioEngine(phone ? 'phone' : 'desktop'); if (!wantsSilence(q, navigator.webdriver)) listenToPage(audio, document, window); else audio.setMuted(true);

  const picture = pressPicture({ name: (_, glass) => (glass ? 'Use' : 'E'), down: (b) => page.input.set(b as 'interact', true), up: (b) => page.input.set(b as 'interact', false) }); $('ask').append(picture.el);
  const heard: Heard[] = [], hands = bot ? bot.hands : handsOf(page.input), told = $('told'), goal = $('goal'), edge = $('edge'), dark = $('black'); let tellT = 0;
  const tell = (text: string): void => { told.textContent = text; told.classList.add('on'); tellT = 3; };
  page.ticks.push((dt) => {
    bot?.think(page.cam); game.tick(dt, hands);
    for (const c of game.cues.splice(0)) {
      if (TELLS[c]) tell(TELLS[c]!);
      if (c === 'air') seen = 3;
      if (c === 'out') audio.play('land'); else if (c === 'lit') audio.play('flame_burst', { volume: 0.4 }); else if (c === 'tied') { audio.play('grapple_hit', { volume: 0.9, pitch: 0.8 }); audio.play('crossbow_charge', { volume: 0.55, pitch: 0.62, delay: 0.1 }); page.cam.shake(0.12); }
      // (two sounds for a blow, until somebody has coughed for him)
      else if (c === 'cough') { audio.play('hurt', { volume: 0.55, pitch: 0.82 }); audio.play('hurt', { volume: 0.4, pitch: 0.72, delay: 0.24 }); } else if (c === 'blue') audio.play('low_hp_beat');
    }
  });
  let clock = 0, walked = 0; const round = new Round(), keys = $('keys');
  page.frames.push((dt, feet) => {
    clock += dt;
    const p = hero.pos, here = game.air.at({ x: p.x, y: p.y + 1.3, z: p.z }), gust = 1 + 0.35 * Math.sin(clock * 1.9) + 0.2 * Math.sin(clock * 4.7);
    air.x = here.x * 6.5 * gust; air.z = here.z * 6.5 * gust; air.y = 0;
    blows += (game.air.roar(p) * (1 - here.bad) - blows) * Math.min(1, dt * 2.5); audio.loop('wind', 0.5 * blows ** 1.6, 0.62 + 0.2 * blows);
    // on the rungs the lens stands out in the shaft, behind his back, unless he looks about himself. It gets there over his head, not through the wall
    if ((hero.st === 'climb' || hero.st === 'hang' || hero.st === 'mantle') && p.x > SHAFT.x0 - 1.2 && page.cam.handsOff > 0.3) { const d = Math.atan2(Math.sin(hero.facing + Math.PI - page.cam.yaw), Math.cos(hero.facing + Math.PI - page.cam.yaw)); page.cam.yaw += d * Math.min(1, dt * 6); page.cam.pitch += ((Math.abs(d) > 0.5 ? -1.05 : -0.22) - page.cam.pitch) * Math.min(1, dt * (Math.abs(d) > 0.5 ? 9 : 2.5)); }
    const wide = round.tick(dt, p, Math.hypot(hero.vel.x, hero.vel.z), page.cam.handsOff, camera.aspect < 0.8); page.cam.shot.boom = wide.boom; page.cam.ease(wide.turn);
    if (page.input.device === 'touch' || phone) { if (keys.textContent !== THUMBS) keys.textContent = THUMBS; keys.classList.toggle('thumbs', true); keys.hidden = walked > 2; walked += Math.hypot(hero.vel.x, hero.vel.z) * dt; }
    // before the grating the lens looks along the wall: the hole at one side of the flame, and the flame blown to the other
    if ((game.grate || seen > 0) && page.cam.handsOff > 0.3) { const d = Math.atan2(Math.sin(Math.PI - page.cam.yaw), Math.cos(Math.PI - page.cam.yaw)); page.cam.yaw += d * Math.min(1, dt * 3); page.cam.pitch += (-0.04 - page.cam.pitch) * Math.min(1, dt * 2); } seen -= dt;
    arm.hold(dt, (hero.st === 'move' || hero.st === 'stun') && !hero.dead, ring, camera.aspect < 0.8, game.breath.cough); lamp.draw(game.lamp, ring, dt); iron.draw(game, dt, feet); const shine = game.lamp.lit ? 0.35 + 0.65 * game.lamp.tall : 0; trace.position.set(page.cam.eye.x, page.cam.eye.y, page.cam.eye.z); trace.intensity = 0.35 * shine * (1 - game.lamp.blue); rags.draw(dt, ring, shine, game.lamp.blue); drift.draw(dt, ring, shine, game.lamp.blue, page.cam.eye);
    if (cut && game.people.running) crowd.draw(dt, clock, page.cam.eye, game.people.shown(), null);
    if (goal.textContent !== game.goal) goal.textContent = game.goal; tellT -= dt; if (tellT <= 0) told.classList.remove('on');
    edge.style.opacity = String(game.breath.dark); dark.style.opacity = String(Math.max(page.back.black, Math.min(1, game.faint * 1.6)));
    picture.draw(game.asking, heard, page.input.device === 'touch' || phone); heard.length = 0;
  });
  const spot = $<HTMLSelectElement>('station'); for (const s of built.stations) spot.add(new Option(s.name, s.id, false, s.id === q.get('at')));
  spot.onchange = () => { const s = built.stations.find((x) => x.id === spot.value)!; hero.pad = null; page.go(s.at, s.facing); lookUp(s.id); game.breath.full(); if (!game.lamp.lit) game.lamp.light(); spot.blur(); };
  // at the foot there is only one thing to look at, and it is above him
  const lookUp = (id: string | null): void => { if (id === 'foot') { page.cam.yaw = Math.PI / 2 - 0.45; page.cam.pitch = 0.66; } }; lookUp(q.get('at'));
  const watch = $('bot'); watch.textContent = bot ? 'Play it yourself' : 'Watch the bot'; watch.onclick = () => { const to = new URL(location.href); if (bot) to.searchParams.delete('bot'); else to.searchParams.set('bot', 'wrong'); to.searchParams.delete('at'); location.href = to.href; };

  const w = window as unknown as { drains: unknown }; let now = 1000;
  const drains = {
    page, game, bot, crowd, ready: false, AIR,
    /** steps it by so many seconds; only the last is drawn */
    async go(secs: number, fps = 60): Promise<unknown> { for (let i = 0, n = Math.max(1, Math.round(secs * fps)); i < n; i++) { now += 1000 / fps; if (i === n - 1) await new Promise(requestAnimationFrame); page.frame(now); } const p = hero.pos; return { doing: bot?.doing, st: hero.st, at: [p.x, p.y, p.z].map((v) => Number(v.toFixed(2))), tall: game.lamp.tall, blue: game.lamp.blue, lean: game.lamp.lean, tied: game.tied.size, hanging: game.people.hanging, through: game.people.through, bodies: crowd.seen.bodies, ms: page.parts.read() }; },
  };
  w.drains = drains;
  // the lamp does not wait for people whom he meets at the end; whoever starts among them, does
  const people = crowd.make().then(() => { cut = true; }); if (q.get('still') === '1' || game.tied.size === RINGS.length) await people;
  if (q.get('still') !== '1') { page.run(); await new Promise<void>((done) => { let n = 0; const look = (): void => { if (!page.held && ++n > 3) { page.frames.splice(page.frames.indexOf(look), 1); done(); } }; page.frames.push(look); }); }
  drains.ready = true; $('wait').hidden = true;
}
boot().catch((e: unknown) => { $('wait').textContent = `It could not start: ${e instanceof Error ? e.message : String(e)}`; throw e; });
