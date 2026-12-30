import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { firstHints } from '../../src/play/first-hints';
import { FIND, Hints, toldOn, type Hint } from '../../src/play/hints';
import { kept, type LinesData, type Scene } from '../../src/talk/lines';
import { aloud, facesOf, GAP, retryOf, Street, Words } from '../../src/talk/mission';
import { Moving } from '../../src/talk/moving';
import type { TalkData } from '../../src/talk/data';
import { NOTHING, Talk } from '../../src/talk/talk';
import { lines, Lit, STAYS } from '../../src/zone/goal-line';
import type { Quest } from '../../src/zone/quest';

const read = <T>(p: string): T => JSON.parse(readFileSync(p, 'utf8')) as T;
const data = read<LinesData>('story/lines/m1.json'), scene = (id: string): Scene => data.scenes.find((s) => s.id === id)!;
const DT = 1 / 60;
/** everything said in so many seconds */
function hear(m: Moving, secs: number, fight: boolean): string[] { const all: string[] = []; for (let t = 0; t < secs; t += DT) { m.tick(DT, { fight }); const x = m.caption?.said.text; if (x && all.at(-1) !== x) all.push(x); } return all; }

describe('what is said in mission 1, when', () => {
  it('in fight one: at its cues, over the blows, and her line has its answer', () => {
    const m = new Moving('m1', scene('fight'), NOTHING);
    expect(hear(m, 5, true)).toEqual([]);
    m.cue('first-clean-block'); expect(hear(m, 3, true)).toEqual(['Good.']);
    m.cue('first-clean-block'); expect(hear(m, 3, true)).toEqual([]);
    m.cue('third-clean-block'); expect(hear(m, 3, true)).toEqual(['All right.']);
    m.cue('left-side'); expect(hear(m, 6, true)).toEqual(['You always went left.', 'You always let me.']);
  });
  it('a line cued in the moment its scene begins is said in the fight, not after it', () => {
    const m = new Moving('m1', scene('fight'), NOTHING); m.cue('left-side');
    expect(hear(m, 6, true)).toEqual(['You always went left.', 'You always let me.']);
  });
  it('Ho: both lines, though he counts as a foe', () => {
    // (the broken one: with no cue they waited for the end of a fight that ends with him going over the side)
    const m = new Moving('m1', scene('ho'), NOTHING); expect(hear(m, 3, true)).toEqual([]);
    m.cue('ho-out'); expect(hear(m, 6, true)).toEqual(['Go back inside.', "I can't. It's my first week."]);
  });
  it('every line in the play has something that brings it', () => {
    for (const id of ['roof', 'gap', 'ho', 'fight']) { const first = scene(id).lines[0]; expect('cue' in first && first.cue, id).toBeTruthy(); }
  });
  it('on the roof: the first shout as they clip on, the second when somebody hangs on his line, both with their Chinese', () => {
    const m = new Moving('m1', scene('roof'), NOTHING);
    expect(hear(m, 3, true)).toEqual([]); m.cue('clip');
    m.tick(DT, { fight: true }); expect(m.caption?.said).toMatchObject({ han: '先扣好！', text: 'Clip on first!' }); expect(m.caption?.how).toBe('shout');
    hear(m, 3, true); m.cue('first-on-his-line'); m.tick(DT, { fight: true }); expect(m.caption?.said.text).toBe("He's clipped! Leave him!");
  });
  it('people in the street: in order, each once, never in a fight, and an answer comes quickly', () => {
    const s = new Street(scene('street-before')), all: [string, number][] = [];
    const go = (secs: number, near: number | null, still = true, fight = false): void => { for (let t = 0; t < secs; t += DT) { s.tick(DT, near, still, fight); if (s.now && all.at(-1)?.[0] !== s.now.id) all.push([s.now.id, 0]); if (all.length) all.at(-1)![1] += DT; } };
    go(10, null); go(10, 30); go(10, 3, false); go(10, 3, true, true); expect(all).toEqual([]);
    go(60, 3); expect(all.map((x) => x[0])).toEqual(['cleaver', 'nine', 'gate', 'company']);
    expect(all[2][1]).toBeLessThan(GAP); expect(all[0][1]).toBeGreaterThan(GAP); expect(s.left).toBe(0);
  });
  it('after a side story they say only what fits the way he chose', () => {
    const after = read<LinesData>('story/lines/he-never-used-to-write.json').scenes.find((x) => x.id === 'street-after')!, says = (how: string | null): string[] => {
      const s = new Street(after, new Set(), { ...NOTHING, chose: (q: string, step: string) => (q === 'he-never-used-to-write' && step === 'hui' ? how : null) }), all: string[] = []; for (let t = 0; t < 60; t += DT) { s.tick(DT, 3, true); if (s.now && all.at(-1) !== s.now.id) all.push(s.now.id); } return all;
    };
    expect(says('tell')).toEqual(['missing', 'he']); expect(says('write')).toEqual(['suitcase', 'lovely']); expect(says(null)).toEqual([]);
  });
  it('a passer-by who is cut off by a fight says it again', () => {
    const s = new Street(scene('street-after')); for (let i = 0; i < 200 && !s.now; i++) s.tick(DT, 3, true);
    const id = s.now!.id; s.lasts(6); let up = 0; const t = new Street(scene('street-after')); for (let i = 0; i < 900 && !up; i++) { t.tick(DT, 3, true); if (t.now) { t.lasts(6); while (t.now) { t.tick(DT, 3, true); up += DT; } } }
    expect(up).toBeGreaterThan(6); s.tick(DT, 3, true, true); expect(s.cut).toBe(true); expect(s.now).toBeNull(); for (let i = 0; i < 900 && !s.now; i++) s.tick(DT, 3, true); expect(s.now!.id).toBe(id);
  });
});
it("Mrs Fong's lamps and his knee have their silence, and nothing else waits", () => {
  const data = read<TalkData>('story/talks/m1/wreck.json'), talk = new Talk(data, NOTHING, 0), quiet: string[] = []; let t = 1;
  for (let i = 0; i < 20 && !talk.over; i++) { const id = talk.line!.id; talk.press(t); talk.release(); const from = t; while (talk.silent && t < from + 5) talk.tick((t += DT)); if (t > from) quiet.push(`${id} ${(t - from).toFixed(1)}`); t += 0.4; talk.tick(t); }
  expect(talk.over).toBe(true); expect(quiet).toEqual(['light 1.2', 'now 1.6']);
});
it('at a new try the boss has his word every time, in a fight too, in every mission that has one', () => {
  let bosses = 0;
  for (const f of readdirSync('story/lines')) for (const s of read<LinesData>(`story/lines/${f}`).scenes) {
    const mine = s.lines.flatMap((l) => ('how' in l && l.how === 'retry' ? [l.text] : [])); if (!mine.length) continue;
    bosses++;
    // (the broken one: as a scene like any other it is never said)
    expect(hear(new Moving('x', { ...s, lines: s.lines.filter((l) => 'how' in l && l.how === 'retry') }, NOTHING), 4, true)).toEqual([]);
    for (let n = 0; n < 3; n++) { const m = new Moving('x', retryOf(s), NOTHING); expect(hear(m, 12, true), f).toEqual(mine); expect(m.quiet).toBe(true); }
  }
  expect(bosses).toBeGreaterThan(14);
});
describe('the goals of mission 1', () => {
  const quest = read<Quest>('story/quests/m1.json');
  it('stand where the script has them, and nowhere else', () => {
    // (the broken one: "Get the car moving" stood there before the car had stopped, and her name before she had come)
    expect(quest.steps.map((s) => s.text || '-')).toEqual(['Get up to the roof. Zhen will come', '-', 'Get the car moving', '-', 'Make her use both hands', 'Stay on your feet']);
  });
  it('never say the same twice, and keep the one that is never ticked below his own, small until it lights up', () => {
    expect(lines([], 'Make her use both hands', 'Make her use both hands.')).toEqual([{ text: 'Make her use both hands', how: 'lit' }]);
    expect(lines(['Make her use both hands'], 'Stay on your feet', '')).toEqual([{ text: 'Stay on your feet', how: 'now' }, { text: 'Make her use both hands', how: 'stands' }]);
    expect(lines(['Make her use both hands'], 'Stay on your feet', 'Make her use both hands').map((r) => r.how)).toEqual(['now', 'lit']);
    expect(lines(['Make her use both hands'], null, 'You owe Mrs Fong eleven stalls and a tank.').map((r) => r.text)).toEqual(['You owe Mrs Fong eleven stalls and a tank', 'Make her use both hands']);
    expect(lines([], null, '')).toEqual([]);
  });
  it('and a skipped talk leaves nothing behind when its goal is over', () => {
    const l = new Lit(), goal = 'Get up to the roof. Zhen will come'; l.set(`${goal}.`);
    expect(l.tick(1, [], goal)).toBe(goal); expect(l.tick(DT, [], null)).toBe('');
    l.set('You owe Mrs Fong eleven stalls and a tank.'); expect(l.tick(STAYS - 1, [], null)).toContain('eleven stalls'); expect(l.tick(2, [], null)).toBe('');
  });
});
it('a button is shown after six seconds, not before, and never twice', () => {
  const hint: Hint = { id: 'cut', way: 'attack', say: 'Cut', can: () => true, did: () => false }, told = toldOn(null);
  const upAt = (): number => { const h = new Hints([hint], told); for (let t = 0; t < 30; t += DT) { h.tick(DT); if (h.now) return t; } return -1; };
  const first = upAt(); expect(first).toBeGreaterThan(FIND - 0.2); expect(first).toBeLessThan(FIND + 0.5); expect(upAt()).toBe(-1);
});
it('the handle has its button until he pulls it, and it goes with the pull; who walks away from it has not pulled it', () => {
  const at = { part: 'gap' as const, handle: true }, hero = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, hook: null, grounded: true, st: 'run' };
  const all = () => firstHints({ hero, fighter: { alive: true, act: null, parrying: 0 }, foes: [], on() {} } as never, { part: () => at.part, handle: () => at.handle });
  const stays = (hints: Hint[]): number => { at.handle = true; const h = new Hints(hints, toldOn(null)); for (let t = 0; t < FIND + 1; t += DT) h.tick(DT); expect(h.now?.id).toBe('handle'); at.handle = false; for (let t = 0; t < 5; t += DT) { h.tick(DT); if (!h.now) return t; } return 5; };
  expect(stays(all())).toBeLessThan(0.05);
  // (the broken one: nobody noticed the pull)
  expect(stays(all().map((h) => (h.id === 'handle' ? { ...h, over: () => false } : h)))).toBeGreaterThan(0.8);
  hero.vel.x = 4; expect(stays(all())).toBeGreaterThan(0.8);
});
it('a button against a blow goes as soon as he falls off the roof, and is not used up in the air', () => {
  const hero = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, hook: null, grounded: true, st: 'run', drop: 0 }, man = { alive: true, pos: { x: 2, y: 0, z: 0 }, act: { tell: { struck: false } } };
  const all = (): Hint[] => firstHints({ hero, fighter: { alive: true, act: null, parrying: 0 }, foes: [man], on() {} } as never, { part: () => 'plank' });
  const stand = (h: Hints, secs: number): void => { for (let t = 0; t < secs; t += DT) h.tick(DT); }, falls = (y: boolean): void => { hero.grounded = !y; hero.drop = y ? 4 : 0; };
  const left = (hints: Hint[]): string | undefined => { falls(false); const h = new Hints(hints, toldOn(null)); stand(h, FIND + 1); expect(h.now?.id).toBe('block'); falls(true); stand(h, 0.05); return h.now?.id; };
  expect(left(all())).toBeUndefined();
  // (the broken one: nobody told it of the fall)
  expect(left(all().map((h) => ({ ...h, over: undefined })))).toBe('block');
  const h = new Hints(all(), toldOn(null)); falls(true); stand(h, FIND + 2); expect(h.now).toBeNull(); expect(h.open).toContain('block');
  falls(false); stand(h, FIND + 1); expect(h.now?.id).toBe('block');
});
it('a mission knows the portraits of everybody who speaks in its talks, before anybody does', () => {
  const names = (quest: string): string[] => facesOf(quest).map((url) => /([\w-]+)\.webp/.exec(url)?.[1] ?? url).sort();
  expect(names('m1')).toEqual(['fong', 'tao', 'zhen']);
  expect(names('nobody')).toEqual([]);
});
it('where no screen stands, what a screen says is a caption, in its place, and the shout that hangs on a cue waits for it', () => {
  const station = read<LinesData>('story/lines/m2.json').scenes.find((s) => s.id === 'station')!, says = station.lines.flatMap((l) => ('how' in l && l.how === 'screen' ? [l.text] : []));
  expect(says.length).toBe(4);
  // (the broken one: nobody says them)
  const none = hear(new Moving('m2', station, NOTHING), 40, false); for (const t of says) expect(none).not.toContain(t);
  const all = hear(new Moving('m2', aloud(station), NOTHING), 40, false); expect(all.slice(1)).toEqual(says); expect(all[0]).toMatch(/dead twenty years/);
});
describe('the words on a page', () => {
  /** as much of a page as captions need */
  const page = (quest: string, secs = 0) => {
    const el = (): unknown => { const on = new Set<string>(); return { style: { setProperty: () => {} }, getContext: () => ({ measureText: (t: string) => ({ width: t.length * 10 }) }), classList: { add: (c: string) => on.add(c), remove: (c: string) => on.delete(c), toggle: (c: string, y: boolean) => (y ? on.add(c) : on.delete(c)), contains: (c: string) => on.has(c) }, setAttribute() {}, append() {}, remove() {}, replaceChildren() {}, textContent: '' }; };
    vi.stubGlobal('document', { createElement: el, body: el() }); vi.stubGlobal('innerWidth', 1280); vi.stubGlobal('Image', class { decode() { return Promise.resolve(); } });
    const spoken: string[] = [], voices = { say: (id: string) => { spoken.push(id); return Promise.resolve(secs); }, stop() {}, warm() {} }, log = { lines: [] as unknown[], add(l: unknown) { this.lines.push(l); }, keep() {} };
    const words = new Words(quest, { log, voices } as never);
    /** until `f`, or so many seconds; the voices' lengths arrive in between, as on the page */
    const until = async (f: () => boolean, cap: number, busy = false): Promise<number> => { let t = 0; for (; t < cap && !f(); t += DT) { words.tick(DT, { fight: false, busy }); await Promise.resolve(); await Promise.resolve(); } return t; };
    return { words, spoken, until };
  };
  it('one line by itself is heard and written while a film has the screen, for as long as the voice takes', async () => {
    const { words, spoken, until } = page('m6', 4);
    // (the broken one: entered as a scene, it is not said at all)
    words.enter('kang'); expect(await until(() => words.saying !== null, 3, true)).toBeGreaterThan(2.9); expect(spoken).toEqual([]);
    words.say('m6/kang.late'); await until(() => words.saying !== null, 1, true); expect(words.saying).toBe('m6/kang.late'); expect(spoken).toEqual(['m6/kang.late']); expect(words.said('kang', 'late')).toBe(false);
    expect(words.speaker?.voice).toBe('m6/kang.late');
    expect(await until(() => words.saying === null, 9, true)).toBeGreaterThan(3.9); expect(words.said('kang', 'late')).toBe(true);
    expect(words.speaker).toBeNull();
    const ends = words.say('m6/kang.late'); await until(() => false, 0.5, true); expect(words.saying).toBe('m6/kang.late'); ends(); expect(words.saying).toBeNull(); ends();
    // (and one of a side story, by its full name: a lens of its own is on there too)
    words.say('whos-on-the-stairs/listening.lei'); await until(() => words.saying !== null, 1, true); expect(words.saying).toBe('whos-on-the-stairs/listening.lei'); await until(() => words.said('whos-on-the-stairs/listening', 'lei'), 9, true); expect(words.said('whos-on-the-stairs/listening', 'lei')).toBe(true);
    expect(() => words.say('m6/kang.nobody')).toThrow(/no line/); expect(() => words.say('m2/wall.nobody')).toThrow(/no line/);
    // (a main mission plays in the city like a side story, on a page that was opened for no mission or for another)
    words.say('m2/wall.legs')(); expect(words.saying).toBeNull();
  });
  it('fetches the first line of a talk whose beat has begun, that line alone, and only once there is a picture', () => {
    const warmed: string[] = [], words = new Words('m7', { log: { lines: [], add() {} }, voices: { say: () => Promise.resolve(0), stop() {}, warm: (v: readonly string[]) => warmed.push(...v) } } as never);
    words.soon('forty'); expect(warmed).toEqual([]);
    for (let i = 0; i < 3; i++) words.tick(DT, { fight: false } as never); expect(warmed).toEqual(['m7/forty.sent']);
    expect(() => words.soon('nobody')).not.toThrow();
  });
  it('a scene is over when nothing of it is left to say, however long the voices take', async () => {
    const took: number[] = [];
    for (const secs of [0, 6]) {
      const { words, spoken, until } = page('m2', secs); expect(words.said('wall')).toBe(false);
      words.enter('wall'); expect(words.said('wall')).toBe(false); took.push(await until(() => words.said('wall'), 90)); expect(spoken.length).toBe(6);
      // (and it stays so in the next scene)
      words.enter('station'); expect(words.said('wall')).toBe(true); expect(words.said('station')).toBe(false);
      await until(() => words.said('station'), 90); expect(words.said('station', 'soup')).toBe(true); expect(words.said('station', 'said')).toBe(false);
      words.cue('soup'); expect(words.said('station')).toBe(false); await until(() => words.said('station'), 20); expect(words.said('station', 'said')).toBe(true);
    }
    // (the broken one: seventeen seconds, whatever the voices do)
    expect(took[0]).toBeGreaterThan(17); expect(took[1]).toBeGreaterThan(36);
  });
  it('a line said by itself in a film is not said again by its scene, which is open and waits', async () => {
    const { words, spoken, until } = page('m4'); words.enter('coat'); await until(() => false, 1, true); expect(spoken).toEqual([]);
    for (const id of ['who', 'su-wan']) { words.say(`m4/coat.${id}`); await until(() => words.said('coat', id), 9, true); }
    expect(spoken).toEqual(['m4/coat.who', 'm4/coat.su-wan']); words.cue('doors-open'); await until(() => words.said('coat'), 30);
    // (the broken one: "Who is it?" came once more, when they were all on their way out)
    expect(spoken).toEqual(['m4/coat.who', 'm4/coat.su-wan', 'm4/coat.end', 'm4/coat.seat']);
  });
  it('and a line he skipped in a film does not come after it', async () => {
    const { words, spoken, until } = page('m4'); words.enter('coat'); const ends = words.say('m4/coat.who'); await until(() => false, 0.5, true); ends(); words.say('m4/coat.su-wan')();
    words.cue('doors-open'); await until(() => words.said('coat'), 30); expect(spoken).toEqual(['m4/coat.who', 'm4/coat.end', 'm4/coat.seat']);
  });
  it('a line that something later refers to is missed when he was brought past it, and nothing else is', async () => {
    const wall = read<LinesData>('story/lines/m2.json').scenes.find((s) => s.id === 'fair')!; expect(kept(wall)).toEqual(['fair']);
    // (the broken one: a wall that is up before she has asked. The Rail King answers it at the end of the line, and Zhen in mission 18)
    const { words, until } = page('m2'); expect(words.lost).toEqual([]); words.enter('fair'); await until(() => false, 1); words.enter('station'); expect(words.lost).toEqual(['m2/fair.fair']);
    words.enter('fair'); expect(words.lost).toEqual(['m2/station.clever', 'm2/station.stalls', 'm2/station.soup']);
    await until(() => words.said('fair', 'fair'), 20); words.enter('station'); await until(() => words.said('station'), 60); words.enter(null); expect(words.lost).toEqual([]);
  });
  it('a scene that was left half way is not over', async () => {
    const { words, until } = page('m2'); words.enter('wall'); await until(() => words.said('wall', 'legs'), 20); words.enter('station'); expect(words.said('wall')).toBe(false);
  });
});
