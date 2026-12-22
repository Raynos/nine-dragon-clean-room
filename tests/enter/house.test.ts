// Row R3: walking into a home, and taking what is not his. He is a point that walks here; the page has the body (pages/home).
import { describe, expect, it } from 'vitest';
import { NET, PLACES, plotOf } from './lane';
import { answerOf, faults, G, HOMES, owed, temperOf, type Answer, type Flat, type Home } from '../../src/enter/homes';
import { blocked, into, out, route } from '../../src/enter/folk';
import { House, type Happened, type Him } from '../../src/enter/house';
import { OWN_IDS } from '../../src/foes/kinds';
import { Shape } from '../../src/look/parts/shape';
import { dressRoom } from '../../src/look/things/room';
import { M } from '../../src/metrics';
import { THINGS } from '../../src/plan/rooms/things';
import { things } from '../../src/plan/rooms/sheet';
import { Days } from '../../src/residents/day';
import { Ways } from '../../src/residents/ways';
import { Clock, DAY } from '../../src/zone/clock';
import { PARTS } from '../../src/zone/all-parts';
import neighbours, { stranger, type Neighbours } from '../../src/zone/parts/neighbours';
import person from '../../src/zone/parts/person';
import { HeroFile } from '../../src/zone/saves';

const days = new Days(new Ways(NET), PLACES), T = M.tick;
/** him, walking about in one home at an hour of the first full day */
class Visit {
  readonly heard: (Happened & { at: number })[] = []; readonly clock: Clock; readonly house: House; readonly purse = { coins: 0 }; readonly kept: Neighbours; t = 0;
  him: Him; down = false; private fresh = false;
  constructor(readonly id: string, hour: number, kept: Neighbours = {}, o: { time?: number; home?: Home } = {}) {
    const time = { t: 0, seed: 7 }, p = plotOf(id); this.clock = new Clock(time); time.t = (o.time ?? 0) || this.clock.until(hour); this.kept = kept;
    this.house = new House(id, { days, clock: this.clock, neighbours: kept, purse: this.purse, frame: p.frame, sheet: p.small.sheet, home: o.home }); this.house.on((h) => this.heard.push({ ...h, at: this.t }));
    this.him = { pos: this.house.door, speed: 0, moves: false, hands: { held: () => this.down, hit: () => { const f = this.fresh; this.fresh = false; return f; } } }; this.tick();
  }
  tick(): void { this.clock.tick(T); this.house.tick(T, this.him); this.t += T; }
  wait(secs: number): this { for (let i = 0; i < secs / T; i++) { this.him.speed = 0; this.him.moves = false; this.tick(); } return this; }
  until(is: () => boolean, most = 30): number { const from = this.t; while (!is()) { if (this.t - from > most) throw new Error(`not within ${most} s`); this.wait(T); } return this.t - from; }
  get at(): Flat { return into(plotOf(this.id).frame, this.him.pos); }
  walk(to: Flat, pace: number = M.walkSpeed): this {
    for (let i = 0; i < 3000; i++) { const [x, z] = this.at, d = Math.hypot(to[0] - x, to[1] - z), s = Math.min(d, pace * T); if (d < 0.02) break; this.him.pos = out(plotOf(this.id).frame, x + (to[0] - x) / d * s, z + (to[1] - z) / d * s); this.him.speed = pace; this.him.moves = true; this.tick(); }
    return this;
  }
  /** along the way through the room, to a place in it */
  through(to: Flat, pace?: number): this { for (const p of route(this.house.home.way, this.at, to)) this.walk(p, pace); return this; }
  /** in at the door and a step further: on the threshold he is not in yet */
  enter(pace?: number): this { const [a, b] = this.house.home.way, d = Math.hypot(b[0] - a[0], b[1] - a[1]); this.walk(a, pace).walk([a[0] + (b[0] - a[0]) * 0.4 / d, a[1] + (b[1] - a[1]) * 0.4 / d], pace); expect(this.house.inside, `${this.id}: he is in`).toBe(true); return this; }
  leave(pace?: number): this { this.through(this.house.home.way[0], pace); return this.walk(into(plotOf(this.id).frame, this.house.door), pace); }
  /** the button that is lit, until it is done */
  press(say: string): this {
    this.until(() => this.house.asking?.ask.say === say, 3); const a = this.house.asking!; this.tick();
    if (a.how === 'knock') for (let i = 0; i < a.times; i++) { this.fresh = true; this.wait(0.15); } else { this.down = this.fresh = true; for (let i = 0; i < 90 && !a.done; i++) this.wait(T); this.down = this.fresh = false; }
    expect(a.done, `"${say}" can be pressed`).toBe(true); return this;
  }
  /** walks to a thing of theirs and takes it */
  take(id: string, pace?: number): this { const x = this.house.home.owned.find((o) => o.id === id)!, [a, b] = [x.at[0], x.at[2]], w = this.house.home.way, near = w.flatMap((p, i) => (i ? Array.from({ length: 21 }, (_, k): Flat => [w[i - 1][0] + (p[0] - w[i - 1][0]) * k / 20, w[i - 1][1] + (p[1] - w[i - 1][1]) * k / 20]) : [])).sort((p, q) => Math.hypot(p[0] - a, p[1] - b) - Math.hypot(q[0] - a, q[1] - b))[0]; this.through(near, pace); const [x0, z0] = this.at, d = Math.hypot(a - x0, b - z0), k = Math.max(0, d - 0.6) / d; return this.walk([x0 + (a - x0) * k, z0 + (b - z0) * k], pace).press('Take'); }
  has(type: Happened['type'], more: Record<string, unknown> = {}): (Happened & { at: number }) | undefined { return this.heard.find((h) => h.type === type && Object.entries(more).every(([k, v]) => (h as unknown as Record<string, unknown>)[k] === v)); }
  get words(): string[] { return this.heard.flatMap((h) => (h.type === 'says' ? [h.say.text] : [])); }
  says(on: string): boolean { return this.house.home.says.filter((s) => s.on === on).some((s) => this.words.includes(s.text)); }
}
const EVENING = 20.7;

