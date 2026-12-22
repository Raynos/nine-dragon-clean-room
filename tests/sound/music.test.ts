import { expect, test } from 'vitest';
import { barOf, Deck, Line, suits, type Tune, type Voice, type Want } from '../../src/sound/deck';
import { AFTER, Ear, OVER, STAY } from '../../src/sound/ear';
import { made, madeNames, render } from '../../src/sound/made';
import { FIGHT, HEIGHTS, PIECES } from '../../src/sound/score';

const calm = (n: number): Want => ({ play: HEIGHTS[n].play, up: HEIGHTS[n].up });
const loud: Want = { play: FIGHT.play, up: FIGHT.up, now: true };
const book = new Map<string, Tune>(PIECES.map((p) => [p, p.startsWith('made:') ? made(p.slice(5)) : { secs: 28, bars: 12, layers: ['rest'] }]));
/** ten switches between fight, height and silence, the last few faster than any piece can come and go */
const TEN: readonly (readonly [at: number, want: Want | null])[] = [
  [0, calm(1)], [7.3, calm(2)], [15.1, loud], [22.7, null], [31.9, calm(2)], [38.2, calm(0)], [39.0, loud], [39.9, calm(0)], [40.2, null], [40.9, loud], [41.1, calm(1)],
];
interface Plays { voices: Voice[]; want(w: Want | null, t: number): void }

/** what is wrong with it, looked at every 5 ms */
function faults(deck: Plays, plan = TEN, until = 60): string[] {
  const bad = new Set<string>(), left = [...plan], levels = new Map<number, number>();
  for (let t = 0; t < until; t += 0.005) {
    while (left.length && left[0][0] <= t) deck.want(left.shift()![1], t);
    const heard = deck.voices.filter((v) => t >= v.began && t < v.ends && v.all.at(t) > 0.01);
    for (const a of heard) for (const b of heard) if (a.id < b.id) {
      const bar = barOf(a.tune), off = (((a.began - b.began) % bar) + bar) % bar;
      if (!suits(a.tune, b.tune)) bad.add(`${a.play} and ${b.play} at once`); else if (Math.min(off, bar - off) > 0.001) bad.add(`${a.play} and ${b.play} out of step`);
    }
    // (a level that jumps is a click, except on a piece's own first beat, which is a beat)
    for (const v of deck.voices) {
      const now = t < v.began || t >= v.ends ? 0 : v.all.at(t), was = levels.get(v.id) ?? 0;
      if (Math.abs(now - was) > 0.06 && t - v.began > 0.03) bad.add(`${v.play} jumps`);
      levels.set(v.id, now);
    }
    for (const [id, was] of levels) if (was > 0.06 && !deck.voices.some((v) => v.id === id)) bad.add('cut off');
  }
  return [...bad];
}

test('ten switches between fight, height and silence, and no clash', () => {
  const deck = new Deck(book);
  expect(faults(deck)).toEqual([]);
  expect(deck.on?.play).toBe(HEIGHTS[1].play);
  expect(deck.voices.filter((v) => v.ends > 60).length).toBe(1);
});
test('and none at any other moment of the bar', () => {
  for (let k = 0; k < 40; k++) expect(faults(new Deck(book), TEN.map(([t, w], i) => [t + ((k * (i + 3) * 0.137) % 0.7), w] as const).sort((a, b) => a[0] - b[0]), 48), `shift ${k}`).toEqual([]);
});
test('the plain way, one fading in while the other fades out, does clash', () => {
  let id = 0;
  const plain: Plays = { voices: [], want(w, t) {
    for (const v of this.voices) if (v.ends === Infinity) { v.all.to(0, t, 2); v.ends = t + 2; }
    if (w) { const all = new Line([[t, 0]]); all.to(1, t, 2); this.voices.push({ id: ++id, play: w.play, tune: book.get(w.play)!, began: t, all, layers: new Map(), ends: Infinity }); }
  } };
  const said = faults(plain).join('\n');
  expect(said).toContain('at once'); expect(said).toContain('out of step');
});
test('a piece whose key and speed nobody has said is never heard with another', () => {
  const files = new Map([...book].map(([p, t]) => [p, { secs: t.secs, bars: t.bars, layers: t.layers }])), deck = new Deck(files);
  expect(faults(deck)).toEqual([]);
  for (const a of files.values()) for (const b of files.values()) expect(suits(a, b)).toBe(false);
});
test('a fight is heard within a second, wherever the bar is', () => {
  for (let t = 5; t < 9; t += 0.11) { const deck = new Deck(book); deck.want(calm(0), 0); deck.want(loud, t); expect(deck.on!.began - t).toBeLessThan(1); expect(deck.on!.play).toBe(FIGHT.play); }
});
test('it does not jump to and fro on a ladder at the border, and is silent after a fight', () => {
  const ear = new Ear(), dt = 1 / 60, go = (secs: number, height: (t: number) => number, fight: 0 | 1 | 2 = 0) => { const all = new Set<string>(); let now = ''; for (let t = 0; t < secs; t += dt) all.add((now = ear.hear({ height: height(t), fight }, dt)?.play ?? 'silence')); return { all: [...all], now }; };
  const edge = HEIGHTS[2].from;
  expect(go(30, (t) => edge - 1 + 4 * Math.sin(t)).all).toEqual([HEIGHTS[1].play]);
  expect(go(STAY + 1, () => edge + 20).now).toBe(HEIGHTS[2].play);
  expect(go(3, () => edge + 20, 2).all).toEqual([FIGHT.play]);
  expect(go(OVER - 1, () => edge + 20).all).toEqual([FIGHT.play]);
  expect(go(AFTER - 1, () => edge + 20).now).toBe('silence');
  expect(go(4, () => edge + 20).now).toBe(HEIGHTS[2].play);
});
test('every piece of the list is there, names only layers it has, and goes round without a click or a level over full', () => {
  for (const e of [...HEIGHTS, FIGHT]) for (const l of [...Object.keys(e.up), ...Object.keys(('seen' in e && e.seen) || {})]) expect(book.get(e.play)!.layers, e.play).toContain(l);
  for (const name of madeNames()) {
    const layers = made(name).layers.map((l) => render(name, l, 8000));
    let top = 0;
    for (let i = 0; i < layers[0].length; i++) top = Math.max(top, Math.abs(layers.reduce((s, x) => s + x[i], 0)));
    expect(top, name).toBeLessThan(1); expect(top, name).toBeGreaterThan(0.1);
    for (const x of layers) { let step = 0; for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1])); expect(Math.abs(x[0] - x[x.length - 1]), name).toBeLessThanOrEqual(step); }
  }
});
