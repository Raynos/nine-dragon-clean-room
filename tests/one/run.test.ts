// The runner that plays a mission (src/one/run.ts), with the first one: its real story file, places and beats that only count.
import { describe, expect, it } from 'vitest';
import { M1 } from '../../src/one/m1';
import { Run, type Beat, type Place, type Playing, type RunEvent, type Start, type Starts } from '../../src/one/run';
import type { Shelf } from '../../src/zone/saves';
import { City, Visit } from '../../src/zone/visit';

const HANDS = 'Make her use both hands';
class Desk {
  readonly told: RunEvent[] = []; readonly started: string[] = []; readonly opened: string[] = []; readonly closed: string[] = []; stopped = 0; asked: Start<Place> | null = null; says: 'on' | 'done' | 'lost' = 'on'; left = false; readonly visit: Visit; readonly run: Run; slow = false;
  constructor(readonly shelf: Shelf | null = null, beats: readonly Beat[] = M1, starts: Starts<Place> = {}, places: string[] = ['car', 'market']) {
    this.visit = new Visit(new City(shelf), shelf);
    const start = (id: string) => (c: Start<Place>): Playing => { this.started.push(id); this.asked = c; return { tick: () => { if (this.left) { this.left = false; return 'done'; } const s = this.says; this.says = 'on'; return s; }, stop: () => { this.stopped++; }, ...(/^(c\d|bucket|both-hands|fong)$/.test(id) ? { skip: () => { this.left = true; } } : {}) }; };
    this.run = new Run('m1', beats, { visit: this.visit, starts: { ...Object.fromEntries(beats.map((b) => [b.id, start(b.id)])), ...starts }, places: Object.fromEntries(places.map((p) => [p, async () => { this.opened.push(p); return { stop: () => { this.closed.push(p); } }; }])) }).on((e) => this.told.push(e));
  }
  /** what is still being opened is open */
  async rest(): Promise<void> { for (let i = 0; i < 6; i++) await Promise.resolve(); }
  async begin(at?: string): Promise<this> { this.run.begin(at); await this.rest(); return this; }
  async done(): Promise<void> { this.says = 'done'; this.run.tick(0.1); await this.rest(); }
  async to(id: string): Promise<this> { for (let i = 0; this.run.beat.id !== id && i < 40; i++) await this.done(); expect(this.run.beat.id).toBe(id); return this; }
  of(type: RunEvent['type']) { return this.told.filter((e) => e.type === type); }
}
/** a shelf as the browser has one */
const shelf = (): Shelf => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } } as unknown as Shelf; };

