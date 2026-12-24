// A walking grid felt in pieces is the same grid, and one that somebody asks before it is done answers at once (src/foes/nav.ts)
import { expect, it, vi } from 'vitest';
import { Physics } from '../../src/core/physics';
import { GridNav, LateNav } from '../../src/foes/nav';
import { floorMaking, floorRound } from '../../src/zone/floor';

const BOX = { min: { x: -5, y: -0.5, z: -5 }, max: { x: 5, y: 3, z: 5 } };
async function yard(): Promise<Physics> { const p = await Physics.create(); p.addStatic([{ x: 0, y: -0.5, z: 0, hx: 6, hy: 0.5, hz: 6 }, { x: 1, y: 1, z: 0, hx: 0.3, hy: 1, hz: 3 }, { x: -3, y: 0.6, z: 3, hx: 1, hy: 0.6, hz: 1 }]); p.step(); return p; }
const FROM = { x: -4, y: 0, z: 0 }, TO = { x: 4, y: 0, z: 0 };

it('feels the same floor in pieces as in one go', async () => {
  const p = await yard(), whole = new GridNav(p, BOX), work = GridNav.making(p, BOX); let steps = 0, is = work.next(); while (!is.done) { steps++; is = work.next(); }
  expect(steps).toBeGreaterThan(20); expect(is.value.pos).toEqual(whole.pos); expect(whole.pos.length).toBeGreaterThan(300); const way = whole.path(FROM, TO); expect(way!.length).toBeGreaterThan(1); expect(is.value.path(FROM, TO)).toEqual(way);
});
it('answers at once when somebody asks before it is done', async () => {
  const p = await yard(), whole = new GridNav(p, BOX), late = new LateNav(p, BOX); expect(late.path(FROM, TO)).toEqual(whole.path(FROM, TO)); expect(late.nearest(TO, 1)).toEqual(whole.nearest(TO, 1)); expect(late.lineClear(FROM, TO)).toBe(false);
});
it('says that there is no floor in pieces too', async () => {
  const p = await yard(), at = { x: 40, y: 0, z: 0 }; expect(floorRound(p, at)).toBeNull(); expect(floorMaking(p, at).next()).toEqual({ done: true, value: null });
});
it('says when it is felt to the end, so that nobody is put down on it before', async () => {
  const pictures: (() => void)[] = []; vi.stubGlobal('document', { documentElement: { dataset: { shown: 'yes' } } }); vi.stubGlobal('requestAnimationFrame', (f: () => void) => pictures.push(f));
  try {
    const p = await yard(), late = new LateNav(p, BOX); expect(late.ready).toBe(false); for (let i = 0; i < 400 && !late.ready; i++) { for (const f of pictures.splice(0)) f(); await new Promise((r) => { setImmediate(r); }); }
    expect(late.ready).toBe(true);
  } finally { vi.unstubAllGlobals(); }
});
