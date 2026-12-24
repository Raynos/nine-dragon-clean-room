// Cell streaming with a fake city and loads as slow as asked, on the game's own clock: the real hero dives,
// glides, turns back and rides, and must never move in a cell that is not there.
import { describe, expect, it } from 'vitest';
import type { Vec } from '../src/core/hook';
import { Physics, type BoxCol } from '../src/core/physics';
import { Place, type CellData } from '../src/core/place';
import { Rescue } from '../src/core/rescue';
import { boxesByCell, CELLS, cellMid, cellOf, cellsNear, CUBE_HALF, type CellId } from '../src/core/space';
import { CellStream, type CellMeshes, type CellSource } from '../src/core/stream';
import { M } from '../src/metrics';
import { Bot, box } from './bot';

const FLOOR = 4, SHAFT = 20, TOP = 470;
/** A city with something in every cell: storeys of slabs and walls, cut by a shaft 40 m wide from top to bottom, and a bridge of open air. */
class FakeCity implements CellSource {
  time = 0;
  asked = 0; calledOff = 0; most = 0;
  private open: { at: number; go: () => void }[] = [];
  private static tower: Map<CellId, BoxCol[]> | null = null;
  /** `secs`: how long a cell takes; `fail`: this load (by number) goes wrong */
  constructor(private secs: (id: CellId, n: number) => number, private fail: (n: number) => boolean = () => false) {}

  has(): boolean { return true; }
  load(id: CellId, stop: AbortSignal): Promise<CellData> {
    const n = this.asked++;
    return new Promise((done, bad) => {
      const job = { at: this.time + this.secs(id, n), go: () => (this.fail(n) ? bad(new Error('worker died')) : done({ boxes: FakeCity.cell(id), anchors: [{ id: `a${id}`, ...cellMid(id), land: cellMid(id) }], updrafts: [] })) };
      this.open.push(job);
      this.most = Math.max(this.most, this.open.length);
      stop.addEventListener('abort', () => { const i = this.open.indexOf(job); if (i >= 0) { this.open.splice(i, 1); this.calledOff++; } });
    });
  }
  tick(): void {
    this.time += M.tick;
    for (const j of this.open.filter((o) => o.at <= this.time)) { this.open.splice(this.open.indexOf(j), 1); j.go(); }
  }
  static cell(id: CellId): BoxCol[] { return (FakeCity.tower ??= FakeCity.build()).get(id) ?? []; }
  private static build(): Map<CellId, BoxCol[]> {
    const all: BoxCol[] = [box(0, FLOOR - 1, 0, CUBE_HALF, 1, CUBE_HALF)], side = (CUBE_HALF - SHAFT) / 2, mid = SHAFT + side;
    for (let y = FLOOR + 10; y <= TOP; y += 10) {
      all.push(box(mid, y - 0.25, 0, side, 0.25, CUBE_HALF), box(-mid, y - 0.25, 0, side, 0.25, CUBE_HALF), box(0, y - 0.25, mid, SHAFT, 0.25, side), box(0, y - 0.25, -mid, SHAFT, 0.25, side));
      // posts, so that a cell holds some hundreds of boxes
      for (let x = -240; x <= 240; x += 16) for (let z = -240; z <= 240; z += 16) if (Math.max(Math.abs(x), Math.abs(z)) > SHAFT + 2) all.push(box(x, y - 5, z, 0.4, 4.75, 0.4));
    }
    return boxesByCell(all);
  }
}