describe('the first mission', () => {
  it('goes from its first beat to its last, once each and in order, and is over in the story too', async () => {
    const d = await new Desk().begin(); for (let i = 0; !d.run.over && i < 40; i++) await d.done();
    expect(d.started).toEqual(M1.map((b) => b.id)); expect(d.visit.quests.done('m1')).toBe(true); expect(d.of('over')).toHaveLength(1); expect(d.stopped).toBe(M1.length); expect(d.visit.quests.flag('stalls-broken')).toBe(true);
  });
  it('shows a goal when the script does, and not when the story file is there already', async () => {
    const d = await new Desk().begin(), seen: Record<string, string | null> = {}; for (let i = 0; !d.run.over && i < 40; i++) { seen[d.run.beat.id] = d.run.goals.now; await d.done(); }
    expect(seen).toMatchObject({ c1: null, bucket: null, hatch: 'Get up to the roof. Zhen will come', three: null, five: null, gap: 'Get the car moving', over: null, ten: null, ho: null, c2: null, 'both-hands': null, fight: HANDS, wreck: 'Stay on your feet', dark: null, fong: null });
  });
  it('never ticks "Make her use both hands": it stands from the fight on until the mission is over, and in the next one again', async () => {
    const d = await (await new Desk().begin()).to('fight'); expect(d.run.goals).toEqual({ standing: [], now: HANDS }); await d.to('wreck'); expect(d.run.goals).toEqual({ standing: [HANDS], now: 'Stay on your feet' }); for (let i = 0; !d.run.over && i < 9; i++) await d.done();
    // (the broken one: it stood on the end screen, beside "Play again")
    expect(d.run.goals).toEqual({ standing: [], now: null }); expect(d.visit.quests.standing().map((l) => l.step.text)).toEqual([HANDS]); expect(d.of('done').map((e) => (e as { step: string }).step)).toEqual(['roof', 'car', 'stand']);
  });
  it('keeps what he has done to a head he has not beaten, over a closed page, for that beat alone and until it is done', async () => {
    const own = shelf(), d = await (await new Desk(own).begin()).to('fight'); expect(d.asked!.left!.get()).toBeNull(); d.asked!.left!.set({ share: 0.4, at: 1200 }); d.visit.keep();
    const e = await new Desk(own).begin(); expect(e.run.beat.id).toBe('fight'); expect(e.asked!.left!.get()).toEqual({ share: 0.4, at: 1200 }); const old = e.asked!; await e.done(); expect(e.asked!.left!.get()).toBeNull(); expect(old.left!.get()).toBeNull(); old.left!.set({ share: 0.2, at: 1 }); expect(old.left!.get()).toBeNull();
  });
  it('begins the same beat again when he has lost it, after a moment, and says how often', async () => {
    const d = await (await new Desk().begin()).to('ten'), n = d.started.length; d.says = 'lost'; d.run.tick(0.1); expect(d.run.phase).toBe('fell'); expect(d.started).toHaveLength(n); for (let i = 0; i < 25; i++) d.run.tick(0.1); await d.rest();
    expect(d.started.slice(n)).toEqual(['ten']); expect(d.asked).toMatchObject({ tries: 1, fresh: true }); d.says = 'lost'; d.run.tick(0.1); for (let i = 0; i < 25; i++) d.run.tick(0.1); expect(d.asked!.tries).toBe(2); await d.done(); expect(d.run.beat.id).toBe('ho'); expect(d.asked).toMatchObject({ tries: 0, fresh: false });
    expect(d.closed).toEqual([]);
  });
  it('comes back where he was: at that beat, or at the one its film grows out of, with the goal as it was', async () => {
    const s = shelf(), a = await (await new Desk(s).begin()).to('ten'); a.visit.keep(); a.visit.city.file.keep(); const b = await new Desk(s).begin(); expect(b.started).toEqual(['ten']); expect(b.asked!.fresh).toBe(true); await b.to('c2'); b.visit.keep(); expect((await new Desk(s).begin()).started).toEqual(['ho']);
    const c = await new Desk(s).begin(); await c.to('wreck'); c.visit.keep(); const e = await new Desk(s).begin(); expect(e.started).toEqual(['wreck']); expect(e.opened).toEqual(['market']); expect(e.run.goals).toEqual({ standing: [HANDS], now: 'Stay on your feet' });
    // a beat that is gone from the list, or lies outside his step: the first one of the step
    const f = new Desk(s); f.visit.file.mine.get((await import('../../src/zone/parts/beat')).default).at.m1 = 'no such'; await f.begin(); expect(f.started).toEqual(['wreck']);
    for (let i = 0; !f.run.over && i < 9; i++) await f.done(); f.visit.keep(); const g = await new Desk(s).begin(); expect(g.run.over).toBe(true); expect(g.started).toEqual([]);
  });
  it('can be played again from the start, and from any beat', async () => {
    const d = await (await new Desk().begin()).to('wreck'); d.run.forget(); expect(d.visit.quests.flag('stalls-broken')).toBe(false); expect(d.visit.quests.standing()).toEqual([]); await d.begin(); expect(d.run.beat.id).toBe('c1');
    for (const { id } of M1) { const e = await new Desk().begin(id); expect(e.started, id).toEqual([id]); for (let i = 0; !e.run.over && i < 40; i++) await e.done(); expect(e.visit.quests.done('m1'), id).toBe(true); }
  });
  it('opens a later one for everybody, with the ones before it counted as done, and those can still be played', async () => {
    const s = shelf(), visit = new Visit(new City(s), s), { quests } = visit, runs = (id: string): Run => { const steps = quests.book.get(id)!.steps.map((x) => x.id); return new Run(id, steps.map((x) => ({ id: x, place: 'here', step: x })), { visit, places: { here: async () => ({ stop() {} }) }, starts: Object.fromEntries(steps.map((x) => [x, () => ({ tick: () => 'done' as const, stop() {} })])) }); };
    const rest = async (r: Run): Promise<void> => { for (let i = 0; i < 40 && !r.over; i++) { for (let k = 0; k < 6; k++) await Promise.resolve(); r.tick(0.1); } }, one = runs('m1'); one.begin(); for (let k = 0; k < 6; k++) await Promise.resolve(); one.tick(0.1); expect(quests.past('m1', 'roof')).toBe(true); one.stop();
    const four = runs('m4'); four.begin(); expect(four.beat.id).toBe('glide'); for (const id of ['m1', 'm2', 'm3']) expect(quests.done(id), id).toBe(true); expect(quests.standing()).toHaveLength(1); await rest(four); expect(four.over).toBe(true); expect(quests.on('m5')).toBe(true);
    // (he is in mission 1 where he left it, in mission 2 at its start, and mission 4 stays over)
    const again = runs('m1'); again.begin(); expect(again.beat.id).toBe('three'); await rest(again); expect(quests.done('m1')).toBe(true); const two = runs('m2'); two.begin(); expect(two.beat.id).toBe('climb'); const over = runs('m4'); over.begin(); expect(over.over).toBe(true);
    const late = new Desk(); expect(() => { late.run.begin('hatch'); }).not.toThrow(); expect(late.visit.quests.done('m1')).toBe(false);
  });
  it('gets every step of missions 1 to 6 into the story: ridden, beaten, looked at and counted ones too', async () => {
    for (const id of ['m1', 'm2', 'm3', 'm4', 'm5', 'm6']) {
      const visit = new Visit(new City(null), null), { quests } = visit, steps = quests.book.get(id)!.steps.map((x) => x.id), errors: string[] = [], r = new Run(id, steps.map((x) => ({ id: x, place: 'here', step: x })), { visit, places: { here: async () => ({ stop() {} }) }, starts: Object.fromEntries(steps.map((x) => [x, () => ({ tick: () => 'done' as const, stop() {} })])) });
      r.begin(); for (let i = 0; i < 40 && !r.over; i++) { for (let k = 0; k < 6; k++) await Promise.resolve(); try { r.tick(0.1); } catch (e) { errors.push(String(e)); break; } } expect(errors, id).toEqual([]); expect(quests.done(id), id).toBe(true);
    }
  });
  it('forgets what he chose in it, and nothing he chose elsewhere', async () => {
    const d = await new Desk().begin(), { chose } = d.visit.file.mine.get((await import('../../src/zone/parts/story')).default); Object.assign(chose, { 'm1.stair': 'clear', 'm12.stair': 'clear', 'm6.cart': 'cut' });
    d.run.forget(); expect(d.visit.quests.chose('m1', 'stair')).toBeNull(); expect(chose).toEqual({ 'm12.stair': 'clear', 'm6.cart': 'cut' });
  });
  it('leaves a film or a talk when he has had enough, with the line for that, and never a fight', async () => {
    const d = await (await new Desk().begin()).to('bucket'); expect(d.run.skip()).toBe(true); d.run.tick(0.1); expect(d.of('after')).toEqual([{ type: 'after', text: 'Get up to the roof. Zhen will come.' }]); expect(d.run.beat.id).toBe('hatch'); await d.to('ten'); expect(d.run.skip()).toBe(false); expect(d.of('after')).toHaveLength(1);
  });
  it('opens the market in the first talk, before anybody fights, and closes the car only when the market stands', async () => {
    const d = await new Desk().begin(); expect(d.opened).toEqual(['car']); await d.to('bucket'); expect(d.opened).toEqual(['car', 'market']); await d.to('c3'); expect(d.opened, 'and it stayed').toEqual(['car', 'market']); expect(d.asked!.other('market')).not.toBeNull(); expect(d.closed).toEqual([]); const n = d.told.length;
    // (whoever comes back later than that has it opened too)
    const e = await new Desk().begin('fight'); expect(e.opened).toEqual(['car', 'market']);
    d.says = 'done'; d.run.tick(0.1); expect(d.run.beat.id, 'in the same tick').toBe('wreck'); expect(d.run.phase).toBe('on'); expect(d.closed).toEqual(['car']); expect(d.told.slice(n).some((e) => e.type === 'opens')).toBe(false); expect(d.opened).toEqual(['car', 'market']);
  });
});