const far = (a: Flat, b: Flat): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
describe('a fight in the room, in every home', () => {
  for (const id of ['noodle shop', 'umbrella mender', 'dentist', 'radio girl']) for (const hour of [EVENING, 3]) it(`${id} at ${hour === 3 ? 'night' : 'evening'}: they say nothing more, back away or hide, and take it up again after it`, () => {
    const v = new Visit(id, hour).enter(); if (hour === EVENING) v.wait(1); const said = (): number => v.heard.filter((h) => h.type === 'says').length, up = v.house.folk.filter((f) => f.here); expect(up.length).toBeGreaterThan(0);
    v.him.fights = true; v.tick(); expect(v.house.line).toBeNull(); const n = said(), before = up.map((f) => far(f.at, v.at)); v.wait(12); expect(said()).toBe(n); expect(v.house.asking).toBeNull(); expect(v.has('secret')).toBeUndefined(); expect(v.has('guards')).toBeUndefined();
    up.forEach((f, i) => { expect(f.asleep).toBe(false); expect(f.hidden || far(f.at, v.at) >= before[i] - 0.05 || far(f.at, v.at) > 1.5, `${f.owner.name} is ${far(f.at, v.at).toFixed(1)} m off, ${before[i].toFixed(1)} before`).toBe(true); });
    v.him.fights = false; v.wait(12); expect(said() > n || v.house.mood === 'tea' || v.house.mood === 'calm', v.house.mood).toBe(true); v.leave(); v.wait(3); expect(v.house.mood).toBe('calm');
  });
});

