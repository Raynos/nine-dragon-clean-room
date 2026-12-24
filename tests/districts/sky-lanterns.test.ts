// The sky lanterns at the Foundry's hoist: his first, then the gorge's, in the open air only; over after a while, and nobody stands where he walks.
import { expect, it } from 'vitest';
import { people } from '../../src/districts/lantern-hoist/people';
import { ANSWERS, LIT, placed, SHOW, SkyLanterns, TOP } from '../../src/districts/lantern-hoist/sky-lanterns';
import { BRIDGE, CAGE, FOOT, over, Y } from '../../src/districts/lantern-hoist/where';

const all = placed(460);
it('lets his go up first, from his hand, and the others after it', () => { expect(all.length).toBe(460); expect(all[0]!.after).toBe(0); expect(Math.hypot(all[0]!.at.x - LIT.x, all[0]!.at.z - LIT.z)).toBeLessThan(1.5); for (const l of all.slice(1)) { expect(l.after).toBeGreaterThan(2); expect(l.after).toBeLessThan(ANSWERS + 3); } });
it('keeps them out of the cage, and off the bridge and the platform', () => {
  for (const { at } of all.slice(1)) { expect(Math.abs(at.x - FOOT.x) > CAGE.half + 1.3 || Math.abs(at.z - FOOT.z) > CAGE.half + 1.3).toBe(true); const a = BRIDGE.turn * Math.PI / 180, dx = at.x - BRIDGE.x, dz = at.z - BRIDGE.z, u = Math.cos(a) * dx - Math.sin(a) * dz, v = Math.sin(a) * dx + Math.cos(a) * dz; if (at.y < Y + 3) expect(Math.abs(v) > 4.4 || Math.abs(u) > 33, JSON.stringify(at)).toBe(true); }
});
it('has all of them gone, or nearly up, when the show is over', () => { for (const l of all) if (l.at.y < 150) expect(l.at.y + l.rises * (SHOW - l.after)).toBeGreaterThan(210); expect(TOP).toBeGreaterThan(280); });
it('begins with his, ends by itself, and begins nothing for a save in which it was long ago', () => { const s = new SkyLanterns(true); s.tells(2, false); s.tick(1); expect(s.since).toBe(null); s.tells(2, true); s.tick(1); expect(s.since).toBe(1); for (let t = 0; t < SHOW + 1; t++) s.tick(1); expect(s.since).toBe(null); s.end(); });
it('leaves the middle of the bridge free, and the place where he lights it', () => { for (const p of people.stands) { expect(Math.hypot(p.at.x - LIT.x, p.at.z - LIT.z), p.id).toBeGreaterThan(1.2); for (let u = -20; u < 21; u += .5) { const [x, z] = over(u, 0); expect(Math.hypot(p.at.x - x, p.at.z - z), p.id).toBeGreaterThan(1); } } });
