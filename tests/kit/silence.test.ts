// K4b: pitch black by ear, a ward without a sound, men let down softly, and a child on each arm. A bot finishes each room, and
// each can be failed by playing it as if the thing were not there.
import { describe, expect, it } from 'vitest';
import { play as fights } from '../../src/kit/bout';
import { bouts as dark, type Cellar } from '../../src/kit/bouts/ears';
import { bouts as quiet, type Landing } from '../../src/kit/bouts/soft';
import type { HushEvent } from '../../src/kit/hush';
import { play } from '../../src/kit/room';
import { rooms as theatre, type Theatre } from '../../src/kit/rooms/seats';
import { rooms as wards, type Ward } from '../../src/kit/rooms/ward';

describe('pitch black, by ear', () => {
  const run = (how: string, seed = 1, secs = 70) => fights<Cellar>(dark[0], { how, seed, secs });
  it('is won by who stands still and listens, and the lamp is lit again', async () => {
    const { game } = await run('well');
    expect(game.ended).toBe('done'); expect(game.caught).toBeGreaterThan(0); expect(game.ears.dark).toBe(false);
  }, 60000);
  it('is not won by running after them: his cuts go through the dark where they were', async () => {
    const { game } = await run('chases');
    expect(game.ended).not.toBe('done'); expect(game.ears.missed).toBeGreaterThan(3);
  }, 60000);
  it('puts down who does nothing', async () => { expect((await run('idle')).game.ended).toBe('failed'); }, 60000);
  it('lets him hear a step only while he is still', async () => {
    let still = 0, loud = 0;
    await fights<Cellar>(dark[0], { how: 'chases', secs: 30, each: (s, g) => { if (!g.ears.dark) return; const v = Math.hypot(s.hero.vel.x, s.hero.vel.z); if (v > 4 && g.ears.hears > 0.6) loud++; if (v < 0.1) still = Math.max(still, g.ears.hears); } });
    expect(loud).toBeLessThan(20); // (it goes in a third of a second)
  }, 60000);
});

describe('the ward', () => {
  const run = async (how: string) => {
    const all: HushEvent[] = []; let on = false;
    const r = await play(wards[0], { how, secs: 80, each: (_h, g) => { if (!on) { on = true; (g as Ward).hush.onEvent((e) => all.push(e)); } } });
    return { game: r.game as Ward, all, heard: all.filter((e) => e.type === 'turns').length };
  };
  it('is crossed on the click, and nobody turns round', async () => {
    const { game, all, heard } = await run('well');
    expect(game.ended).toBe('done'); expect(heard).toBe(0);
    expect(all.filter((e) => e.type === 'laid')).toHaveLength(2);
    expect(all.filter((e) => e.type === 'noise' && e.what === 'glass').every((e) => e.type === 'noise' && e.covered)).toBe(true);
  }, 60000);
  it('brings a torch round for a man taken off the click, and for a step on the glass', async () => {
    expect((await run('early')).heard).toBeGreaterThan(0);
    expect((await run('glass')).heard).toBeGreaterThan(0);
  }, 60000);
  it('ends for who runs up the middle', async () => { expect((await run('runs')).game.ended).toBe('failed'); }, 60000);
});

it('the ward has no way out over its walls: from the ledge he pulls himself up 1.9 m, and 3.6 was not enough', () => {
  const high = wards[0].built().geo.solids.filter((b) => b.tone === 'wall').map((b) => b.y + b.hy);
  expect(high).toHaveLength(4); expect(Math.min(...high) - 1.75).toBeGreaterThan(4);
});

describe('let down softly', () => {
  const run = (how: string, seed = 1) => fights<Landing>(quiet[0], { how, seed, secs: 90 });
  it('is won by catching them', async () => {
    const { game } = await run('well');
    expect(game.ended).toBe('done'); expect(game.soft.laid).toBeGreaterThan(4);
  }, 60000);
  it('is lost by who fights as he would anywhere else', async () => {
    const { game, fight } = await run('rough');
    expect(game.ended).toBe('failed'); expect(game.soft.falls).toBe(2); expect(fight.fighter.down).toBe(false);
  }, 60000);
});

it('the rail booms under a heavy blow, and for a second nobody lands anything', async () => {
  let struck = 0, listened = 0;
  const { game } = await fights<Landing>(quiet[0], { how: 'rail', seed: 1, secs: 90, each: (s, g) => { if (g.soft.listen > 0) { listened++; struck += s.fight.director.tells.filter((t) => !t.cancelled && !t.struck && t.attack.mul > 0).length; } } });
  expect(game.soft.booms).toBeGreaterThan(0); expect(listened).toBeGreaterThan(50); expect(struck).toBe(0);
}, 60000);

describe('a child on each arm', () => {
  const run = async (how: string) => (await play(theatre[0], { how, secs: 60 })).game as Theatre;
  it('gets them up the floor and under the shutter', async () => {
    const g = await run('well');
    expect(g.ended).toBe('done'); expect(g.hero.people).toHaveLength(2); expect(g.hero.cap.halfH).toBeGreaterThan(0.5); // (he stands again)
  }, 60000);
  it('is lost by who looks at nothing, by who does nothing, and by who never thinks of the Slide', async () => {
    for (const how of ['straight', 'idle', 'stands']) expect((await run(how)).ended, how).toBe('failed');
  }, 60000);
});