describe('the homes, as data', () => {
  it('has words, seats, beds and foes for all that can come up', () => { for (const [id, h] of Object.entries(HOMES)) expect(faults(id, h, OWN_IDS)).toEqual([]); });
  it('sees a home that is not finished', () => {
    const h = HOMES.dentist, bad: Home = { ...h, seat: undefined, says: [...h.says.filter((s) => s.on !== 'theft'), { on: 'enter', who: 'nobody', text: 'Hello.' }], people: h.people.map((p) => ({ ...p, sleep: undefined })) };
    expect(faults('dentist', bad)).toEqual(['dentist: nobody has a word for "theft"', 'dentist: "nobody" does not live here', 'dentist: "Hello." is either spoken or done', 'dentist: dentist needs a place to sleep, exactly if they sleep here', 'dentist: there is no seat to offer him']);
  });
  it('lets them live their day in the lane', () => { const all = Object.values(HOMES).flatMap((h) => h.people.map((p) => ({ id: p.id, seed: p.seed, pace: p.pace, late: 0, day: p.day }))); expect(days.faults(all)).toEqual([]); });
  it('names the room\'s own pieces where the room has them', () => {
    let n = 0; for (const [id, h] of Object.entries(HOMES)) { const { small } = plotOf(id), { takes } = dressRoom(new Shape(), small.sheet, { windows: small.windows, high: small.high, view: small.view }); for (const x of h.owned) if (x.mark) { n++; const t = takes.find((y) => y.mark === x.mark); expect(t, `${id} has ${x.mark}`).toBeTruthy(); expect(Math.hypot(...x.at.map((v, i) => v - t!.at[i])), `${x.id} is where the room has it`).toBeLessThan(0.05); } } expect(n).toBe(2);
  });
  it('has a way to every place that does not lead through the furniture', () => {
    /** how far the way goes through things, more than half a metre from where it ends (m) */
    const through = (id: string, h: Home): number => { const boxes = things(plotOf(id).small.sheet.things, THINGS).all.filter((t) => t.high > 0.5); let n = 0;
      for (const p of h.people) for (const s of [p.work, p.sleep, p.hide]) if (s) { let a = h.way[0]; for (const b of route(h.way, h.way[0], s.at, undefined, s.by)) { for (let k = 0; k <= 20; k++) { const x = a[0] + (b[0] - a[0]) * k / 20, z = a[1] + (b[1] - a[1]) * k / 20; if (Math.hypot(x - s.at[0], z - s.at[1]) > 0.5 && boxes.some((t) => Math.abs(x - t.x) < t.hx && Math.abs(z - t.z) < t.hz)) n++; } a = b; } } return n; };
    for (const [id, h] of Object.entries(HOMES)) expect(through(id, h), id).toBe(0);
    expect(through('noodle shop', { ...HOMES['noodle shop'], way: [[2.2, 4.8], [2.2, 1]] })).toBeGreaterThan(5);
  });
});

