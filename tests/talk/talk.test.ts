import { describe, expect, it } from 'vitest';
import bucket from '../../story/talks/m1/bucket.json';
import pump from '../../story/talks/m10/the-pump.json';
import wheel from '../../story/talks/m19/the-last-wheel.json';
import type { Chosen, TalkData } from '../../src/talk/data';
import { KEEP, Log } from '../../src/talk/log';
import { DEAF, NOTHING, QUIET, QUIET_HERE, SKIP, Talk, type Spot } from '../../src/talk/talk';

interface End { skipped: boolean; chosen: Chosen; next: string }
/** a talk with a clock that moves by hand */
function had(data: unknown, flowers: string | null = null) {
  const ends: End[] = [], talk = new Talk(data as TalkData, { ...NOTHING, chose: (quest, choice) => (quest === 'm8' && choice === 'flowers' ? flowers : null) }, 0, { over: (e) => ends.push(e) });
  let now = 0;
  const wait = (s: number, step = 1 / 60): void => { for (let t = 0; t < s; t += step) { now += step; talk.tick(now); } };
  const tap = (spot?: Spot, held = 0.05): void => { talk.press(now, spot); wait(held); talk.release(); };
  return { talk, ends, wait, tap, now: () => now };
}
/** to the first reply, a tap at a time */
function toReplies(h: ReturnType<typeof had>): void { h.wait(1); while (!h.talk.choice && !h.talk.over) { h.tap(); h.wait(1); } }

describe('a talk, tapped through', () => {
  it('shows one whole line a tap, and never moves by itself', () => {
    const h = had(bucket);
    expect(h.talk.line?.id).toBe('evening');
    h.wait(60);
    expect(h.talk.line?.id).toBe('evening');
    h.tap();
    expect(h.talk.line?.id).toBe('fit');
    h.wait(1); h.tap(); h.wait(1); h.tap();
    expect(h.ends).toEqual([{ skipped: false, chosen: {}, next: bucket.skip }]);
  });
  it('is deaf at first, for a player who arrives mid-swing', () => {
    const h = had(bucket);
    h.tap();
    expect(h.talk.line?.id).toBe('evening');
    h.wait(DEAF); h.tap();
    expect(h.talk.line?.id).toBe('fit');
  });
  it('says only the lines that fit what he chose before', () => {
    expect(had(pump, 'kept').talk.line?.id).toBe('kept');
    expect(had(pump, 'thrown').talk.line?.id).toBe('thrown');
    expect(had(pump).talk.line?.id).toBe('why');
  });
});

const line = (id: string, more = {}): object => ({ id, who: 'zhen', text: `${id}.`, ...more });
describe('a staged silence', () => {
  const data = { id: 'x/y', kind: 'main', skip: 'On.', steps: [line('wave', { quiet: 2 }), line('bo')] };
  it('comes after his tap, lasts as long as the scene says, and no tap cuts it short', () => {
    const h = had(data);
    h.wait(30);
    expect(h.talk.line?.id).toBe('wave');
    h.tap(); h.wait(0.5); h.tap(); h.wait(0.5); h.tap();
    expect(h.talk.said.map((s) => s.text)).toEqual(['wave.']);
    h.wait(1);
    expect(h.talk.line?.id).toBe('bo');
  });
  it('ends at once when he skips', () => {
    const h = had(data);
    h.wait(1); h.tap(); h.wait(0.2); h.tap(undefined, SKIP + 0.1);
    expect(h.ends).toEqual([{ skipped: true, chosen: {}, next: 'On.' }]);
  });
  it('is left out when nothing more is coming', () => {
    const h = had({ ...data, steps: [line('last', { quiet: 2 })] });
    h.wait(1); h.tap();
    expect(h.talk.over).toBe(true);
  });
});

describe('an answer that is no words', () => {
  const data = { id: 'x/y', kind: 'main', skip: 'On.', steps: [line('who'), { choice: 'name', replies: [{ id: 'tao', text: 'Ren Tao.' }, { id: 'silent', text: '(say nothing)', silent: true, then: [line('time')] }] }] };
  it('is picked like any other, and stands in no log', () => {
    const h = had(data);
    toReplies(h); h.talk.pick(1, h.now());
    expect(h.talk.line?.id).toBe('time');
    expect(h.talk.said.map((s) => s.text)).toEqual(['who.', 'time.']);
  });
});

