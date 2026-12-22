// One race over nine plain roofs, against somebody who really ran it. ?bot=1: somebody plays it
import * as THREE from 'three/webgpu';
import { SpringCamera } from '../../src/actors/camera';
import { Input } from '../../src/core/input';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Body, type Doing } from '../../src/foes/plain/body';
import { COURIER, DRESS } from '../../src/foes/plain/dress';
import { Pool } from '../../src/foes/plain/pool';
import { Race, raceFaults } from '../../src/life/race';
import { race as course, record, RoofBot, SOLIDS, START } from '../../src/life/roofs';
import { apart } from '../../src/life/shelf';
import { Stage } from '../../src/life/stage';
import { M } from '../../src/metrics';
import { Climber } from '../../src/move/climber';
import { TickClock } from '../../src/render/frames';
import { touchControls } from '../../src/ui/touch';
import { Keeper } from '../../src/zone/keeper';
import racesPart from '../../src/zone/parts/races';
import { City, Visit } from '../../src/zone/visit';

const $ = (id: string): HTMLElement => document.getElementById(id)!, geo = { solids: SOLIDS, anchors: [], updrafts: [], labels: [], spawn: START };
const runner = async (): Promise<Climber> => { const h = new Climber(new Place(await Physics.create(), geo), START); h.umbrella = false; return h; };
const rec = record(await runner()), data = course(rec.times, rec.path), faults = raceFaults(data), hero = await runner(), phys = hero.place.phys;
const shelf = await apart('race'), city = new City(shelf), visit = new Visit(city, shelf), keeper = new Keeper(visit), saved = visit.file.hero.get(racesPart);
const stage = new Stage($('gl') as HTMLCanvasElement, 0xaeb8bd, 260), input = new Input(stage.canvas), cam = new SpringCamera(phys), clock = new TickClock(), touch = touchControls(input, matchMedia('(pointer: coarse)').matches);
stage.boxes(SOLIDS.slice(0, 1), 0x6f716f); stage.boxes(SOLIDS.slice(1), 0x97968f);

// ---- the gates: two posts and a bar, the next one bright
const posts = data.gates.map(({ at, r }, n) => {
  const g = new THREE.Group(), m = new THREE.MeshBasicNodeMaterial({ color: 0xffffff }), bar = (x: number, y: number, wide: number, high: number) => { const b = new THREE.Mesh(new THREE.BoxGeometry(wide, high, 0.14), m); b.position.set(x, y, 0); g.add(b); };
  bar(-r, 2, 0.14, 4); bar(r, 2, 0.14, 4); bar(0, 4, r * 2 + 0.14, 0.14);
  g.position.set(at.x, at.y, at.z);
  const to = data.gates[Math.max(1, n)].at, from = data.gates[Math.max(1, n) - 1].at; g.rotation.y = Math.abs(to.x - from.x) > Math.abs(to.z - from.z) ? Math.PI / 2 : 0;
  stage.scene.add(g);
  return m;
});
const pool = new Pool(), me = new Body(COURIER), other = new Body(DRESS.runner), doing = (): Doing => ({ x: 0, y: 0, z: 0, facing: Math.PI, ahead: 0, aside: 0, grounded: true, stance: 'run', blow: null, reel: 0, lie: 0, spent: false }), mine = doing(), hers = doing();
stage.scene.add(pool.group);

let race: Race | null = null, bot: RoofBot | null = null, ready = 0, time = 0, falls = 0;
function start(): void {
  hero.teleport({ ...START }); hero.facing = Math.PI; cam.yaw = 0; race = new Race(data, saved, visit.earner, city.clock); ready = 3; falls = 0;
  bot = new URLSearchParams(location.search).get('bot') === '1' ? new RoofBot(hero, true) : null;
}
const again = document.createElement('button'); again.textContent = 'Run it again'; again.onclick = start; $('acts').append(again);
addEventListener('keydown', (e) => { if (e.code === 'Enter' && race?.over) start(); });
const was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 }, STILL = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false };
function tick(): void {
  Object.assign(was, hero.pos);
  time += M.tick; input.update(time); city.tick(M.tick); keeper.tick(M.tick);
  if (ready > 0) ready -= M.tick;
  const held = ready > 0 || !race;
  if (bot && !held && !race!.over) { bot.think(cam.look); hero.tick(bot.pad, cam.look); } else hero.tick(held || race?.over ? STILL : input, cam.look);
  phys.step();
  if (held || race!.over) return;
  // (into the street: back to the gate he came to last)
  if (hero.pos.y < 6) { falls++; hero.teleport({ ...race!.back }); Object.assign(was, hero.pos); }
  race!.tick(M.tick, hero.pos);
  if (race!.over) keeper.soon();
}
const secs = (t: number): string => `${t.toFixed(1)} s`;
function say(): void {
  const r = race!, o = r.over, lead = r.next > 1 ? (r.lead >= 0 ? `${secs(r.lead)} ahead at the last gate.` : `${secs(-r.lead)} behind at the last gate.`) : '';
  $('says').textContent = faults.length ? faults.join(' ') : ready > 0 ? `${Math.ceil(ready)}` : o ? `${o.won ? 'You are first' : `${data.rival.who} is first`}: ${secs(o.time)} against ${secs(rec.times.at(-1)!)}.${o.best ? ' Your best yet.' : ''}${o.coins ? ` ${o.coins} coins.` : ''}` : `${secs(r.t)}. Gate ${r.next} of ${data.gates.length - 1}. ${lead}`;
  $('more').textContent = `Against ${data.rival.who}. Your best: ${saved.best[data.id] ? secs(saved.best[data.id]) : 'none yet'}. ${visit.earner.person.coins} coins.${falls ? ` ${falls} ${falls === 1 ? 'fall' : 'falls'}.` : ''} ${input.device === 'touch' ? 'The arrows are a jump, twice for the wide gaps.' : 'Hold Shift to sprint, Space to jump, twice for the wide gaps.'}`;
  again.hidden = !o;
}
start();
void stage.run((dt) => {
  input.consumeLook(turned); cam.turn(turned.x, turned.y);
  for (let n = clock.advance(dt); n > 0; n--) tick();
  for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * clock.between;
  cam.update(dt, feet, stage.camera.aspect, { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move);
  const c = stage.camera; c.position.set(cam.eye.x, cam.eye.y, cam.eye.z); c.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); c.fov = cam.fov; c.near = cam.near; c.updateProjectionMatrix();
  const r = race!, t = ready > 0 ? 0 : r.t, a = r.rival(t), b = r.rival(t + 0.1), vx = (b.x - a.x) / 0.1, vz = (b.z - a.z) / 0.1, v = Math.hypot(vx, vz);
  Object.assign(hers, { x: a.x, y: a.y, z: a.z, ahead: v, grounded: Math.abs(b.y - a.y) < 0.05, stance: v > 1 ? 'run' : 'ready' }); if (v > 1) hers.facing = Math.atan2(vx, vz);
  const mv = Math.hypot(hero.vel.x, hero.vel.z);
  Object.assign(mine, { ...feet, facing: hero.facing, ahead: mv, grounded: hero.grounded, stance: mv > 1 ? 'run' : 'ready' });
  pool.begin(); me.draw(mine, dt, pool); other.draw(hers, dt, pool); pool.end();
  posts.forEach((m, n) => m.color.set(n < r.next ? 0x4d5a52 : n === r.next ? 0xffb03b : 0xe8e2d2));
  stage.shine(feet); touch(hero.hook !== null); say();
});
Object.assign(window, { race: { hero, visit, get now() { return race; } } });
