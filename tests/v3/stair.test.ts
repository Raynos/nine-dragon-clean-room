// B11. The December 26 stair dice, using the same Faller as the whole mission.
// Only the player's perception changes. Damage, the stair and the opponent AI
// are the game's throughout. Run with node tools/test.mjs --minutes 9 tests/v3/stair.test.ts.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game, Mark } from '../../pages/one/types';
import { SpringCamera } from '../../src/actors/camera';
import type { Tell } from '../../src/combat/events';
import { Fight } from '../../src/combat/fight';
import { Framing } from '../../src/combat/framing';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { angDiff } from '../../src/core/rng';
import { Faller } from '../../src/kit/bouts/house';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { FallCam } from '../../src/move/fall-cam';
import { SLIDE } from '../../src/moves/arts/slide';
import { Fall, fall } from '../../src/one/m6/fall';
import { house } from '../../src/one/m6/ground';
import { KINDER } from '../../src/zone/open';

// A single draw per tell at the instant the player first notices it. Recomputing
// on subsequent ticks, or drawing from the fight RNG, gives a different player.
class Clumsy extends Faller {
  private readonly missed = new WeakMap<Tell, boolean>();
  protected override notices(t: Tell, age: number): boolean {
    if (!this.missed.has(t)) {
      const r = Math.sin(this.s.fight.time * 1291.7 + t.foe.pos.x * 97.3 + t.foe.pos.z * 31.1) * 43758.5453;
      this.missed.set(t, r - Math.floor(r) < 0.25);
    }
    return !this.missed.get(t) && age > 0.35;
  }
}

// The place in tests/one/m6.test.ts, built once. Each roll gets its own world.
// A retry keeps the fight clock and RNG, and rebuilds the house at the checkpoint.
const ground = () => house({ gone: 0, speed: 0, to: 0 });
type How = 'clumsy' | 'well' | 'blind';
async function arrive(p: Awaited<ReturnType<typeof ground>>, seed: number) {
  const phys = await Physics.create(), { at, facing } = p.marks.start;
  const place = new Place(phys, { solids: p.ground.solids, anchors: [], updrafts: [], labels: [], spawn: { ...at } });
  const hero = new Carrier(place, { ...at }, facing, p.ground.catches), nav = new Ways(phys);
  hero.umbrella = false;
  nav.look(p.box);
  let game!: Game, bot!: Faller;
  const fight = new Fight({ place, hero, nav, level: 1, seed: `m6 fall ${seed}`, moved: () => game.moves?.(), aboard: () => !!game.aboard?.() });
  const { fighter } = fight;
  hero.vital = { get hp() { return fighter.hp; }, set hp(v: number) { fighter.hp = v; }, get max() { return fighter.maxHp; } } as Carrier['vital'];
  fighter.grow(7, 2);
  fight.most = 0.22; // ordinary city guard limit in zone/grounds.ts
  const cam = new SpringCamera(phys);
  game = {
    id: 'fall', scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), extras: new Set(),
    cam, hero, fight, get hand() { return bot.hand; },
    put(m: Mark) { hero.teleport(m.at, m.facing); }, chose: () => null, cue() {}, sound() {},
  } as unknown as Game;
  function play(h: Fall['house'], how: How) {
    bot = how === 'clumsy' ? new Clumsy(h, { hero, fight, place }, 'well') : new Faller(h, { hero, fight, place }, how);
    return bot;
  }
  return { game, cam, fight, fighter, hero, phys, play };
}
async function roll(p: Awaited<ReturnType<typeof ground>>, seed: number, how: How = 'clumsy') {
  const { game, fight, fighter, hero, phys, play } = await arrive(p, seed);
  let f: Fall | undefined;
  const attempts = [];
  try {
    for (let tries = 0; tries < (how === 'clumsy' ? 3 : 1); tries++) {
      fight.revive({ ...hero.pos });
      fight.kinder = KINDER[tries]!;
      const playing = await fall('one-stair')({ game, place: game, other: () => null, fresh: true, tries });
      f = Fall.of(game, 'one-stair', false);
      const h = f.house, sent = new Set<number>(), hits: string[] = [], killed: string[] = [];
      let drops = 0, moving = false, parries = 0, tells = 0, overlaps = 0, earlySlides = 0;
      const prompts = new Set<string>();
      const stair = h.apart.section('stair');
      const off = fight.on(e => {
        if (e.type === 'hurt') hits.push(e.tell.foe.kind.name + '/' + e.tell.attack.id);
        if (e.type === 'kill') killed.push(e.foe.kind.name + '/' + e.cause);
        if (e.type === 'parry') parries++;
        if (e.type === 'tell') {
          tells++;
          if (fight.director.attackers > 1) overlaps++;
        }
      });
      const bot = play(h, how);
      let state: 'on' | 'done' | 'lost' = 'on', ticks = 0;
      while (state === 'on' && ticks < 230 / M.tick) {
        bot.think();
        fight.tick(bot.hand, bot.look);
        // The old roll applied the initial 85% once, after the first fight tick.
        if (!tries && !ticks) fighter.hp = fighter.maxHp * 0.85;
        state = playing.tick(M.tick);
        const prompt = f.prompt;
        if (prompt) prompts.add(prompt.text);
        if (prompt?.text === 'Slide' && !fight.director.tells.some(t =>
          t.attack.id === 'ram' && !t.struck && !t.cancelled && t.strikeAt - fight.time <= SLIDE.before &&
          Math.hypot(hero.pos.x - t.foe.pos.x, hero.pos.z - t.foe.pos.z) < SLIDE.near)) earlySlides++;
        for (const foe of h.up) sent.add(foe.id);
        if (stair.moving && !moving) drops++;
        moving = stair.moving;
        ticks++;
      }
      off();
      playing.stop();
      const cleared = state === 'done' && h.part === 'seam' && fighter.alive;
      const clean = cleared && !h.falls && drops === 2 && sent.size === 5 && killed.length === 5 && killed.every(k => k.endsWith('/hero'));
      attempts.push({ cleared, clean, state, falls: h.falls, drops, guards: sent.size, killed, hits, tells, overlaps, parries, prompts: [...prompts], earlySlides, secs: ticks * M.tick, hp: fighter.hp / fighter.maxHp });
      if (state !== 'lost') break;
    }
    return attempts;
  } finally {
    f?.stop();
    phys.world.free();
  }
}