describe('one button in the middle of a talk', () => {
  const data = { id: 'x/y', kind: 'main', skip: 'On.', steps: [line('returns'), { press: 'show', text: 'Show her.' }, line('looks')] };
  it('waits for him, leaves nothing behind, and a skip passes it', () => {
    const h = had(data);
    toReplies(h); h.wait(60);
    expect(h.talk.choice?.replies.map((r) => r.text)).toEqual(['Show her.']);
    h.talk.pick(0, h.now());
    expect(h.talk.line?.id).toBe('looks');
    expect([h.talk.chosen, h.talk.said.length]).toEqual([{}, 2]);
    const s = had(data);
    s.wait(1); s.talk.skip();
    expect(s.ends[0].skipped).toBe(true);
  });
  it('is not pressed by mashing', () => {
    const h = had(data), under: Spot = { x: 700, y: 600 };
    for (let i = 0; i < 100; i++) { if (h.talk.choice) h.talk.pick(0, h.now(), under); else h.talk.press(h.now(), under); h.wait(0.08); h.talk.release(); h.wait(0.12); }
    expect(h.talk.choice?.choice).toBe('show');
  });
});

describe('mashing never picks a reply', () => {
  const under: Spot = { x: 700, y: 600 };
  // The replies come up under the finger, so every tap from then on lands on the middle one.
  for (const every of [0.06, 0.1, 0.15, 0.2, 0.3, 0.45, 0.7, 1]) {
    it(`tapping the same place every ${every} s`, () => {
      for (const data of [pump, wheel]) {
        const h = had(data);
        // (a press shorter than a hold: a hold skips)
        const down = Math.min(every / 2, 0.2);
        for (let i = 0; i < 200; i++) {
          if (h.talk.choice) { h.talk.pick(1, h.now(), under); h.wait(down); h.talk.release(); } else h.tap(under, down);
          h.wait(every - down);
        }
        expect(h.talk.choice, data.id).not.toBeNull();
        expect(h.talk.chosen).toEqual({});
        expect(h.ends).toEqual([]);
      }
    });
  }
  it('E, Space and Enter do nothing while replies show, however long', () => {
    const h = had(pump);
    toReplies(h);
    for (let i = 0; i < 100; i++) h.tap(undefined, 0.03);
    h.talk.press(h.now()); h.wait(3); h.talk.release();
    expect(h.talk.choice).not.toBeNull();
    expect(h.talk.lit).toBe(-1);
  });
  it('yet a player who means it is heard at once', () => {
    const moved = had(pump);
    toReplies(moved);
    expect(moved.talk.pick(1, moved.now(), { x: 700, y: 400 })).toBe(true);
    expect(moved.talk.line?.id).toBe('midnight');
    expect(moved.talk.answered?.text).toBe("I don't know.");
    const here = had(pump);
    here.wait(1);
    while (!here.talk.choice) { here.tap(under); here.wait(QUIET + 0.05); }
    expect(here.talk.pick(1, here.now(), under)).toBe(false);
    here.wait(QUIET_HERE + 0.05);
    expect(here.talk.pick(1, here.now(), under)).toBe(true);
  });
  it('fails a talk that has no guard', () => {
    // the broken one: a talk box that takes any press on a reply
    const h = had(pump);
    toReplies(h);
    (h.talk as unknown as { heardFrom: () => number }).heardFrom = () => 0;
    h.talk.pick(1, h.now(), under); h.talk.pick(1, h.now(), under);
    expect(h.talk.choice).toBeNull();
  });
});