/** the game's loop round a bot: stream, hold or move, rescue, step */
class Streamed extends Bot {
  stream!: CellStream;
  readonly rescue = new Rescue(this.hero, () => ({ x: 0, y: FLOOR, z: 0 }));
  cures: string[] = [];
  held = 0;
  /** least seconds a cell was in before the hero could touch it */
  lead = Infinity;
  /** ticks a hero moved near a cell that was not there: the thing that must never happen */
  broken = 0;
  private since = new Map<CellId, number>();
  constructor(place: Place, readonly city: FakeCity, at: Vec, meshes: CellMeshes | null = null, parallel = 4) {
    super(place, at);
    this.hero.teleport(at);
    this.stream = new CellStream(place, city, meshes, parallel);
  }
  override tick() {
    if (!this.stream) return; // (Bot warms up before there is a stream)
    const h = this.hero;
    this.stream.tick(h.pos, h.vel);
    if (this.stream.holds(h.pos, h.vel)) this.held++;
    else {
      h.tick(this.pad, this.look);
      const k = this.rescue.tick();
      if (k) this.cures.push(k);
      this.pad.now += M.tick;
      for (const id of cellsNear(h.pos.x, h.pos.y + 0.9, h.pos.z, 0.9)) {
        if (!this.place.phys.hasCell(id)) this.broken++;
        else this.lead = Math.min(this.lead, this.city.time - (this.since.get(id) ?? Infinity));
      }
    }
    this.place.phys.step();
    for (const id of this.place.phys.loadedCells()) if (!this.since.has(id)) this.since.set(id, this.city.time);
    for (const id of [...this.since.keys()]) if (!this.place.phys.hasCell(id)) this.since.delete(id);
    this.n++;
  }
  async go(secs: number, stop?: () => boolean): Promise<boolean> {
    for (let i = Math.round(secs / M.tick); i > 0; i--) {
      this.city.tick();
      await new Promise<void>((r) => { queueMicrotask(() => queueMicrotask(() => queueMicrotask(() => r()))); });
      this.tick();
      if (stop?.()) return true;
    }
    return false;
  }
  /** stand until the first cells are in, and forget that */
  async settle() { await this.go(30, () => this.held === 0 || this.n > 5 && !this.stream.holds(this.hero.pos, this.hero.vel)); await this.go(12); this.held = 0; this.stream.heldFor = 0; this.lead = Infinity; }
}
const city = async (secs: (id: CellId, n: number) => number, at: Vec, o: { fail?: (n: number) => boolean; meshes?: CellMeshes; parallel?: number } = {}) => {
  const b = new Streamed(new Place(await Physics.create()), new FakeCity(secs, o.fail), at, o.meshes ?? null, o.parallel);
  await b.settle();
  return b;
};
/** same numbers every run */
const noise = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

/** off the top floor's edge and head first to the bottom */
async function dive(secs: (id: CellId, n: number) => number, steer: (t: number) => [number, number] = () => [0, 0], parallel = 4) {
  const b = await city(secs, { x: 0, y: TOP, z: SHAFT + 4 }, { parallel });
  b.stick(0, -1);
  await b.go(3, () => b.hero.pos.z < 8);
  b.stick(0, 0); b.pad.tap('dodge');
  let top = 0;
  const t0 = b.n;
  const down = await b.go(60, () => { const [x, z] = steer((b.n - t0) * M.tick); b.stick(x, z); top = Math.max(top, -b.hero.vel.y); return b.hero.st === 'stun'; });
  return { b, down, top, secs: (b.n - t0) * M.tick };
}

describe('the dive, top to bottom', () => {
  it('at the cap, with a second a cell: no stop, never a missing cell, and the floor holds', async () => {
    const { b, down, top } = await dive(() => 1);
    expect(down).toBe(true);
    expect(top).toBeCloseTo(M.topSpeed, 5);
    expect(b.hero.pos.y).toBeCloseTo(FLOOR, 1);
    expect(b).toMatchObject({ held: 0, broken: 0, cures: [] });
    expect(b.lead).toBeGreaterThan(0.5);
  }, 30000);
  it('steering hard, with loads that come in any order', async () => {
    const { b, down } = await dive((_, n) => 0.3 + 1.2 * noise(n), (t) => [Math.sin(t * 2.2), Math.cos(t * 1.3)]);
    expect(down).toBe(true);
    expect(b).toMatchObject({ held: 0, broken: 0, cures: [] });
  }, 30000);
  it('loads far too slow: time stops, and they still never fall through anything', async () => {
    const { b, down } = await dive(() => 6);
    expect(down).toBe(true);
    expect(b.held).toBeGreaterThan(30);
    expect(b).toMatchObject({ broken: 0, cures: [] });
    expect(b.hero.pos.y).toBeCloseTo(FLOOR, 1);
    expect(b.stream.heldFor).toBeCloseTo(b.held * M.tick, 1);
  }, 30000);
  it('how slow a load it stands down the corner of four cells: 1 s each with two at once, 2 s with four, 2.5 s with eight', async () => {
    for (const [parallel, secs] of [[2, 1], [4, 2], [8, 2.5]]) {
      const { b, down } = await dive(() => secs, undefined, parallel);
      expect(down).toBe(true);
      expect(b, `${parallel} at once, ${secs} s each, lead ${b.lead.toFixed(2)} s`).toMatchObject({ held: 0, broken: 0 });
      expect(b.city.most).toBeLessThanOrEqual(parallel);
    }
  }, 30000);
});

