// The coffin (kit/coffin.ts) in the mission's own lane: its doors, sills and lintels leave the way free that the grey room had.
import { expect, it } from 'vitest';
import type { Solid } from '../../src/core/place';
import { play } from '../../src/kit/room';
import { Funeral, rooms } from '../../src/kit/rooms/coffin';
import { lane } from '../../src/one/m8/lane';

const run = async (how: string) => {
  const parts = await (lane as unknown as () => Promise<{ ground: { solids: Solid[] } }>)(), grey = rooms[0], room = { ...grey, built: () => { const b = grey.built(); return { ...b, geo: { ...b.geo, solids: parts.ground.solids } }; } };
  const r = await play(room, { how, secs: 90 }); return { f: r.game as Funeral, t: r.t };
};
it('steered well it comes to the wall and never touches the ground', async () => {
  const { f, t } = await run('well'); console.log('LANE well', t.toFixed(0), 's, knocks', f.coffin.knocks, 'downs', f.coffin.downs);
  expect(f.ended).toBe('done'); expect(f.coffin.downs).toBe(0); expect(f.coffin.knocks).toBeLessThanOrEqual(1);
});
it('the beam forgotten: it goes down once, and they go on under it', async () => { const { f } = await run('beam'); expect(f.coffin.downs).toBe(1); expect(f.ended).toBe('done'); });