describe('a reply that changes the story', () => {
  it('is held, and letting go early takes it back', () => {
    const h = had(wheel);
    toReplies(h);
    expect(h.talk.pick(0, h.now())).toBe(true);
    h.wait(1.3); h.talk.release(); h.wait(2);
    expect(h.talk.choice).not.toBeNull();
    h.talk.pick(1, h.now()); h.wait(1.55);
    expect(h.talk.line?.id).toBe('much');
    expect(h.talk.chosen).toEqual({ 'mrs-fong': 'can' });
  });
  // (a finger and the mouse say where they press, a key does not: so its quiet is the shorter one)
  for (const [by, spot, quiet] of [['a finger or the mouse', { x: 700, y: 600 }, QUIET_HERE], ['a key', null, QUIET]] as const) for (const after of [0.1, 0.3, 1.1]) {
    it(`is made by ${by} that taps and holds ${after} s later, from the end of the quiet on`, () => {
      const h = had(wheel); toReplies(h);
      h.talk.pick(1, h.now(), spot); h.wait(0.05); h.talk.release(); h.wait(after - 0.05);
      h.talk.pick(1, h.now(), spot);
      const left = Math.max(0, quiet - after);
      h.wait(left + 1.4); expect(h.talk.choice).not.toBeNull(); expect(h.talk.filled(1, h.now())).toBeLessThan(1);
      h.wait(0.2); expect(h.talk.chosen).toEqual({ 'mrs-fong': 'can' });
    });
    it(`is not made by ${by} that only taps again ${after} s later`, () => {
      const h = had(wheel); toReplies(h);
      for (let i = 0; i < 2; i++) { h.talk.pick(1, h.now(), spot); h.wait(0.05); expect(h.talk.filled(1, h.now())).toBeGreaterThanOrEqual(0); h.talk.release(); h.wait(after - 0.05); }
      h.wait(4); expect(h.talk.choice).not.toBeNull(); expect(h.talk.chosen).toEqual({});
    });
  }
  it('is not made by a stutter while the quiet lasts', () => {
    const h = had(wheel), spot: Spot = { x: 700, y: 600 }; toReplies(h);
    h.talk.pick(1, h.now(), spot); h.talk.release(); h.wait(0.3); h.talk.pick(1, h.now(), spot); h.talk.tick(h.now() + 9);
    expect(h.talk.chosen).toEqual({});
  });
});

describe('skipping', () => {
  it('is one hold of half a second', () => {
    const h = had(bucket);
    h.wait(1); h.talk.press(h.now()); h.wait(SKIP + 0.02);
    expect(h.ends).toEqual([{ skipped: true, chosen: {}, next: bucket.skip }]);
    // nothing is lost: all of it is in the log
    expect(h.talk.said.map((s) => s.voice)).toEqual(['m1/bucket.evening', 'm1/bucket.fit', 'm1/bucket.other']);
  });
  it('is never done by a stutter', () => {
    const h = had(wheel);
    h.wait(1); h.talk.press(h.now()); h.talk.tick(h.now() + 4);
    expect(h.talk.line?.id).toBe('fish');
    h.talk.release(); h.wait(6); toReplies(h);
    h.talk.pick(0, h.now()); h.talk.tick(h.now() + 9);
    expect(h.talk.choice).not.toBeNull();
    expect(h.talk.chosen).toEqual({});
  });
  it('passes a reply that changes nothing, and stops at one that does', () => {
    const light = had(pump);
    light.talk.skip();
    expect(light.ends[0]).toMatchObject({ skipped: true, chosen: {} });
    const heavy = had(wheel);
    heavy.talk.skip();
    expect(heavy.talk.choice?.choice).toBe('mrs-fong');
    expect(heavy.talk.canSkip).toBe(false);
    heavy.talk.skip();
    expect(heavy.ends).toEqual([]);
    // and goes on skipping after it
    heavy.wait(1); heavy.talk.pick(1, heavy.now()); heavy.wait(1.6);
    expect(heavy.ends).toEqual([{ skipped: true, chosen: { 'mrs-fong': 'can' }, next: wheel.skip }]);
  });
});

describe('the log', () => {
  it('keeps the last 200 lines between visits, and believes nothing broken', () => {
    const kept = new Map<string, string>(), shelf = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
    const log = new Log(shelf);
    for (let i = 0; i < 250; i++) log.add({ talk: 't', who: 'tao', text: String(i), voice: `t.${i}` });
    log.keep();
    const again = new Log(shelf);
    expect(again.lines).toHaveLength(KEEP);
    expect(again.lines[0].text).toBe('50');
    kept.set([...kept.keys()][0], '{"not":"a list"');
    expect(new Log(shelf).lines).toEqual([]);
  });
});