// The optional next 30 are a check on tuning. Always keep the original 0–29.
for (const first of process.env.STAIR_MORE ? [0, 30] : [0]) it(`gets at least 27 of 30 clumsy players through both drops and all five guards in three tries on Normal (${first}–${first + 29})`, { timeout: 500_000 }, async () => {
  const p = await ground(), results = [];
  for (let seed = first; seed < first + 30; seed++) {
    const r = await roll(p, seed);
    results.push(r);
    if (process.env.STAIR_TRACE) console.log('STAIR', seed, JSON.stringify(r));
  }
  const wins = results.filter(r => r.at(-1)!.cleared), clean = wins.filter(r => r.at(-1)!.clean);
  console.log('M6 stair', results.map(r => r.at(-1)!.cleared ? r.length : 'x').join(' '),
    'by try', [1, 2, 3].map(n => wins.filter(r => r.length === n).length), 'total', wins.length, 'clean', clean.length);
  expect(results.flat().some(a => a.state === 'on')).toBe(false);
  expect(results.flat().every(a => a.overlaps === 0)).toBe(true);
  expect(results.flat().every(a => a.earlySlides === 0)).toBe(true);
  expect(clean.length).toBeGreaterThanOrEqual(27);
});

it('still rewards a parry and punishes a player who only cuts', { timeout: 60_000 }, async () => {
  const p = await ground();
  for (const seed of [0, 17]) {
    const [alert] = await roll(p, seed, 'well'), [blind] = await roll(p, seed, 'blind');
    if (process.env.STAIR_TRACE) console.log('STAIR-CONTROLS', seed, JSON.stringify({ alert, blind }));
    expect(alert.clean).toBe(true);
    expect(alert.parries).toBeGreaterThan(0);
    expect(blind.parries).toBe(0);
    expect(blind.state).toBe('lost');
    expect(blind.hp).toBe(0);
    expect(alert.prompts).toContain('Stop');
    expect(alert.prompts).toContain('Slide');
  }
});

