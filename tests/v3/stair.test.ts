// B11. The December 26 stair dice, using the same Faller as the whole mission.
// Only the player's perception changes. Damage, the stair and the opponent AI
// are the game's throughout. Run with node tools/test.mjs --minutes 9 tests/v3/stair.test.ts.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import type { Game, Mark } from '../../pages/one/types';
import type { Tell } from '../../src/combat/events';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { Faller } from '../../src/kit/bouts/house';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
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
async function roll(p: Awaited<ReturnType<typeof ground>>, seed: number) {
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
  game = {
    id: 'fall', scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera(), extras: new Set(),
    cam: { yaw: 0, pitch: 0, cut() {} }, hero, fight, get hand() { return bot.hand; },
    put(m: Mark) { hero.teleport(m.at, m.facing); }, chose: () => null, cue() {}, sound() {},
  } as unknown as Game;
  let f: Fall | undefined;
  const attempts = [];
  try {
    for (let tries = 0; tries < 3; tries++) {
      fight.revive({ ...hero.pos });
      fight.kinder = KINDER[tries]!;
      const playing = await fall('one-stair')({ game, place: game, other: () => null, fresh: true, tries });
      f = Fall.of(game, 'one-stair', false);
      const h = f.house, sent = new Set<number>(), hits: string[] = [], killed: string[] = [];
      const off = fight.on(e => {
        if (e.type === 'hurt') hits.push(e.tell.foe.kind.name + '/' + e.tell.attack.id);
        if (e.type === 'kill') killed.push(e.foe.kind.name + '/' + e.cause);
      });
      bot = new Clumsy(h, { hero, fight, place }, 'well');
      let state: 'on' | 'done' | 'lost' = 'on', ticks = 0;
      while (state === 'on' && ticks < 230 / M.tick) {
        bot.think();
        fight.tick(bot.hand, bot.look);
        // The old roll applied the initial 85% once, after the first fight tick.
        if (!tries && !ticks) fighter.hp = fighter.maxHp * 0.85;
        state = playing.tick(M.tick);
        for (const foe of h.up) sent.add(foe.id);
        ticks++;
      }
      off();
      playing.stop();
      const cleared = state === 'done' && h.part === 'seam' && fighter.alive;
      const clean = cleared && h.falls === 0 && sent.size === 5 && killed.length === 5 && killed.every(k => k.endsWith('/hero'));
      attempts.push({ cleared, clean, state, falls: h.falls, guards: sent.size, killed, hits, secs: ticks * M.tick, hp: fighter.hp / fighter.maxHp });
      if (state !== 'lost') break;
    }
    return attempts;
  } finally {
    f?.stop();
    phys.world.free();
  }
}

it('replays the 30 clumsy Normal stair rolls at the one-stair checkpoint, with up to three tries', { timeout: 500_000 }, async () => {
  const p = await ground(), results = [];
  for (let seed = 0; seed < 30; seed++) {
    const r = await roll(p, seed);
    results.push(r);
    if (process.env.STAIR_TRACE) console.log('STAIR', seed, JSON.stringify(r));
  }
  const wins = results.filter(r => r.at(-1)!.cleared), clean = wins.filter(r => r.at(-1)!.clean);
  console.log('M6 stair', results.map(r => r.at(-1)!.cleared ? r.length : 'x').join(' '),
    'by try', [1, 2, 3].map(n => wins.filter(r => r.length === n).length), 'total', wins.length, 'clean', clean.length);
  expect(results.flat().some(a => a.state === 'on')).toBe(false);
  expect(wins.length).toBeGreaterThanOrEqual(19);
  expect(clean.length).toBeGreaterThanOrEqual(15);
});
