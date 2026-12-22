// Buttons that work inside a scene (K9): every way to press, a choice the game keeps, and nobody pressing at all.
import { describe, expect, it } from 'vitest';
import type { Ask } from '../../src/play/ask';
import { SCENES } from '../../src/film/scenes';
import type { Press, SceneData } from '../../src/scene/data';
import { SKIP_HOLD } from '../../src/scene/player';
import { Score } from '../../src/scene/score';
import { lengthOf, wordsOf } from '../../src/audio/voices/files';
import { FilmRig } from './rig';

const TAKES = { take: () => 1, length: lengthOf, words: wordsOf }, KEEPS = { choice: 'bridge.guard', pressed: 'spared', left: 'struck' };
/** the press scene, with another press in it: it lights at 1.7 s and the cut is at 4.7 s, whatever it is */
const withPress = (p: Ask & Partial<Press>, more: Partial<SceneData> = {}): SceneData => ({ ...SCENES.answer, presses: [{ t: 1.7, wait: 3, ...p }], ...more });
async function on(d: SceneData): Promise<FilmRig> { const r = await FilmRig.make('answer'); expect(r.scenes.play(d, true)).toBe(null); return r; }
const until = (r: FilmRig, what: () => boolean): void => { for (let n = 0; n < 1200 && !what(); n++) r.step(); expect(what()).toBe(true); };
const lit = (r: FilmRig) => { const a = r.scenes.asks; return !!a && !a.a.done; };
/** holds the skip button for as long as it takes */
const skip = (r: FilmRig, s = SKIP_HOLD + 0.05): void => { for (let t = 0; t < s; t += 1 / 60) { r.scenes.hold(true, 1 / 60); r.step(); } };

describe('a button inside a scene', () => {
  const ways: [string, Ask, (r: FilmRig) => void][] = [
    ['click', { button: 'attack' }, (r) => { r.hand.tap('attack'); r.step(); }],
    ['knock', { button: 'interact', how: 'knock' }, (r) => { for (let i = 0; i < 3; i++) { r.hand.tap('interact'); r.run(0.2); } }],
    ['hold', { button: 'interact', how: 'hold' }, (r) => { r.hand.press('interact'); r.run(1.6); }],
    ['both', { button: 'attack', how: 'both', with: 'parry' }, (r) => { r.hand.press('attack'); r.run(0.3); r.hand.press('parry'); r.run(1.6); }],
    ['one that moves by itself', { button: 'attack', how: 'both', with: 'parry', alone: true }, (r) => { r.hand.press('attack'); r.run(2.1); }],
    ['wind', { button: 'interact', how: 'wind', secs: 2, times: 6 }, (r) => { r.hand.press('interact'); r.run(2.1); }],
    ['squeeze', { button: 'interact', how: 'squeeze', secs: 0.6, times: 3 }, (r) => { for (let i = 0; i < 3; i++) { r.hand.tap('interact'); r.run(0.6); } }],
  ];
  it.each(ways)('%s: it is his cut, and without it the scene goes on to the same end', async (_, ask, does) => {
    const d = withPress(ask), left = await on(d), did = await on(d);
    const slow = left.finish();
    let n = 0; while (!lit(did)) { did.step(); n++; }
    does(did);
    expect(did.scenes.main!.pressed).toEqual([1.7]);
    expect(did.scenes.main!.t).toBeGreaterThan(4.6);
    for (const b of ['attack', 'parry', 'interact'] as const) did.hand.release(b);
    did.finish();
    expect(slow).toBeGreaterThan(7.5);
    expect(did.told).toEqual(left.told);
    expect(did.fight.foes).toHaveLength(left.fight.foes.length);
  });
  it('half of it is nothing: the scene goes on by itself', async () => {
    const r = await on(withPress({ button: 'interact', how: 'hold' }));
    until(r, () => lit(r)); r.hand.press('interact'); r.run(1); r.hand.release('interact');
    // (2.7 s of it are over)
    expect(r.finish()).toBeGreaterThan(5);
    expect(r.scenes.last!.why).toBe('end');
    expect(r.told).toEqual(['answered', 'fight']);
  });
  it('stays lit a moment once it is his, and is gone before the scene is', async () => {
    const r = await on(withPress({ button: 'attack' }));
    until(r, () => lit(r)); r.hand.tap('attack'); r.step();
    expect(r.scenes.asks!.a.done).toBe(true);
    r.run(0.3);
    expect(r.scenes.asks).toBe(null);
  });
  it('Tao refuses: it is heard each time, cuts nothing, and may be asked where there is no cut', async () => {
    const d: SceneData = { ...SCENES.answer, presses: [{ t: 0.3, wait: 1.1, button: 'attack', refuses: true }] }, r = await on(d);
    until(r, () => lit(r));
    r.hand.tap('attack'); r.run(0.3); r.hand.tap('attack'); r.run(0.1);
    expect(r.scenes.asks!.heard).toEqual(['refused', 'refused']);
    expect(r.scenes.main!.pressed).toEqual([]);
    expect(r.finish()).toBeGreaterThan(6.8);
  });
  it('goes out at a pause without losing its time', async () => {
    const r = await on(withPress({ button: 'attack' }));
    until(r, () => lit(r)); r.run(1);
    const k = r.scenes.asks!.k;
    r.scenes.paused = true; r.run(5);
    expect(r.scenes.asks!.k).toBe(k);
    r.scenes.paused = false; r.hand.tap('attack'); r.step();
    expect(r.scenes.main!.pressed).toEqual([1.7]);
  });
});

