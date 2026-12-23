// The silent ward of mission 14 (src/one/m14/trail.ts), in the kit's own room: a bot goes through it on the click, and whoever runs, or comes out from under the
// bed while the hound stands there, is found.
import { describe, expect, it } from 'vitest';
import { HUSH } from '../../src/kit/hush';
import { rooms } from '../../src/kit/rooms/ward';
import type { Carrier } from '../../src/kit/carry';
import { play, type Game, type Room } from '../../src/kit/room';
import { DROPS, Trail, WARD, type TrailEvent } from '../../src/one/m14/trail';

const heard: string[] = [];
/** the kit's room with our rules in it, and the kit's own hands as far as the last bed; there he goes under it and waits. `leaves`: he can't wait */
const room = (leaves: boolean): Room => ({ ...rooms[0], begin: (place, hero) => { heard.length = 0; return Object.assign(new Trail(hero, place, { on: (e: TrailEvent) => heard.push(e.type) }), { goal: '', said: [] }) as unknown as Game; }, bot(g: Game, hero: Carrier, how: string) {
  const trail = g as unknown as Trail, own = rooms[0].bot(g, hero, how);
  return { ...own, think(look: { yaw: number }) {
    const taken = trail.hush.watches.filter((w) => w !== trail.man).every((w) => !w.up); if (how === 'runs' || !taken || trail.hush.held) { own.think(look as never); return; }
    const { pad } = own, h = hero.pos, to = (x: number, z: number): number => pad.to(h, x, z, look as never); pad.release('sprint'); pad.move.x = pad.move.y = 0;
    if (leaves && trail.hound.st === 'stands') { to(0, h.z); return; } if (trail.there && Math.abs(h.z - WARD.last.z) < 0.3) return;
    const edge = WARD.glass.z + WARD.glass.hz, left = HUSH.every - trail.hush.t; if (h.z > edge && h.z < edge + 0.3 && (left > 0.24 || left < 0.12)) return;
    to(Math.abs(h.z - WARD.last.z) < 2 ? WARD.last.x : -2.6, WARD.last.z);
  } };
} });
const trailOf = (g: Game): Trail => g as unknown as Trail;

describe('the ward', () => {
  it('has drops all the way from the sill to the last bed, near enough to go from one to the next', () => {
    for (let i = 1; i < DROPS.length; i++) expect(Math.hypot(DROPS[i].x - DROPS[i - 1].x, DROPS[i].z - DROPS[i - 1].z)).toBeLessThan(1.3);
    expect(DROPS.some((d) => Math.hypot(d.x - WARD.drop.x, d.z - WARD.drop.z) < 0.7)).toBe(true);
  });
  it('lets him through who does everything on the click, and the hound stands for three breaths', async () => {
    const { game } = await play(room(false), { how: 'well', secs: 150 }), t = trailOf(game); expect(heard.filter((e) => !['noise', 'click'].includes(e))).toEqual(['taken', 'laid', 'taken', 'laid', 'hound', 'slipper', 'stands', 'leaves']); expect(t.ended).toBe('done'); expect(t.slipper).toBe(1);
  }, 60_000);
  it('finds whoever comes out while the hound is there, and whoever runs', async () => {
    const a = await play(room(true), { how: 'well', secs: 150 }); expect(heard).toContain('stands'); expect(trailOf(a.game).ended).toBe('failed');
    const b = await play(room(false), { how: 'runs', secs: 60 }); expect(trailOf(b.game).ended).toBe('failed');
  }, 60_000);
});
