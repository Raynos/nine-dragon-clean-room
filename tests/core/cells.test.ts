// B8a: cells come in a few solids at a time, a building has a body of its own, everything is given back behind him, and the
// place he fell from is still there when he lands. On the engine study's test towers (src/page/grounds/blocks.ts).
import { beforeAll, describe, expect, it } from 'vitest';
import type { Vec } from '../../src/core/hook';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { cellMid, cellOf, type CellId } from '../../src/core/space';
import { CellStream } from '../../src/core/stream';
import { M } from '../../src/metrics';
import { Cells } from '../../src/page/cells';
import { grounds } from '../../src/page/grounds/blocks';
import type { Built } from '../../src/page/ground';
import { Bot } from '../bot';

let built: Built, cells: Cells;
beforeAll(async () => { built = await grounds[0].make(); cells = new Cells(built); });
const turn = () => new Promise<void>((r) => { setImmediate(r); });

async function world() {
  const place = new Place(await Physics.create()), meshes = new Set<CellId>();
  const stream = new CellStream(place, { has: (id) => cells.has(id), load: async (id) => cells.solid(id) }, { add: (id) => { meshes.add(id); }, remove: (id) => { meshes.delete(id); } });
  const tick = async (p: Vec, v: Vec = { x: 0, y: 0, z: 0 }, off = false) => { stream.tick(p, v, { grounded: !off }); const held = stream.holds(p, v); await turn(); return held; };
  return { place, phys: place.phys, meshes, stream, tick };
}

describe('cells that come and go', () => {
  it('a building has one body in each cell, and goes out of all of them at once', async () => {
    const phys = await Physics.create(), at = cellOf(16, 30, 16), over = cellOf(16, 70, 16);
    for (const id of [at, over]) phys.addCell(id, cells.solid(id));
    const owners = new Set(cells.solid(at).boxes.map((b) => b.of ?? '')), more = new Set(cells.solid(over).boxes.map((b) => b.of ?? ''));
    expect(owners.size).toBeGreaterThan(3); expect(phys.counts.bodies).toBe(owners.size + new Set([...more, '']).size);
    const mine = [...owners].find((o) => o && more.has(o))!, n = phys.counts.solids, of = [at, over].reduce((s, id) => s + cells.solid(id).boxes.filter((b) => b.of === mine).length, 0);
    phys.removeBuilding(mine); expect(of).toBeGreaterThan(20); expect(phys.counts.solids).toBe(n - of);
  });

  it('gives everything back: ten trips across the test towers and home again leave what was there after the first', async () => {
    const { phys, meshes, stream, tick } = await world(), home: Vec = { x: 0, y: 0, z: 0 }, seen: { solids: number; bodies: number; meshes: number }[] = [];
    let most = 0;
    for (let trip = 0; trip < 10; trip++) {
      // (run along at the greatest speed there is, right across and back)
      for (const way of [1, -1]) for (let x = 0; x < 200; x += M.topSpeed * M.tick * 4) { const p = { ...home, x: way > 0 ? x : 200 - x }; await tick(p, { x: way * M.topSpeed, y: 0, z: 0 }); phys.world.step(); most = Math.max(most, phys.counts.solids); }
      for (let i = 0; i < 400; i++) await tick(home);
      expect(phys.counts.leaving).toBe(0); seen.push({ solids: phys.counts.solids, bodies: phys.counts.bodies, meshes: meshes.size });
    }
    for (const s of seen) { expect(s.meshes).toBe(stream.loaded); expect(s.solids).toBe(seen[1].solids); expect(s.bodies).toBe(seen[1].bodies); }
    // and far less than all of it was ever in
    expect(most).toBeLessThan(cells.ids.reduce((n, id) => n + cells.solid(id).boxes.length, 0) / 3);
  });

  it('puts in a few solids a tick, and all at once only what he would touch within half a second', async () => {
    const { phys, tick, stream } = await world(), home: Vec = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 600; i++) await tick(home);
    expect(stream.loaded).toBeGreaterThan(8);
    let worst = 0, was = phys.counts.solids, in_ = 0;
    for (let x = 0; x < 230; x += 8 * M.tick) { await tick({ ...home, x }, { x: 8, y: 0, z: 0 }); const n = phys.counts.solids; worst = Math.max(worst, n - was); in_ += Math.max(0, n - was); was = n; }
    expect(in_).toBeGreaterThan(2000); expect(worst).toBeLessThanOrEqual(200); expect(stream.heldFor).toBeLessThan(0.1);
  });

  it('a cell called off half way leaves nothing behind', async () => {
    const phys = await Physics.create(), id = cellOf(16, 30, 16), work = phys.addingCell(id, cells.solid(id), 10);
    work.next(); work.next(); expect(phys.hasCell(id)).toBe(false); expect(phys.counts.solids).toBe(20);
    phys.removeCell(id, true); while (phys.counts.leaving) phys.sweep(7); expect(phys.counts.solids).toBe(0);
    for (const _ of work); expect(phys.hasCell(id)).toBe(false); expect(phys.counts.solids).toBe(0);
    phys.addCell(id, cells.solid(id)); expect(phys.hasCell(id)).toBe(true);
  });
});

