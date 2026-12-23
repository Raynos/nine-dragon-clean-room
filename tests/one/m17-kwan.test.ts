import { describe, expect, it } from 'vitest';
import { Dance, KWAN, type DanceEvent, type From } from '../../src/one/m17/kwan';
import { dancer, DANCERS, type Dancer } from './m17-dancer';

const DT = 1 / 60;
function evening(o: Dancer, seed: number, most = 8) {
  let from: From = 'hold', secs = 0; const seen: DanceEvent[] = [];
  for (let tries = 0; tries < most; tries++) {
    const d = new Dance({ tries, from, seed: seed * 10 + tries }), hands = dancer(d, o, seed * 100 + tries); let t = 0;
    while (d.state === 'on' && t < 400) { d.tick(DT, hands(DT)); t += DT; }
    secs += t; seen.push(...d.events); from = d.reached; if (d.state === 'won') return { won: true, tries, secs, seen, last: t }; if (d.state === 'on') return { won: false, tries, secs, seen, last: t };
  }
  return { won: false, tries: most, secs, seen, last: 0 };
}
const of = (o: Dancer) => Array.from({ length: 12 }, (_, i) => evening(o, i + 1));
const say = (name: string, r: ReturnType<typeof of>) => console.log(name, r.map((e) => `${e.won ? `try ${e.tries + 1}` : 'no'} ${Math.round(e.secs)}s`).join(', '));

describe('the dance with Miss Kwan (M17)', () => {
  it('somebody who hears the beat gets through at once, in two to four minutes', () => { const r = of(DANCERS.knows); say('knows', r); expect(r.filter((e) => e.won && e.tries === 0).length).toBeGreaterThanOrEqual(10); for (const e of r) { expect(e.secs).toBeGreaterThan(110); expect(e.secs).toBeLessThan(300); } });
  it('somebody new needs some tries, and gets there', () => { const r = of(DANCERS.fresh); say('fresh', r); expect(r.filter((e) => e.won).length).toBeGreaterThanOrEqual(10); expect(r.filter((e) => e.tries === 0 && e.won).length).toBeLessThanOrEqual(6); });
  it('whoever only presses, or stands there, never does', () => { const a = of(DANCERS.mash), b = of(DANCERS.still); say('mash', a); say('still', b); expect([...a, ...b].filter((e) => e.won)).toHaveLength(0); });
  it('clumsy', () => { say('clumsy', of(DANCERS.clumsy)); });
  it('she always offers the empty one, comes twice from behind, and the band slows down', () => {
    const e = evening(DANCERS.knows, 3), thumbs = e.seen.filter((x) => x.type === 'thumb');
    expect(thumbs.filter((x) => x.strike.behind)).toHaveLength(KWAN.behind.length); expect(e.seen.filter((x) => x.type === 'offers').length).toBeGreaterThanOrEqual(2); expect(e.seen.filter((x) => x.type === 'part').map((x) => x.part).slice(-3)).toEqual(['free', 'chorus', 'note']);
  });
  it('for eight bars nobody strikes, not him either', () => { const d = new Dance({ from: 'chorus' }); for (let t = 0; t < KWAN.free * 3 * KWAN.beat - 0.1; t += DT) d.tick(DT, { parry: false, light: Math.random() < 0.1, x: 0, brushed: false }); expect(d.events.filter((x) => x.type === 'thumb' || x.type === 'light')).toHaveLength(0); });
});