describe('everywhere else', () => {
  const START = { x: 100, y: 254, z: 100 };
  it('a teleport across the city waits for the ground, then goes on', async () => {
    const b = await city(() => 0.8, START);
    b.hero.teleport({ x: -180, y: 64.1, z: -180 }); b.stick(1, 0);
    await b.go(0.5); expect(b.hero.pos.x).toBe(-180); // time stands still
    await b.go(3);
    expect(b.held * M.tick).toBeGreaterThan(0.7); expect(b.held * M.tick).toBeLessThan(2);
    expect(b.lead).toBeGreaterThanOrEqual(0); // not even in the tick the cell went in
    expect(b.hero.pos.x).toBeGreaterThan(-175); expect(b.hero.pos.y).toBeCloseTo(64, 1);
    expect(b).toMatchObject({ broken: 0, cures: [] });
  });
  it('a long sprint: cells come and go in step, colliders, anchors and meshes alike, and none is left behind', async () => {
    const seen = new Set<CellId>(); let twice = 0, adds = 0;
    const meshes: CellMeshes = { add: (id) => { adds++; if (seen.has(id)) twice++; seen.add(id); }, remove: (id) => { if (!seen.delete(id)) twice++; } };
    const b = await city(() => 1, { x: -200, y: 254, z: 106 }, { meshes });
    let most = 0;
    b.stick(1, 0); b.pad.tap('dodge');
    await b.go(42, () => { most = Math.max(most, b.stream.loaded); return b.hero.pos.x > 200; });
    expect(b.hero.pos.x).toBeGreaterThan(150);
    expect(b).toMatchObject({ held: 0, broken: 0, cures: [] });
    expect(adds).toBeGreaterThan(45); expect(twice).toBe(0);
    expect(most).toBeLessThan(80); // of 512
    expect([...seen].sort()).toEqual(b.place.phys.loadedCells().sort());
    expect(seen.has(cellOf(-200, 254, 106))).toBe(false);
    expect(b.place.anchors.near({ x: -200, y: 254, z: 106 }, 60)).toEqual([]);
    expect(b.place.anchors.near(b.hero.pos, 60).length).toBeGreaterThan(0);
  }, 30000);
  it('pacing back and forth over a border loads nothing twice', async () => {
    const b = await city(() => 0.5, { x: 122, y: 250, z: 100 });
    for (let i = 0; i < 2; i++) { b.stick(1, 0); await b.go(2); b.stick(-1, 0); await b.go(2); }
    const asked = b.city.asked;
    for (let i = 0; i < 3; i++) { b.stick(1, 0); await b.go(2); b.stick(-1, 0); await b.go(2); }
    expect(b.city.asked).toBe(asked);
    expect(b.held).toBe(0);
  }, 30000);
  it('a load that fails is asked again, and the hero waits for it if they must', async () => {
    const b = await city((_, n) => 0.2, START, { fail: (n) => n % 3 === 0 });
    expect(b.stream.failures).toBeGreaterThan(5);
    b.stick(1, 0); await b.go(6);
    expect(b.hero.pos.x).toBeGreaterThan(120);
    expect(b).toMatchObject({ broken: 0, cures: [] });
  }, 30000);
  it('aboard a train: looks ahead the way they are carried, though they stand still', async () => {
    const place = new Place(await Physics.create()), src = new FakeCity(() => 2), s = new CellStream(place, src);
    const still = { x: 0, y: 0, z: 0 }, p = { x: -200, y: 285, z: 10 };
    let late = 0;
    for (let i = 0; i < 60 * 28; i++) {
      src.tick(); await null; await null; await null; await null;
      if (i > 60 * 10) p.x += M.railSpeed * M.tick;
      s.tick(p, still);
      if (i > 60 * 10 && s.holds(p, still)) late++;
      place.phys.step();
    }
    expect(p.x).toBeGreaterThan(150); expect(late).toBe(0);
    expect(s.wanted(p, { x: M.railSpeed, y: 0, z: 0 }).size).toBeGreaterThan(s.wanted(p, still).size - 1);
  }, 30000);
  it('an answer that comes after its question was called off is not taken', async () => {
    const open: { id: CellId; done: (d: CellData) => void }[] = [], adds: CellId[] = [], nothing = { boxes: [], anchors: [], updrafts: [] };
    const deaf: CellSource = { has: (id) => id === cellOf(0, 254, 0), load: (id) => new Promise((done) => open.push({ id, done })) };
    const place = new Place(await Physics.create()), s = new CellStream(place, deaf, { add: (id) => void adds.push(id), remove: () => {} });
    const here = { x: 10, y: 254, z: 10 }, away = { x: -240, y: 20, z: -240 }, rest = { x: 0, y: 0, z: 0 };
    const tick = async (p: Vec) => { for (let i = 0; i < 4; i++) await null; s.tick(p, rest); for (let i = 0; i < 4; i++) await null; };
    await tick(here); await tick(away); await tick(here);
    expect(open.length).toBe(2);
    open[1].done(nothing); await tick(here); await tick(here);
    expect(adds.length).toBe(1);
    open[0].done(nothing); await tick(here); await tick(here);
    expect(adds.length).toBe(1);
  });
  it('a cell with nothing in it is never waited for', async () => {
    const place = new Place(await Physics.create());
    const s = new CellStream(place, { has: () => false, load: () => { throw new Error('asked'); } });
    s.tick(START, { x: 0, y: -30, z: 0 });
    expect(s.holds(START, { x: 0, y: -30, z: 0 })).toBe(false);
  });
  it('every cell of the cube has its middle in itself', () => {
    for (let i = 0; i < CELLS; i++) for (let j = 0; j < CELLS; j++) { const id: CellId = `${i},${j},${CELLS - 1 - i}`, c = cellMid(id); expect(cellOf(c.x, c.y, c.z)).toBe(id); }
  });
});

it('brings the ground of a spot that is waited for while the game goes on where he stands, and takes nothing from either', async () => {
  const brings = async (keeps: boolean): Promise<{ here: number; there: number; asked: number }> => {
    const city = new FakeCity(() => 0.3), stream = new CellStream(new Place(await Physics.create()), city), him = { x: 0, y: 5, z: 0 }, spot = { x: 190, y: 5, z: 0 }, still = { x: 0, y: 0, z: 0 }; if (keeps) stream.also.add(him).add(spot);
    for (let i = 0; i < 900; i++) { city.tick(); stream.tick(him, still); stream.tick(spot, still); await Promise.resolve(); await Promise.resolve(); await Promise.resolve(); }
    const in_ = (p: Vec): number => { const [a, b] = stream.around(p); return a / b; }; return { here: in_(him), there: in_(spot), asked: city.asked };
  };
  const both = await brings(true), was = await brings(false); expect(both.here).toBe(1); expect(both.there).toBe(1); expect(was.here < 1 || was.there < 1, 'without it they take it from one another').toBe(true); expect(both.asked).toBeLessThan(was.asked / 4);
}, 60_000);
