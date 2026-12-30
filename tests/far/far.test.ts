// The far city: which cells show from where, and what the page draws of it (B8d).
import { describe, expect, it } from 'vitest';
import { Physics, type BoxCol } from '../../src/core/physics';
import { cellOf, type CellId } from '../../src/core/space';
import { bakeSeen, missed } from '../../src/far/bake';
import { FarView, showsFar } from '../../src/far/far';
import { cellIndex, HALF, PLACE, placeOf, PLACES, Seen } from '../../src/far/seen';
import { M } from '../../src/metrics';
import { Cells } from '../../src/page/cells';
import { box } from '../bot';

async function stand(solids: BoxCol[]): Promise<{ phys: Physics; cells: Cells; boxes: [CellId, readonly BoxCol[]][] }> {
  const cells = new Cells({ geo: { solids: solids.map((s) => ({ ...s, tone: 'wall' as const })), anchors: [], updrafts: [], labels: [], spawn: { x: 0, y: 0, z: 0 } } }), phys = await Physics.create();
  for (const id of cells.ids) phys.addCell(id, cells.solid(id)); phys.refreshQueries(); return { phys, cells, boxes: cells.ids.map((id) => [id, cells.solid(id).boxes]) };
}
const eye = { x: 16, y: 80, z: 16 }, behind = { x: 16, y: 80, z: -200 }, tower = box(16, 80, -200, 8, 40, 8);
/** a wall the whole city wide between the eye and a tower, with a slit `wide` in it */
const wall = (wide: number): BoxCol[] => [tower, ...(wide ? [box(16 - 128 - wide / 2, 256, -100, 128, 256, 1), box(16 + 128 + wide / 2, 256, -100, 128, 256, 1)] : [box(0, 256, -100, 256, 256, 1)])];

describe('what shows from where', () => {
  it('a tower behind a wall does not; through a slit a metre wide it does', async () => {
    for (const [wide, shows] of [[0, false], [1, true]] as const) { const { phys, boxes } = await stand(wall(wide)), p = placeOf(eye), s = bakeSeen(phys, boxes, { from: p, to: p + 1 }); expect(s.has(p, cellIndex(cellOf(behind.x, behind.y, behind.z))), `slit of ${wide} m`).toBe(shows); expect(s.count(p)).toBeGreaterThan(10); }
  });
  it('even rays alone go past that slit, and the check says that something is missing', async () => {
    const { phys, boxes } = await stand(wall(1)), p = placeOf(eye), good = bakeSeen(phys, boxes, { from: p, to: p + 1 }), bad = bakeSeen(phys, boxes, { from: p, to: p + 1, rays: 20, aimed: 0 });
    expect(missed(phys, good, [eye]).share).toBeLessThan(.0005); expect(missed(phys, bad, [eye]).share).toBeGreaterThan(.0005);
    expect(missed(phys, Seen.empty(), [eye]).share).toBeGreaterThan(.2);
  });
});

