// One corner of a coffin (K7, M8 step 1): he can bring it to the wall, and it can go wrong in three ways.
import { expect, it } from 'vitest';
import { play } from '../../src/kit/room';
import { Funeral, rooms } from '../../src/kit/rooms/coffin';

const run = async (how: string) => { const r = await play(rooms[0], { how, secs: 90, each: (_h, g, t) => { const f = g as Funeral, now = f.said.join('|'); if (process.env.TRACE && Math.round(t * 60) % 60 === 0) how === (process.env.TRACE) && console.log(how, t.toFixed(0), f.coffin.x.toFixed(2), f.coffin.z.toFixed(2), f.coffin.yaw.toFixed(2), f.coffin.low.toFixed(1), f.coffin.knocks, now); } }); return { ...r, f: r.game as Funeral }; };

it('steered well it never touches the ground, and hardly the walls', async () => {
  const { f, t } = await run('well');
  expect(f.ended).toBe('done'); expect(f.coffin.downs).toBe(0); expect(f.coffin.knocks).toBeLessThanOrEqual(1);
  expect(t).toBeGreaterThan(30); expect(t).toBeLessThan(70);
});
it('nobody plants when the noodle man slips: his corner goes down, and they get it up and go on', async () => {
  const { f } = await run('asleep');
  expect(f.coffin.downs).toBe(1); expect(f.said).toContain('The singing stops.'); expect(f.said).toContain('Together. Up.'); expect(f.ended).toBe('done');
});
it('the corner cut: it knocks, and the back end does not come round', async () => {
  const { f } = await run('cut');
  expect(f.coffin.knocks).toBeGreaterThan(5); expect(f.ended).not.toBe('done');
});
it('the beam forgotten: it is off his shoulder once, and they go on under it', async () => {
  const { f } = await run('beam');
  expect(f.coffin.downs).toBe(1); expect(f.ended).toBe('done');
});
it('the beam forgotten and the slip missed: twice on the ground is a failure here', async () => {
  const { f } = await run('worst');
  expect(f.coffin.downs).toBe(2); expect(f.ended).toBe('failed');
});
it('a thumb has what he needs: the parry is there all the way, and lit for as long as the foot is gone', async () => {
  // (a phone showed jump, dodge and hook there, so on a phone it fell every time)
  let slips = 0, dark = 0, missing = 0;
  const r = await play(rooms[0], { how: 'well', secs: 90, each: (_h, g) => {
    const f = g as Funeral, lit = !!f.thumbs.lit?.includes('parry');
    if (!f.thumbs.shown.includes('parry')) missing++;
    if (f.coffin.slip) { slips++; if (!lit) dark++; } else if (lit) dark++;
    if (f.offer?.press === 'parry') missing++; // (M8: no word on the screen)
  } });
  expect(r.game.ended).toBe('done'); expect(slips).toBeGreaterThan(30); expect(missing).toBe(0); expect(dark).toBeLessThanOrEqual(2);
});
