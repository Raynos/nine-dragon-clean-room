import { expect, it } from 'vitest';
import { AGAIN, BATHES, HANGS, STAYS, Stuck, TRIES, type Hemmed } from '../../src/play/hemmed';

const DT = 1 / 60;
function open() {
  const s = new Stuck(), h: Hemmed = { pos: { x: 0, y: 184, z: 0 }, st: 'move', push: { x: 0, z: 0 }, jumps: 0 };
  /** `way`: degrees he pushes towards, or nothing */
  const goes = (secs: number, way: number | null, calm = true): void => { h.push = way === null ? { x: 0, z: 0 } : { x: Math.sin(way * Math.PI / 180), z: Math.cos(way * Math.PI / 180) }; for (let t = 0; t < secs; t += DT) s.tick(DT, h, calm); };
  goes(DT, null); return { s, h, goes };
}
it('says where the way out is, once he has pushed this way and that for a while and is still there', () => {
  const { s, goes } = open(); goes(TRIES / 2, 0); goes(TRIES / 2 - .5, 90); expect(s.now).toBeNull(); goes(1, 180); expect(s.now).toMatchObject({ way: 'menu', say: 'Stuck? Unstuck is in the menu' });
  goes(STAYS + .1, null); expect(s.now).toBeNull(); goes(TRIES + 1, 0); goes(1, 180); expect(s.now, 'not again at once').toBeNull(); goes(AGAIN - STAYS - TRIES, 90); expect(s.now?.id).toBe('stuck');
});
it('counts a leap as another try', () => { const { s, h, goes } = open(); goes(TRIES - 1, 0); h.jumps++; goes(2, 0); expect(s.now?.id).toBe('stuck'); });
it('is still for whoever walks against one door, stands and looks, or has got away', () => {
  const a = open(); a.goes(30, 0); expect(a.s.now).toBeNull(); const b = open(); b.goes(60, null); expect(b.s.now).toBeNull();
  const c = open(); for (let i = 0; i < 20; i++) { c.goes(2, i * 90); c.h.pos = { ...c.h.pos, x: c.h.pos.x + 2 }; } expect(c.s.now).toBeNull();
});
it('goes as soon as he is away', () => { const { s, h, goes } = open(); goes(TRIES, 0); goes(1, 180); expect(s.now).not.toBeNull(); h.pos = { x: 4, y: 184, z: 0 }; goes(DT, 180); expect(s.now).toBeNull(); });
it('goes when a fight begins, or he hangs somewhere', () => { for (const st of ['hang', 'climb', 'mantle', 'glide'] as const) { const { s, h, goes } = open(); goes(TRIES, 0); goes(1, 180); expect(s.now).not.toBeNull(); h.st = st; goes(DT, 0); expect(s.now, st).toBeNull(); } const { s, goes } = open(); goes(TRIES, 0); goes(1, 180); goes(DT, 180, false); expect(s.now).toBeNull(); });
it('tells whoever stays hanging from an edge how to let go, until he has, and first how to climb up where there is room', () => {
  const { s, h, goes } = open(); h.st = 'hang'; goes(HANGS - .1, 0); expect(s.now).toBeNull(); goes(.2, 0); expect(s.now).toEqual({ id: 'hangs', way: 'dodge', say: 'Let go' }); goes(30, null); expect(s.now?.id).toBe('hangs'); h.st = 'move'; goes(DT, 0); expect(s.now).toBeNull();
  h.st = 'hang'; h.lip = { stand: {} }; goes(HANGS + .1, null); expect(s.now).toEqual({ id: 'hangs', way: 'jump', say: 'Climb up', or: { way: 'dodge', say: 'Let go' } }); h.lip = { stand: null }; goes(DT, null); expect(s.now, 'along the edge to where there is none').toMatchObject({ way: 'dodge' });
});
it('says so in a fight, at once if he strikes there, and never in a scene or a talk', () => {
  const at = (own: boolean, strikes: boolean, secs: number) => { const { s, h } = open(); h.st = 'hang'; h.lip = { stand: {} }; for (let t = 0; t < secs; t += DT) s.tick(DT, h, false, true, own, strikes && t < DT); return s.now?.id ?? null; };
  expect(at(true, false, HANGS - .1)).toBeNull(); expect(at(true, false, HANGS + .1)).toBe('hangs'); expect(at(true, true, DT / 2)).toBe('hangs'); expect(at(true, true, 1), 'and it stays').toBe('hangs'); expect(at(false, true, 9)).toBeNull();
});
it('says nothing of the menu where it has no such line', () => { const s = new Stuck(), h: Hemmed = { pos: { x: 0, y: 0, z: 0 }, st: 'move', push: { x: 0, z: 1 }, jumps: 0 }; for (let i = 0; i < 1800; i++) { h.push = { x: 0, z: i % 200 < 100 ? 1 : -1 }; s.tick(DT, h, true, false); } expect(s.now).toBeNull(); });
it('is still in a fight, and on a rope or under the umbrella', () => { const a = open(); a.goes(TRIES, 0, false); a.goes(TRIES, 180, false); expect(a.s.now).toBeNull(); const b = open(); b.h.st = 'glide'; b.goes(TRIES, 0); b.goes(TRIES, 180); expect(b.s.now).toBeNull(); });
it('tells whoever stands in the water under a bank how he gets out: once there is an edge before him, until he is out, in a fight as well', () => {
  const { s, h } = open(); let edge = false; const bathes = (secs: number, wet = true, calm = true): void => { for (let t = 0; t < secs; t += DT) s.tick(DT, h, calm, true, true, false, wet ? () => edge : null); };
  bathes(BATHES + 2); expect(s.now, 'far from every edge').toBeNull(); edge = true; bathes(.3); expect(s.now).toEqual({ id: 'bath', way: 'jump', say: 'Climb out' });
  h.pos = { x: 9, y: 184, z: 0 }; edge = false; bathes(30, true, false); expect(s.now?.id, 'it stays while he is in it').toBe('bath'); bathes(DT, false); expect(s.now).toBeNull();
  edge = true; bathes(BATHES - .1); expect(s.now, 'the next bath').toBeNull(); bathes(.2); expect(s.now?.id).toBe('bath');
});