describe('all four answers to walking into a home', () => {
  const FOUR: readonly [string, Answer][] = [['umbrella mender', 'out'], ['noodle shop', 'tea'], ['dentist', 'tea'], ['radio girl', 'hide'], ['mah-jong den', 'fight']];
  it('gets each of them, within a second', () => {
    const seen = new Set<Answer>();
    for (const [id, answer] of FOUR) { const v = new Visit(id, EVENING).enter().wait(1.5), from = v.has('enters')!.at; seen.add(answer); expect(v.has('answer', { answer }), id).toBeTruthy(); expect(v.has('says')!.at - from, `${id} speaks`).toBeLessThanOrEqual(1); expect(v.says('enter'), id).toBe(true); }
    expect([...seen].sort()).toEqual(['fight', 'hide', 'out', 'tea']);
  });
  it('is 4 out, 3 tea, 2 hide and 1 fight of ten homes that nobody wrote by hand', () => {
    const n = { out: 0, tea: 0, hide: 0, fight: 0 }; for (let i = 0; i < 10000; i++) n[temperOf(i)]++;
    for (const [k, share] of [['out', 4000], ['tea', 3000], ['hide', 2000], ['fight', 1000]] as const) expect(Math.abs(n[k] - share), k).toBeLessThan(200);
  });
  it('sent out: he goes in time and nothing comes of it; he stays, and after 15 s a guard is fetched, who puts him out', () => {
    const good = new Visit('umbrella mender', EVENING).enter().wait(9); expect(good.says('warn')).toBe(true); good.leave().wait(20); expect(good.says('left')).toBe(true); expect(good.has('guards')).toBeUndefined();
    const v = new Visit('umbrella mender', EVENING).enter(), from = v.has('enters')!.at; v.until(() => !!v.has('guards', { how: 'called' }), 20); expect(v.has('guards')!.at - from).toBeGreaterThan(15); expect(v.has('guards')!.at - from).toBeLessThan(17);
    v.until(() => !!v.has('guards', { how: 'here' }), 16); expect(v.house.all.filter((f) => f.owner.name === 'Guard')).toHaveLength(2); v.until(() => !!v.has('thrownOut'), 6);
    // (put out where they put him: whoever stops in the door has them waiting behind him)
    v.him.pos = (v.has('thrownOut') as Extract<Happened, { type: 'thrownOut' }>).to; v.wait(G.stay + 12); expect(v.has('guards', { how: 'gone' })).toBeTruthy(); expect(v.house.guards).toHaveLength(0); expect(v.house.mood).toBe('calm');
  });
  it('offered something: he sits, drinks, and is the better for it; and a knock turns the mender round', () => {
    const v = new Visit('dentist', EVENING).enter().wait(1).through([2.8, 1.9]).press('Sit'); expect(v.house.seat).not.toBeNull(); v.press('Drink'); expect(v.has('drank', { heals: G.heals })).toBeTruthy(); expect(v.house.memory.cups).toBe(1);
    v.wait(1); v.him.moves = true; v.tick(); expect(v.house.seat).toBeNull(); v.leave(); expect(v.has('guards')).toBeUndefined();
    const m = new Visit('umbrella mender', EVENING).press('Knock').wait(2); expect(m.says('knock')).toBe(true); m.enter().wait(1); expect(m.has('answer', { answer: 'tea' })).toBeTruthy();
  });
  it('hidden from: he stands still, and she comes out and tells him something', () => {
    const v = new Visit('radio girl', EVENING).enter().wait(1); v.until(() => v.house.folk[0].hidden, 4); v.until(() => !!v.has('secret'), 6); expect(v.says('found')).toBe(true); v.wait(6); expect(v.says('secret')).toBe(true); expect(v.has('guards')).toBeUndefined();
    // (the checker's: he ran in out of a fight and lay there, and she told him her secret)
    const hunted = new Visit('radio girl', EVENING).enter().wait(1); hunted.him.fights = true; hunted.wait(20); expect(hunted.has('secret')).toBeUndefined(); expect(hunted.house.folk[0].hidden).toBe(true); expect(hunted.has('guards')).toBeUndefined(); hunted.him.fights = false; hunted.until(() => !!hunted.has('secret'), 12);
    // and a word ends when he is put somewhere else
    const gone = new Visit('radio girl', EVENING).enter(); gone.until(() => !!gone.house.line, 8); gone.him.pos = { x: -40, y: 0, z: 1.6 }; gone.tick(); expect(gone.house.line).toBeNull();
    // whoever walks up and down in there gets nothing but a guard
    const bad = new Visit('radio girl', EVENING).enter(); while (!bad.has('guards') && bad.t < 40) { bad.walk([1.7, 1.2]); bad.walk([1.75, 0.4]); } expect(bad.has('secret')).toBeUndefined(); expect(bad.has('guards')).toBeTruthy();
  });
  it('hides from him wherever he stops, and if he stands in her only way the words do not say that she is gone', () => {
    const GONE = ['She puts a finger to her lips, turns one dial down, and is gone behind the bed.', 'Somebody behind the bed is holding her breath.'];
    // as far in as one walks without a thought: she goes round him
    const v = new Visit('radio girl', EVENING).enter().walk([1.72, 1.65]); v.until(() => v.house.folk[0].hidden, 4); expect(v.says('cornered')).toBe(false); v.until(() => !!v.has('secret'), 6);
    // the way she had before led through him: she stood at her table, and the words said she was behind the bed
    const girl = HOMES['radio girl'], old: Home = { ...girl, people: girl.people.map((p) => ({ ...p, work: { ...p.work, by: undefined } })) }, was = new Visit('radio girl', EVENING, {}, { home: old }).enter().walk([1.72, 1.65]).wait(2.5); expect(was.house.folk[0].hidden).toBe(false);
    const c = new Visit('radio girl', EVENING).enter(3).walk([1.62, 2.28], 3).wait(1); expect(c.says('cornered')).toBe(true); expect(c.house.folk[0].hidden).toBe(false); c.until(() => !!c.has('secret'), 8); expect(c.says('found')).toBe(true); for (const t of GONE) expect(c.words).not.toContain(t); expect(c.has('guards')).toBeUndefined();
  });
  it('lets nobody jump when they get up from where they sat', () => {
    /** the longest way anybody is moved in one tick, from the theft on (m) */
    const jump = (id: string, thing: string): number => { const v = new Visit(id, EVENING).enter().wait(1); let most = 0, was = v.house.folk.map((f) => f.at); const see = v.house.tick.bind(v.house); v.house.tick = (dt, him) => { see(dt, him); v.house.folk.forEach((f, i) => { if (f.here) most = Math.max(most, Math.hypot(f.at[0] - was[i][0], f.at[1] - was[i][1])); }); was = v.house.folk.map((f) => f.at); }; v.take(thing).wait(3); return most; };
    expect(jump('noodle shop', 'tin')).toBeLessThan(0.7); expect(jump('radio girl', 'valves')).toBeLessThan(0.7);
  });
  it('fought: four stand up, he wins, and what is on the table is his for a day', () => {
    const v = new Visit('mah-jong den', EVENING).enter(); v.until(() => !!v.has('fight'), 4); const f = v.has('fight') as Extract<Happened, { type: 'fight' }>; expect(f.foes).toHaveLength(4); expect(v.house.all).toHaveLength(0);
    v.wait(3).house.won(); v.wait(1).take('stakes'); expect(v.purse.coins).toBe(80); expect(owed(v.house.memory)).toBe(0); v.leave().wait(5); expect(v.house.all).toHaveLength(0);
    const later = new Visit('mah-jong den', 0, v.kept, { time: v.clock.now + DAY * 1.02 }).enter().wait(3); expect(later.has('fight')).toBeTruthy(); expect(later.house.things.map((t) => t.id)).toEqual(['ledger']);
    later.house.lost(); later.him.pos = later.house.door; later.wait(1); expect(later.house.all).toHaveLength(4);
  });
});