describe('a press the game keeps', () => {
  const d = withPress({ button: 'attack', keeps: KEEPS });
  it('keeps one of the two, once', async () => {
    const yes = await on(d); until(yes, () => lit(yes)); yes.hand.tap('attack'); yes.finish();
    expect(yes.kept).toEqual(['bridge.guard spared']);
    const no = await on(d); no.finish();
    expect(no.kept).toEqual(['bridge.guard struck']);
    // seen again from the list: nothing changes, whatever he presses
    expect(no.scenes.rewatch(d)).toBe(null);
    until(no, () => lit(no)); no.hand.tap('attack'); no.finish();
    expect(no.kept).toEqual(['bridge.guard struck']);
  });
  it('a skip stops at it, and the thumb still on the button does not skip that too', async () => {
    const r = await on(d); r.run(0.3);
    skip(r);
    expect(r.scenes.main?.t).toBeCloseTo(1.7, 0);
    expect(r.kept).toEqual([]);
    skip(r, 2);
    expect(r.scenes.main).not.toBe(null);
    expect(r.scenes.skips).toBe(false);
    r.hand.tap('attack'); r.step();
    expect(r.kept).toEqual(['bridge.guard spared']);
    // and from there he may skip the rest
    r.scenes.hold(false, 1 / 60); skip(r);
    expect(r.scenes.last).toEqual({ id: 'answer', why: 'skip' });
    expect(r.told).toEqual(['answered', 'fight']);
  });
  it('a skip that stopped there, and nobody presses: it goes on, and keeps the other', async () => {
    const r = await on(d); r.run(0.3); skip(r); r.scenes.hold(false, 1 / 60); r.finish();
    expect(r.kept).toEqual(['bridge.guard struck']);
    expect(r.scenes.last!.why).toBe('end');
  });
  it('a press that keeps nothing is skipped with the rest', async () => {
    const r = await on(withPress({ button: 'attack' })); r.run(0.3); skip(r);
    expect(r.scenes.last).toEqual({ id: 'answer', why: 'skip' });
  });
  it('died after he answered: he is not asked again, and the first answer stands', async () => {
    const r = await on(d); until(r, () => lit(r)); r.hand.tap('attack'); r.step();
    r.scenes.stop('dead');
    expect(r.scenes.play(d)).toBe(null);
    let again = false; r.finish(() => { again ||= lit(r); });
    expect(again).toBe(false);
    expect(r.kept).toEqual(['bridge.guard spared']);
  });
  it('never ends without an answer, however it ends', async () => {
    const r = await on(d); r.run(0.3); r.scenes.stop('skip');
    expect(r.kept).toEqual(['bridge.guard struck']);
  });
});

describe('a scene is refused', () => {
  const bad = (d: SceneData) => () => new Score(d, TAKES);
  it.each([
    ['whose button goes out before it can be done', withPress({ button: 'attack', how: 'wind' }), /too short/],
    ['whose press is no press', withPress({ button: 'attack', how: 'click', secs: 2 }), /takes no "secs"/],
    ['that asks while time goes slowly', withPress({ button: 'attack' }, { slow: [{ t: 2, for: 1, to: 0.4 }] }), /slowly during the press/],
    ['that keeps nothing with a name', withPress({ button: 'attack', keeps: { ...KEEPS, choice: 'guard' } }), /keeps a choice/],
    ['that keeps the same either way', withPress({ button: 'attack', keeps: { ...KEEPS, left: 'spared' } }), /two answers that differ/],
    ['that keeps what is refused', withPress({ button: 'attack', refuses: true, keeps: KEEPS }), /chooses nothing/],
    ['whose press does not end on a cut', withPress({ button: 'attack', wait: 2.5 }), /no cut/],
  ] as const)('%s', (_, d, says) => { expect(bad(d)).toThrow(says); });
});
