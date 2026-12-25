// Two decks on one height with a crack between them, as at the foot and the head of the main tower's stair. He walks over it without noticing; a ray falls through, and the stair was an island in the floors' file:
// nobody on it was shown a way, up or down (25 December 2026).
import { expect, it } from 'vitest';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { feel } from '../../src/ground/feel';
import { FlatNav } from '../../src/ground/flat-nav';
import { Bot } from '../bot';

/** does one get from deck to deck? The crack is so wide (m), so far beside the grid's line, and askew by so much (degrees) */
async function over(wide: number, off: number, deg: number, up = 0): Promise<boolean> {
  const phys = await Physics.create(), a = (deg * Math.PI) / 180, rot = { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) }, c = Math.cos(a), s = Math.sin(a);
  const deck = (side: number, y: number) => { const l = side * (wide / 2 + 2.5); return { x: off + l * c, y: y - 0.1, z: off - l * s, hx: 2.5, hy: 0.1, hz: 3, rot }; };
  phys.addStatic([deck(-1, 200), deck(1, 200 + up)]); phys.step(); phys.refreshQueries();
  const foot = { x: off - 2 * c, y: 200, z: off + 2 * s }, head = { x: off + 2 * c, y: 200 + up, z: off - 2 * s }, nav = new FlatNav(feel(phys, { min: { x: -6, y: 199, z: -6 }, max: { x: 6, y: 203, z: 6 } }, 'all', []));
  const [p, q] = [nav.nearest(foot, 0.8), nav.nearest(head, 0.8)]; expect(p && q).toBeTruthy(); const is = nav.joined(p!, q!); phys.world.free(); return is;
}
const OFFS = [0, 0.1, 0.25, 0.4], TURNS = [0, 11.25, 33.75, 45, 78.75];
it('a crack narrower than his foot parts no floor', async () => { const cut: string[] = []; for (const wide of [0.05, 0.15, 0.28]) for (const off of OFFS) for (const deg of TURNS) if (!(await over(wide, off, deg))) cut.push(`${wide} m, ${off} off, ${deg} degrees`); expect(cut).toEqual([]); });
it('and he does walk over the widest that counts as one, slowly too', async () => {
  for (const deg of [0, 33.75]) for (const push of [0.3, 1]) {
    const phys = await Physics.create(), a = (deg * Math.PI) / 180, rot = { x: 0, y: Math.sin(a / 2), z: 0, w: Math.cos(a / 2) };
    phys.addStatic([-1, 1].map((k) => ({ x: k * 4.18 * Math.cos(a), y: 199.9, z: -k * 4.18 * Math.sin(a), hx: 4, hy: 0.1, hz: 6, rot }))); phys.step(); phys.refreshQueries();
    const place = new Place(phys, { solids: [], anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 200, z: 0 } }), bot = new Bot(place, { x: -1.5, y: 200.05, z: 0 }); bot.look.yaw = -Math.PI / 2; for (let i = 0; i < 20; i++) bot.tick();
    bot.pad.push(0, push); let low = 200; for (let i = 0; i < 400 && bot.hero.pos.x < 1.5; i++) { bot.tick(); low = Math.min(low, bot.hero.pos.y); }
    expect(bot.hero.pos.x, `${deg} degrees, stick at ${push}`).toBeGreaterThan(1.4); expect(low, `${deg} degrees, stick at ${push}`).toBeGreaterThan(199.85); phys.world.free();
  }
});
it('a gap he can fall into does',async () => { const whole: string[] = []; for (const wide of [0.75, 1]) for (const off of OFFS) for (const deg of TURNS) if (await over(wide, off, deg)) whole.push(`${wide} m, ${off} off, ${deg} degrees`); expect(whole).toEqual([]); });
