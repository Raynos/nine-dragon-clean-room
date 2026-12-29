import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Fight } from '../../src/combat/fight';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { fieldOf } from '../../src/foes/field';
import { Carrier } from '../../src/kit/carry';
import { Ways } from '../../src/kit/ways';
import { M } from '../../src/metrics';
import { Moves } from '../../src/moves/moves';
import { worn } from '../../src/one/m6/dress';
import { Fall } from '../../src/one/m6/fall';
import { exchange } from '../../src/one/m6/roof';

async function city() {
  const phys = await Physics.create(), spawn = { x: 0, y: .05, z: 0 };
  const place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn });
  const hero = new Carrier(place, spawn, 0);
  const fight = new Fight({ hero, place, seed: 'the stair', level: 6, nav: new Ways(phys) });
  const school = fight.moves = new Moves(fight, { does: id => id === 'listen' });
  const game = {
    hero, fight, scene: new Scene(), extras: new Set(), cam: { cut() {} },
    put: (m: string | { at: Vec }) => hero.teleport(typeof m === 'string' ? spawn : m.at),
    chose() { return null; }, sound() {}, cue() {},
  } as unknown as Game;
  return { game, fight, school, dispose() { school.end(); phys.world.free(); } };
}

test('each interrupted exchange returns the city moves and the hurt listener', async () => {
  const { game, fight, school, dispose } = await city();
  try {
    const baseline = fight.heard;
    for (let i = 0; i < 3; i++) {
      const duel = await exchange({ game, place: game, tries: i, fresh: true, other: () => null });
      for (let frame = 0; frame < 1200 && !duel.duel; frame++) duel.tick(M.tick);
      expect(duel.duel).toBe(true);
      expect(fight.heard).toBeGreaterThan(baseline);
      duel.stop();
      expect(fight.moves).toBe(school);
      expect(fight.heard).toBe(baseline);
    }
  } finally { dispose(); }
});

test('M6 house retries release the borrowed ears, lesson, darkness rule and lamp', async () => {
  const { game, fight, school, dispose } = await city();
  try {
    const field = fieldOf(fight), dark = field.dark, baseline = fight.heard;
    for (let i = 0; i < 3; i++) {
      const room = Fall.of(game, 'open-room', true);
      expect(field.dark).not.toBe(dark);
      expect(worn.by).toBe(room.house);
      expect(fight.heard).toBeGreaterThan(baseline);
      room.stop(); room.stop();
      expect(fight.moves).toBe(school);
      expect(fight.heard).toBe(baseline);
      expect(field.dark).toBe(dark);
      expect(worn.by).toBeNull(); expect(worn.way).toBeUndefined();
    }
  } finally { dispose(); }
});