describe('who is in, by the clock', () => {
  it('finds a room empty while they are out, and nobody hears him take something', () => { const v = new Visit('dentist', 18.8).enter().take('teeth').leave().wait(3); expect(v.has('enters', { empty: true })).toBeTruthy(); expect(v.words).toEqual([]); expect(v.house.memory.taken).toMatchObject([{ id: 'teeth', seen: false }]); });
  it('wakes a sleeper by running, and not in the time a quiet man needs', () => {
    const quiet = new Visit('dentist', 3).enter(); quiet.take('drill').leave(); expect(quiet.has('woke')).toBeUndefined(); expect(quiet.words).toEqual([]);
    const loud = new Visit('dentist', 3).enter(M.runSpeed); for (let i = 0; i < 4; i++) { loud.walk([2.8, 1.6], M.runSpeed); loud.walk([2.75, 3.5], M.runSpeed); } expect(loud.has('woke')).toBeTruthy(); expect(loud.has('answer', { answer: 'out' })).toBeTruthy(); loud.wait(1); expect(loud.says('woken')).toBe(true);
  });
  it('is found in there by whoever comes home', () => {
    const back = (id: string, hour: number, act: (v: Visit) => void): Visit => { const v = new Visit(id, hour).enter(); act(v); v.until(() => !!v.has('back'), 90); return v.wait(3); };
    // the dentist, home at eight; the girl, home from school at three
    const plain = back('dentist', 19.7, () => {}); expect(plain.has('answer', { answer: 'out' })).toBeTruthy(); expect(plain.says('back')).toBe(true); expect(plain.has('guards')).toBeUndefined();
    const thief = back('dentist', 19.7, (v) => v.take('teeth')); expect(thief.says('theft')).toBe(true); expect(thief.house.memory.thefts).toBe(1); expect(thief.has('guards', { how: 'called' })).toBeTruthy();
    const girl = back('radio girl', 14.9, () => {}); expect(girl.has('guards', { ran: true })).toBeTruthy(); expect(girl.house.folk[0].here).toBe(false);
  });
  it('goes to work and comes home on foot, and is never seen to come or go but at the door', () => {
    const v = new Visit('dentist', 17.9), f = v.house.folk[0]; v.him.pos = { x: 60, y: 0, z: 0 }; let was = [...f.at], here = f.here, odd = 0, turns = 0; expect(here).toBe(true);
    for (let i = 0; i < 300 / T; i++) { v.tick(); const step = Math.hypot(f.at[0] - was[0], f.at[1] - was[1]); if (f.here !== here) { turns++; here = f.here; const d = into(plotOf('dentist').frame, v.house.door); if (Math.hypot(f.at[0] - d[0], f.at[1] - d[1]) > 0.1) odd++; } else if (step > 1.4 * T * f.owner.pace) odd++; was = [...f.at]; }
    expect(turns).toBe(2); expect(odd).toBe(0);
  });
});