// A continuous descent has the low corridor directly over the camera. The
// checkpoint alone misses this. Run one frame every two fight ticks from
// the cable through the first live warning.
it.each([16 / 10, 402 / 874, 874 / 402])('leaves the corridor camera behind on the drop to the stair (%f)', { timeout: 60_000 }, async aspect => {
  const { game, cam, hero, fight, play, phys } = await arrive(await ground(), 1);
  const framing = new Framing(cam, fight), dive = new FallCam(hero, cam);
  game.camera.aspect = aspect;
  const cue = { game, place: game, other: () => null, fresh: true, tries: 0 };
  let playing = await fall('corridor')(cue);
  const f = Fall.of(game, 'corridor', false), h = f.house, bot = play(h, 'well');
  const hall = h.apart.section('hall'), dt = 2 * M.tick;
  let entry = -1, warned = 0, hidden = 0, between = 0, passing = 0, descent = 0;
  try {
    for (let tick = 0; tick < 120 / M.tick && warned < 0.5; tick++) {
      bot.think();
      fight.tick(bot.hand, bot.look);
      const state = playing.tick(M.tick);
      if (state === 'lost') break;
      if (state === 'done') {
        playing.stop();
        playing = await fall('one-stair')({ ...cue, fresh: false });
        entry = h.t;
      }
      if (tick % 2 || (h.part !== 'cable' && h.part !== 'stair')) continue;
      cam.yaw += angDiff(cam.yaw, bot.look.yaw) * 0.2;
      cam.pitch += (bot.look.pitch - cam.pitch) * 0.2;
      if (fight.fighting && (hero.grounded || hero.drop <= 3) && !dive.k) framing.update(dt, hero.pos, aspect);
      else dive.update(dt, aspect);
      const shot = playing.shot, prior = { ...cam.shot };
      cam.shot.boom *= shot?.boom ?? 1;
      cam.shot.tilt += shot?.tilt ?? 0;
      cam.shot.rise += shot?.rise ?? 0;
      for (const key of ['boom', 'rise', 'tilt'] as const) cam.shot[key] = Math.min(cam.shot[key], shot?.most?.[key] ?? Infinity);
      cam.update(dt, hero.pos, aspect, undefined, dive.steers(bot.hand.move));
      dive.over();
      Object.assign(cam.shot, prior);
      const feet = hall.local(hero.pos);
      if (entry < 0 && feet.y > -13.3) continue;
      if (entry < 0) descent++;
      const { hub, eye } = cam, x = eye.x - hub.x, y = eye.y - hub.y, z = eye.z - hub.z, d = Math.hypot(x, y, z);
      const hit = d > 0.05 && phys.cast(hub.x, hub.y, hub.z, x / d, y / d, z / d, d);
      if (cam.riding) passing++;
      if (hit && hit.t < d - 0.3) between++;
      if (entry >= 0 && !cam.heroShown) hidden++;
      if (entry >= 0 && fight.director.attackers) warned += dt;
      if (process.env.STAIR_LENS && (entry < 0 || h.t - entry < 1 || warned > 0)) {
        const a = (q: typeof eye) => Object.values(h.apart.section('stair').local(q)).map(x => x.toFixed(2)).join('/');
        console.log('VIEW', aspect.toFixed(2), (entry < 0 ? -1 : h.t - entry).toFixed(2), a(hero.pos), a(cam.eye), cam.arm.toFixed(2), cam.yaw.toFixed(2), prior.tilt.toFixed(2), prior.rise.toFixed(2), cam.riding, hit && hit.t.toFixed(2), cam.heroShown);
      }
    }
    console.log('STAIR-LENS', { aspect, descent, warned, passing, between, hidden });
    expect(descent).toBeGreaterThan(0);
    expect(warned).toBeGreaterThanOrEqual(0.5);
    expect(passing).toBe(0);
    expect(between).toBe(0);
    expect(hidden).toBe(0);
  } finally {
    playing.stop(); f.stop(); phys.world.free();
  }
});

it('keeps the landscape charge in front of the neighbours’ end wall', async () => {
  const { game, cam, hero, phys } = await arrive(await ground(), 1);
  const playing = await fall('one-stair')({ game, place: game, other: () => null, fresh: true, tries: 0 });
  const f = Fall.of(game, 'one-stair', false), h = f.house;
  try {
    // Replay the phone's recorded position and framing as the charge
    // begins. The 5.44 m arm had passed through scenery outside the kit.
    const room = h.apart.section('upper'), aspect = game.camera.aspect = 874 / 402;
    hero.teleport(room.world({ x: -1.42, y: 3.18, z: -3.88 }), Math.PI / 2);
    cam.yaw = 11.89;
    cam.shot.boom = 5.44 / cam.boom(aspect);
    expect(-1.42 + Math.sin(cam.yaw) * cam.boom(aspect)).toBeLessThan(-3.4);
    cam.shot.boom *= playing.shot?.boom ?? 1;
    expect(-1.42 + Math.sin(cam.yaw) * cam.boom(aspect)).toBeGreaterThan(-3.4 + .44);
    expect(cam.boom(aspect)).toBeGreaterThan(2);
    cam.yaw = Math.PI / 2;
    expect(playing.shot?.boom ?? 1).toBe(1);
  } finally {
    playing.stop(); f.stop(); phys.world.free();
  }
});