describe('a long fall', () => {
  /** he steps off the deck at 450 m; `tells`: the stream is told that he is in the air. `lies`: he does not get up from it for a second, and the stream is told so or not */
  const fall = async (tells: boolean, lies?: 'told' | 'not told') => {
    const { place, phys, stream } = await world(), from = built.stations.find((s) => s.id === 'top')!.at, spot = cellOf(from.x, from.y - 1, from.z);
    for (let i = 0; i < 600; i++) { stream.tick(from, { x: 0, y: 0, z: 0 }); stream.holds(from, { x: 0, y: 0, z: 0 }); await turn(); phys.step(); }
    const bot = new Bot(place, from, 0); bot.stick(0, 1);
    let feet = 0; const log = { gone: 0, lowest: Infinity, held: 0, fell: 0 };
    for (let i = 0; i < 60 * 40; i++) {
      const h = bot.hero; stream.tick(h.pos, h.vel, tells ? h : undefined);
      if (stream.holds(h.pos, h.vel)) { log.held++; await turn(); phys.step(); continue; }
      bot.tick(); await turn();
      log.lowest = Math.min(log.lowest, h.pos.y); if (!h.grounded && !phys.hasCell(spot)) log.gone++;
      if (h.pos.y < from.y - 5) bot.stick(0, 0);
      feet = h.grounded ? feet + 1 : 0; if (feet > (lies ? 0 : 30) && h.pos.y < from.y - 20) break; // (who dies, dies as he lands)
    }
    log.fell = from.y - bot.hero.pos.y; const last = bot.hero.pos;
    const still = async (at: Vec, dead: boolean) => { for (let i = 0; i < 60; i++) { stream.tick(at, { x: 0, y: 0, z: 0 }, { grounded: true, dead }); await turn(); phys.step(); } };
    if (lies) { await still(last, lies === 'told'); const kept = phys.hasCell(spot); return { ...log, kept, after: kept, deep: 0 }; }
    await still(last, false);
    const after = phys.hasCell(spot); return { ...log, kept: after, after, deep: cellMid(spot).y };
  };
  it('the place he fell from stays in until he lands, and goes when he has', async () => {
    const f = await fall(true); expect(f.fell).toBeGreaterThan(180); expect(f.gone).toBe(0); expect(f.after).toBe(false); expect(f.held).toBeLessThan(3);
  });
  it('and while he lies dead below, until he is put back on it', async () => { expect((await fall(true, 'told')).kept).toBe(true); expect((await fall(true, 'not told')).kept).toBe(false); });
  it('(and without being told so it was gone half way)', async () => { const f = await fall(false); expect(f.gone).toBeGreaterThan(30); });
});