describe('stealing', () => {
  it('is shouted at, somebody runs, and he has 8 s; alone or with him in the door it takes them 15', () => {
    const shop = new Visit('noodle shop', EVENING).enter().wait(1).take('tin'); expect(shop.purse.coins).toBe(40); expect(shop.has('took', { seen: true })).toBeTruthy(); expect(shop.house.coming).toBeGreaterThan(G.quick - 1); expect(shop.has('guards', { ran: true })).toBeTruthy(); shop.wait(0.2); expect(shop.says('theft')).toBe(true);
    const from = shop.has('guards')!.at; shop.leave(); shop.until(() => !!shop.has('guards', { how: 'here' }), 16); const took = shop.has('guards', { how: 'here' })!.at - from; expect(took).toBeGreaterThanOrEqual(7.9); expect(took).toBeLessThan(15.1);
    const alone = new Visit('dentist', EVENING).enter().wait(1).take('drill'); expect(alone.house.coming).toBeGreaterThan(G.slow - 1); expect(alone.has('guards', { ran: false })).toBeTruthy();
  });
  it('waits for him to step aside: nobody runs through him', () => {
    const v = new Visit('noodle shop', EVENING).enter().wait(1).walk([1.36, 4.3]); v.house.folk[0].leave([[1.5, 6]], 2); let least = Infinity; for (let i = 0; i < 240; i++) { v.wait(T); least = Math.min(least, Math.hypot(v.house.folk[0].at[0] - v.at[0], v.house.folk[0].at[1] - v.at[1])); }
    expect(least).toBeGreaterThan(0.5); expect(v.house.folk[0].here).toBe(true); expect(blocked([[1.36, 4.8]], [1.36, 2], [1.36, 4.3])).toBe(true); expect(blocked([[1.36, 4.8]], [1.36, 2], [2.5, 4.3])).toBe(false);
  });
  it('lets him give it back before they are here, and nobody comes; but they do not forget it', () => {
    const v = new Visit('dentist', EVENING).enter().wait(1).take('drill').through([2.8, 1.9]).press('Give it back'); expect(v.house.coming).toBeNull(); expect(v.house.things).toHaveLength(2); v.wait(20); expect(v.has('guards', { how: 'here' })).toBeUndefined(); v.leave(); expect(v.kept.dentist.thefts).toBe(1);
    const next = new Visit('dentist', 0, v.kept, { time: v.clock.now + DAY }).enter().wait(1); expect(next.has('answer', { answer: 'out' })).toBeTruthy(); expect(next.says('wary')).toBe(true);
    const later = new Visit('dentist', 0, v.kept, { time: v.clock.now + DAY * (G.wary + 0.1) }).enter().wait(1); expect(later.has('answer', { answer: 'tea' })).toBeTruthy();
  });
  it('lasts: the save is closed and opened, days go by, and they still want it back; three times its worth settles it', () => {
    const disk = new Map<string, string>(), shelf = { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, x: string) => void disk.set(k, x), removeItem: (k: string) => void disk.delete(k) };
    const first = new HeroFile(shelf, '1', PARTS), v = new Visit('dentist', EVENING, first.mine.get(neighbours)).enter().wait(1).take('drill').leave(); expect(first.keep()).toBe('kept');
    const again = new HeroFile(shelf, '1', PARTS), kept = again.mine.get(neighbours), w = new Visit('dentist', 0, kept, { time: v.clock.now + DAY * 5 }).enter().wait(1.5); expect(kept).not.toBe(v.kept); expect(owed(kept.dentist)).toBe(30); expect(w.says('thief')).toBe(true); expect(w.house.coming).not.toBeNull();
    again.hero.get(person).coins = 100; w.purse.coins = 100; w.through([2.8, 2]).press('Pay'); expect(w.purse.coins).toBe(10); expect(w.house.coming).toBeNull(); expect(owed(kept.dentist)).toBe(0); expect(kept.dentist.thefts).toBe(1); expect(w.house.things.map((t) => t.id)).toEqual(['teeth']);
    // twice, and nobody there offers him a chair again
    expect(answerOf('tea', { ...stranger(), thefts: 2, settled: 0 }, { now: DAY * 100 })).toBe('out'); expect(answerOf('tea', { ...stranger(), thefts: 1, settled: 0 }, { now: DAY * 100 })).toBe('tea');
  });
  it('is missed later when nobody saw it: they ask him, and he may be honest', () => {
    const v = new Visit('umbrella mender', 12.7).enter().take('silk').leave(); expect(v.house.memory.taken[0].seen).toBe(false);
    const w = new Visit('umbrella mender', 0, v.kept, { time: v.clock.now + DAY * 0.3 }).enter().wait(1); expect(w.says('missed')).toBe(true); expect(w.has('guards')).toBeUndefined(); w.through([1.7, 2]).press('Give it back'); w.wait(0.5); expect(w.says('honest')).toBe(true); expect(w.house.memory.thefts).toBe(0); expect(w.house.mood).toBe('tea');
  });
  it('is offered at the drill, beside the chair as well, and the chair is offered from the middle of the room', () => {
    const v = new Visit('dentist', EVENING).enter().wait(1).through([2.8, 1.9]); v.wait(0.2); expect(v.house.asking?.ask.say).toBe('Sit'); v.walk([1.05, 1.38]).wait(0.2); expect(v.house.asking?.ask.say).toBe('Take'); expect(v.house.about).toBe(HOMES.dentist.owned.find((x) => x.id === 'drill')!.name);
  });
  it('is heard by the blind man at arm\'s length, and not across the room by a quiet hand', () => {
    const near = new Visit('umbrella mender', EVENING).enter().wait(1).take('silk'); expect(near.has('took', { seen: true })).toBeTruthy();
    const quiet = new Visit('umbrella mender', EVENING).enter().wait(1).through([1.7, 2.35]).walk([1.75, 3.7]).press('Take'); expect(quiet.has('took', { seen: false })).toBeTruthy();
  });
  it('reads whatever a save holds without believing it', () => {
    expect(neighbours.read(null)).toEqual({}); const odd = neighbours.read({ x: { met: -3, thefts: 'many', taken: [{ id: 'a', worth: 5, at: 2, seen: true }, { id: 'a' }, 7], gone: { b: 'never', c: 4 }, beaten: NaN } }); expect(odd.x).toEqual({ ...stranger(), thefts: 1, taken: [{ id: 'a', worth: 5, at: 2, seen: true, missed: true }], gone: { c: 4 } });
  });
});
