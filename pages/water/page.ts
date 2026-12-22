// Water (row K15) in the city's light: the three rooms of src/kit/bouts/water.ts, played by their own bots, or by you with the camera behind him.
//   ?room=watch | river | fall     ?spot=…  a fixed camera     ?bot=idle     ?hand  you play it     ?phone  as a phone has it: no mirror
//   ?unseen  whoever comes is seen only upside down in the water (M4); on a phone, not at all: there the rings are all there is
//   ?still  no words               ?without=mirror,…           __water.go(seconds) steps it, for films
import { SpringCamera } from '../../src/actors/camera';
import { HisSounds } from '../../src/audio/his-sounds';
import { feel } from '../../src/combat/feel';
import { Kit } from '../../src/combat/kit';
import { Input } from '../../src/core/input';
import type { Foe } from '../../src/foes/foe';
import { allBouts, open, type Bout } from '../../src/kit/bout';
import { WaterView } from '../../src/kit/flood-view';
import type { Curtain } from '../../src/kit/curtain';
import type { Flood } from '../../src/kit/flood';
import { MOST, type Rings } from '../../src/kit/rings';
import { vec3 } from '../../src/look/tsl';
import { M } from '../../src/metrics';
import { dress, register } from '../../src/moves/page/body';
import { TickClock } from '../../src/render/frames';
import { FoeBody, HeroBody } from '../../src/yard/bodies';
import { SteelBlur } from '../../src/yard/effects';
import { button, openStage } from '../screens/stage';
import { ground } from './hall';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
type Wet = { flood: Flood; rings: Rings; curtain: Curtain | null; tick(c: N, l: N): void; ended: string | null; goal: string };
const ask = new URLSearchParams(location.search), $ = (id: string): HTMLElement => document.getElementById(id)!, ROOMS = { watch: 'Watch the water', river: 'It rises', fall: 'Through the fall' } as const;
if (ask.has('still')) document.body.classList.add('still');

