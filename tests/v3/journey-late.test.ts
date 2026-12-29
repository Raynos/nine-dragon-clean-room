import { Scene } from 'three/webgpu';
import { expect, test } from 'vitest';
import type { Beat, Cue, Game } from '../../pages/one/types';
import type { Fight } from '../../src/combat/fight';
import { Moves } from '../../src/moves/moves';
import { Doorway } from '../../src/one/m3/where';
import { ShekFight } from '../../src/one/m8/shek';
import { SungFight } from '../../src/one/m9/sung';
import { LoFight } from '../../src/one/m10/lo';
import { floor } from '../../src/one/m10/street';
import { LinFight } from '../../src/one/m14/lin';
import { WHITE } from '../../src/one/m14/white';
import { loud } from '../../src/one/m18/loud';
import { Blades } from '../../src/one/m19/blades';
import { Valves } from '../../src/one/m19/valves';
import { wall } from '../../src/one/m10/sister';
import { siu } from '../../src/one/m16/evening';
import { clash } from '../../src/one/m16/ledge';
import { Rank } from '../../src/one/m17/rank';
import { MokFight } from '../../src/one/m17/mok';
import { forty } from '../../src/one/m18/landings';
import { moves as roof } from '../../src/one/roof/roof';
import { softly } from '../../src/one/m18/quiet';
import { stageAt } from '../../src/one/m20/duel';
import { ring } from '../combat/ring';

const at = (x: number, z: number) => ({ x, y: 50, z });
type Round = { stop(): void };
const rounds: Record<string, (fight: Fight) => Round> = {
  Shek: f => new ShekFight(f, { at: at(0, -2), trough: at(0, -7.4), pipe: at(2, -8), spots: [at(-6, 5), at(6, 5), at(-6, -3), at(6, -3)] }),
  Sung: f => new SungFight(f, { bet: 1, at: at(0, -1), tables: [
    { a: at(-3, 0), b: at(-6, 0) }, { a: at(3, 0), b: at(6, 0) },
  ], lamp: { at: { x: 0, y: 54, z: 0 }, low: 1.75, yaw: 0.6 } }),
  Lo: f => new LoFight(f, { at: at(0, -1.5), rack: at(0, -6), trough: at(-3, -5), wall: at(3, -6), half: 0.97,
    plates: [-4, -2, 0, 2, 4].flatMap(x => [-3, -1, 1, 3].map(z => at(x, z))) }),
  Lin: f => new LinFight(f, { at: at(0, -1.5), table: WHITE.table }),
  Blades: f => new Blades(f, { things: [], comes: [at(0, 2), at(0, -2)], level: 19 }),
  Valves: f => new Valves(f, { pair: 1, level: 19, open: 0 }),
  Rank: f => new Rank(f, { at: z => ({ at: at(0, z), yaw: 0 }), from: 15, he: 21, last: 23, end: 57, many: 13 }),
  Mok: f => new MokFight(f, { at: at(0, 0) }),
};

const beats: Record<string, Beat> = { floor, wall, siu, clash, loud, softly, last: stageAt('gap', new Doorway()) };

// Interrupt each encounter while the opponent is still up, as when leaving
// the game. The school the player brought in must still hear his next attack.
test.each([...Object.keys(rounds), ...Object.keys(beats)])('%s leaves no temporary combat listeners', async name => {
  const { fight } = await ring({ level: 20 });
  const school = fight.moves = new Moves(fight, { does: id => id === 'yoke' });
  const base = fight.heard;
  const landing = name === 'softly' || name === 'loud';
  if (landing) await forty({ gone: 0, speed: 0, to: 0 });
  if (name === 'last') roof();
  const game = {
    id: landing ? 'forty' : 'roof',
    fight, hero: fight.hero, scene: new Scene(), extras: new Set(), light: { reset() {} },
    put() {}, wears() {}, sound() {}, cue() {}, says: () => () => {},
  } as unknown as Game;
  const turn = rounds[name] ? rounds[name](fight) : await beats[name]({ game, fresh: true, tries: 0 } as Cue);
  if (!['floor', 'Blades', 'loud'].includes(name)) expect(fight.moves).not.toBe(school);
  expect(fight.heard).toBeGreaterThan(base);
  turn.stop();
  expect(fight.moves).toBe(school);
  expect(fight.heard).toBe(base);
});