describe('what goes wrong', () => {
  it('is said when the page opens: a step without a beat, a beat nobody starts, a place nobody opens', () => {
    expect(() => new Desk(null, M1.filter((b) => b.id !== 'gap'))).toThrow(/steps/); expect(() => new Desk(null, M1, { ten: undefined as never })).toThrow(/nobody starts ten/); expect(() => new Desk(null, M1, {}, ['car'])).toThrow(/nobody opens market/); expect(() => new Desk(null, M1.map((b) => (b.id === 'c2' ? { ...b, back: 'fong' } : b)))).toThrow(/not before it/);
  });
  it('and a beat that cannot start says which, and stops there', async () => {
    const d = await new Desk(null, M1, { bucket: async () => { throw new Error('no voices'); } }).begin(); await d.done(); expect(d.run.phase).toBe('broken'); expect(d.of('broken')[0]).toMatchObject({ id: 'bucket', error: { message: 'no voices' } }); d.run.tick(1); expect(d.run.beat.id).toBe('bucket');
  });
  it('one that starts late, after the page has gone, is stopped', async () => {
    let let_: (p: Playing) => void = () => {}, stopped = 0; const d = new Desk(null, M1, { c1: () => new Promise<Playing>((r) => { let_ = r; }) }); await d.begin(); expect(d.run.phase).toBe('opens'); d.run.stop(); let_({ tick: () => 'on', stop: () => { stopped++; } }); await d.rest(); expect(stopped).toBe(1); expect(d.closed).toEqual(['car']);
  });
});