async function boot(): Promise<void> {
  register(); const id = (ask.get('room') ?? 'watch') as keyof typeof ROOMS, bout = (await allBouts()).find((b) => b.id === id) as unknown as Bout | undefined; if (!bout) throw new Error(`no room called ${id}`);
  const s = await open(bout, ask.get('seed') ?? 1), { fight, hero, yard } = s, game = bout.begin(s) as unknown as Wet, tops = game.flood.pools.filter((p) => !p.falls), level = tops[0];
  const stage = await openStage($('gl') as HTMLCanvasElement, ground(id, yard, () => (level.top > level.floor + 0.003 ? level.top : null)), { clock: 22, weather: 'dry' }), { air, camera, scene, dark, has } = stage, { grids } = air.light, sky = air.light.sky as N;
  // the light at a place in the air, for foam and falling water: what lamps throw there, and a little sky
  const lit = (p: N): N => { const a = grids.air(p); return a.light.mul(0.34).add(sky.mul(a.sky.mul(0.4))).add(vec3(0.002, 0.003, 0.004)); };
  const his = HisSounds.open(hero, ask.has('phone') ? 'phone' : 'desktop', ask);
  const water = new WaterView(scene, { flood: game.flood, rings: game.rings, curtain: game.curtain, hero, lit, play: (what, how) => his.audio.play(what, how), water: air.mirror ? (own) => air.mirror!.water(grids, (p) => (air.rain && has('rain') ? air.rain.falls(p) : p.x.mul(0)), 0.1, own) : null });
  for (const m of water.meshes) if ((m.material as THREE_Material).transparent) dark.clear(m.material as N);
  const body = new HeroBody(fight), people = new Map<Foe, FoeBody>(), blur = new SteelBlur(); body.body.group.traverse(shadows); scene.add(body.body.group, blur.mesh); dark.clear(blur.mesh.material as N);
  const cam = new SpringCamera(s.place.phys), hand = ask.has('hand'), input = new Input(stage.renderer.domElement), kit = new Kit(fight), bot = hand ? null : bout.bot(game as never, s, ask.get('bot') ?? 'well'); cam.yaw = yard.facing + Math.PI; feel(fight, cam); void kit;
  const clock = new TickClock(), was = { ...hero.pos }, feet = { ...hero.pos }, turned = { x: 0, y: 0 }; let time = 0, over = 0;
  const tick = (): void => { Object.assign(was, hero.pos); time += M.tick; input.update(time); if (game.ended) over += M.tick; if (over > 0.6) return; if (bot) { bot.think(); fight.tick(bot.hand, bot.look); } else fight.tick(input, cam); if (!game.ended) game.tick(bot ? bot.hand : input, bot?.look ?? cam); };
  const show = (dt: number, k: number): void => {
    for (const a of ['x', 'y', 'z'] as const) feet[a] = Math.abs(hero.pos[a] - was[a]) > 2 ? hero.pos[a] : was[a] + (hero.pos[a] - was[a]) * k; const world = fight.slowed(dt), gone = fight.frozen ? 0 : world;
    body.draw(gone, feet); for (const f of fight.foes) { let p = people.get(f); if (!p) { people.set(f, (p = dress(f, new FoeBody(f, 'npc')))); p.body.group.traverse(shadows); scene.add(p.body.group); if (ask.has('unseen')) { if (air.mirror) air.mirror.onlyHere(p.body.group); else p.body.group.visible = false; } } p.draw(fight.holds(f) ? 0 : world, feet, fight.fighter.act?.move.id ?? ''); }
    for (const [f, p] of people) if (!fight.foes.includes(f)) { scene.remove(p.body.group); people.delete(f); }
    const edge = body.edge(); blur.draw(gone, edge?.[0] ?? null, edge?.[1] ?? null);
    if (!ask.has('spot')) { cam.update(dt, feet, camera.aspect, fight.fighting ? undefined : { facing: hero.facing, speed: Math.hypot(hero.vel.x, hero.vel.z) }, input.move); camera.position.set(cam.eye.x, cam.eye.y, cam.eye.z); camera.rotation.set(cam.look.pitch, cam.look.yaw, cam.roll, 'YXZ'); camera.fov = cam.fov; camera.updateProjectionMatrix(); camera.updateMatrixWorld(true); }
    his.update(dt, { eye: camera.position, look: { yaw: camera.rotation.y } }); water.draw(world, feet, camera, (1 - k) * -M.tick);
  };
  // `go`: whoever films steps it; else it runs
  let driven = ask.has('film');
  stage.each.push((dt) => { if (driven) return; input.consumeLook(turned); cam.turn(turned.x, turned.y); for (let n = clock.advance(fight.pace(dt)); n > 0; n--) tick(); show(dt, clock.between); if (over > 2.5 && !hand) location.reload(); });
  const rooms = Object.entries(ROOMS).map(([k, name]) => `<a href="?room=${k}">${name}</a>`).join(''); $('say').innerHTML = `${bout.keys.replace(/\{(\w+)\}/g, (_m, a: string) => ({ interact: 'E', parry: 'Right button' })[a] ?? a)}<br>${rooms}`;
  button($('buttons'), hand ? 'Watch the bot' : 'Play it yourself', () => { const to = new URL(location.href); if (hand) to.searchParams.delete('hand'); else to.searchParams.set('hand', ''); location.href = to.href; });
  Object.assign(window, { __stage: stage, __water: { stage, game, water, fight, hero, air, cam, people, tick, show, bot,
    /** steps it by hand and draws every picture, or only the last */ async go(secs: number, every = false) { driven = true; const n = Math.max(1, Math.round(secs * 60)); for (let i = 0; i < n; i++) { tick(); show(M.tick, 1); if (every || i === n - 1) await stage.settle(1); } return JSON.stringify({ t: +fight.time.toFixed(2), x: +hero.pos.x.toFixed(2), y: +hero.pos.y.toFixed(2), z: +hero.pos.z.toFixed(2), top: +level.top.toFixed(3), rings: game.rings.all.length, ended: game.ended, tells: fight.director.tells.length }); },
    /** what this row costs, by turns in one still page: with it, and with L9's plain water (on a phone: none) in its place. The most rings there can be */
    async cost(rounds = 8, size: [number, number] = [1920, 1200]) {
      driven = true; for (const [k, v] of [['innerWidth', size[0]], ['innerHeight', size[1]]] as const) Object.defineProperty(window, k, { value: v, configurable: true }); dispatchEvent(new Event('resize'));
      const r = game.rings as N; while (r.all.length < MOST) r.add({ kind: 'step', x: hero.pos.x + Math.random() * 4 - 2, z: hero.pos.z - Math.random() * 4, y: level.top, speed: 1, loud: 0.4, lasts: 9, tell: null, foe: null }, 0.3 + Math.random()); water.draw(0, feet, camera);
      const own = water.meshes.map((m) => ({ m, mat: m.material, seen: m.visible })), top = own[0].mat, bare = air.mirror ? air.mirror.water(grids, (p) => p.x.mul(0), 0.1) : null, chip = stage.renderer as N, q = chip.backend.device.queue, got: Record<string, number[][]> = { with: [], without: [] };
      const put = (on: boolean): void => { for (const o of own) { const flat = o.mat === top && bare; o.m.material = on || !flat ? o.mat : bare; o.m.visible = o.seen && (on || !!flat); } };
      const read = async (): Promise<number[]> => { const all: number[] = []; let draws = 0; await q.onSubmittedWorkDone(); for (let i = 0; i < 20; i++) { const t = performance.now(); for (let k = 0; k < 10; k++) { chip._nodes.nodeFrame.update(); stage.renderer.info.reset(); stage.frame(M.tick); draws = Math.max(draws, stage.renderer.info.render.drawCalls); } await q.onSubmittedWorkDone(); all.push((performance.now() - t) / 10); } all.sort((a, b) => a - b); return [all[0], all[2], all[10], draws]; };
      for (const on of [true, false]) { put(on); await stage.settle(30); }
      stage.held = true; for (const on of [true, false]) { put(on); await read(); }
      for (let i = 0; i < rounds; i++) for (const on of i % 2 ? [false, true] : [true, false]) { put(on); got[on ? 'with' : 'without'].push(await read()); }
      put(true); stage.held = false; const mid = (l: number[]): number => +[...l].sort((a, b) => a - b)[l.length >> 1].toFixed(2), of = (k: number): object => { const d = got.with.map((w, i) => w[k] - got.without[i][k]); return { with: mid(got.with.map((g) => g[k])), without: mid(got.without.map((g) => g[k])), takes: mid(d), from: +Math.min(...d).toFixed(2), to: +Math.max(...d).toFixed(2) }; };
      return JSON.stringify({ size: `${stage.renderer.domElement.width} x ${stage.renderer.domElement.height}`, rings: r.all.length, quickest: of(0), tenth: of(1), half: of(2), draws: of(3) });
    },
    info: () => ({ draws: stage.renderer.info.render.drawCalls, triangles: stage.renderer.info.render.triangles }) } });
  show(M.tick, 1); await stage.ready(); document.body.dataset.ready = 'yes';
}
type THREE_Material = { transparent: boolean };
const shadows = (o: { castShadow: boolean; receiveShadow: boolean }): void => { o.castShadow = o.receiveShadow = true; };
boot().catch((e: Error) => { $('say').textContent = `This page could not start: ${e.message}`; console.error(e); });
