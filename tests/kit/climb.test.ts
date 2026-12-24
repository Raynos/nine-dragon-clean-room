// Up the wall on Yun's back (K7, M2 step 1).
import { expect, it } from 'vitest';
import { play } from '../../src/kit/room';
import { Pair, rooms } from '../../src/kit/rooms/climb';
import { Torches } from '../../src/kit/torches';

const run = async (how: string) => { const r = await play(rooms[0], { how, secs: 90, each: (h, g, t) => { if (process.env.TRACE === how && Math.round(t * 60) % 30 === 0) console.log(t.toFixed(1), h.st, h.hold?.id, h.pos.x.toFixed(1), h.pos.y.toFixed(1), h.pos.z.toFixed(1), !!h.leap, h.hook?.id, 'seen', (g as Pair).seen, (g as Pair).torches.has.map((v) => v.toFixed(1)).join(), h.vital.hp.toFixed(0)); } }); return { ...r, f: r.game as Pair }; };

it('played well: her gaps, his hook, two lines cut, hardly seen, and the last wall alone', async () => {
  const { f, t, hero } = await run('well');
  expect(f.ended).toBe('done'); expect(f.seen).toBeLessThanOrEqual(1); expect([...f.torches.down.keys()]).toEqual(['one', 'two']);
  expect(f.yun).not.toBe(null); expect(hero.limp).toBe(1); expect(t).toBeLessThan(60);
});
it('played blind, no line cut: the torches find them, and it costs him', async () => {
  const well = await run('well'), { f, hero } = await run('blind');
  expect(f.seen).toBeGreaterThan(well.f.seen); expect(hero.vital.hp).toBeLessThan(well.hero.vital.hp);
});
it('sends whoever keeps climbing in the light down less far than he has come', () => {
  const at = { x: 0, y: 5, z: 0 }, free = { phys: { cast: () => null } } as unknown as ConstructorParameters<typeof Torches>[0], lamp = new Torches(free, [{ id: 'one', from: { x: 0, y: 5, z: 20 }, over: [at], round: 9, half: .2, far: 40 }]);
  let hits = 0; lamp.onSeen = () => { hits++; }; for (let i = 0; i < 60 * 10; i++) lamp.tick(at);
  // (2.5 m/s up on the wall in the city, and 2.2 m down for every bolt: a new player held the key for half a minute and never came through)
  expect(hits).toBeGreaterThan(3); expect(hits * 2.2).toBeLessThan(10 * 2.5 * .7);
});