describe('what is drawn of it', () => {
  const ids: CellId[] = []; for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) ids.push(`${i},1,${k}`);
  const view = (seen: Seen | null = null) => { const log: string[] = [], on = new Set<string>(), v = new FarView<number>({ ids, make: () => 1 }, { add: (id) => { log.push(`+${id}`); on.add(id); }, remove: (id) => { log.push(`-${id}`); on.delete(id); }, show: (id, s) => { if (s) on.add(id); else on.delete(id); } }, seen); return { v, log, on }; };
  const here = { x: -HALF + 8, y: 70, z: -HALF + 8 }, there = { x: HALF - 8, y: 70, z: HALF - 8 };
  it('two cells a frame, the nearest first, and only those on the list', () => {
    const s = Seen.empty(), p = placeOf(here); for (const id of ['1,1,1', '0,1,3', '7,1,7'] as CellId[]) s.mark(p, cellIndex(id)); const { v, log, on } = view(s);
    v.look(here); expect(log).toEqual(['+1,1,1', '+0,1,3']); v.look(here); v.look(here); expect([...on].sort()).toEqual(['0,1,3', '1,1,1', '7,1,7']); expect(v.counts.missing).toBe(0);
  });
  it('keeps the skyline intact while replacing a district in the joined city mesh', () => {
    // Slots have to be reserved in file order. Later, the near cell can
    // wait for its replacement while the two visible neighbours go first.
    const order: CellId[] = ['3,1,3', '2,1,2', '1,1,1', '0,1,0'];
    const on = new Set<CellId>(), made: CellId[] = [], removed: CellId[] = [];
    const v = new FarView({ ids: order, all: true, make: (id) => { made.push(id); return 1; } }, {
      add: (id) => { on.add(id); }, remove: (id) => { removed.push(id); on.delete(id); },
      show: (id, yes) => { if (yes) on.add(id); else on.delete(id); },
    });
    v.isNear('0,1,0', true);
    v.look(here); v.look(here);
    expect(made).toEqual(order);
    for (const id of order) { v.again(id, true); v.again(id, true); }
    expect(v.counts.missing).toBe(4);
    expect(on.size).toBe(3);
    v.look(here);
    expect(made.slice(4)).toEqual(['1,1,1', '2,1,2']);
    expect(v.counts.missing).toBe(2);
    expect(on.size).toBe(3);
    v.look(here);
    expect(v.counts.missing).toBe(0);
    expect(on.has('0,1,0')).toBe(false);
    expect(removed).toEqual([]);
    v.isNear('0,1,0', false);
    expect(on.size).toBe(4);
    v.look(here);
    expect(made).toHaveLength(8);
    // A demolition, in contrast, must hide the old building immediately.
    v.again('1,1,1', true); v.again('1,1,1');
    expect(on.has('1,1,1')).toBe(false);
    expect(v.counts.missing).toBe(1);
    v.look(here);
    expect(made).toHaveLength(9);
    expect(v.counts.missing).toBe(0);
  });
  it('a far cell gives way to the real one and comes back, with no frame between', () => { const { v, on } = view(); for (let n = 0; n < 40; n++) v.look(here); expect(on.size).toBe(64); v.isNear('3,1,3', true); expect(on.has('3,1,3')).toBe(false); v.isNear('3,1,3', false); expect(on.has('3,1,3')).toBe(true); });
  it('what nobody sees any more is kept for a while and then goes', () => {
    const s = Seen.empty(); for (const id of ids) s.mark(placeOf(here), cellIndex(id)); s.mark(placeOf(there), cellIndex('7,1,7')); const { v, on } = view(s); for (let n = 0; n < 40; n++) v.look(here); v.look(there); expect([...on]).toEqual(['7,1,7']); expect(v.counts.made).toBe(64); v.look(here); expect(on.size).toBe(64);
  });
  it('a house that has fallen opens the view behind it, and not to the side', () => {
    const s = Seen.empty(); s.mark(placeOf(here), cellIndex('1,1,1')); const { v, on } = view(s); for (let n = 0; n < 5; n++) v.look(here); expect(on.size).toBe(1);
    v.gap({ x: here.x + 60, y: 60, z: here.z - 5 }, { x: here.x + 80, y: 90, z: here.z + 5 }); for (let n = 0; n < 40; n++) v.look(here); expect(on.has('6,1,0')).toBe(true); expect(on.has('0,1,6')).toBe(false);
  });
  it('rails are left out, walls and decks are not', () => { expect(showsFar(box(0, 0, 0, .05, .5, 4))).toBe(true); expect(showsFar(box(0, 0, 0, .05, .05, 4))).toBe(false); expect(showsFar(box(0, 0, 0, 5, .3, 16))).toBe(true); });
  it('places and cells cover the same cube', () => { expect(PLACES * PLACE).toBe(8 * M.cellSize); expect(placeOf(there)).toBeLessThan(PLACES ** 3); });
});
