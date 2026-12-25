// Who is made once for a place of mission 19, goes when no later beat has that place, and comes anew for whoever asks again.
import { expect, test } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { stays } from '../../src/one/m19/stays';

const game = (): Game => ({ extras: new Set<Extra>() }) as unknown as Game;
const folk = () => { const made: { stopped: number }[] = [], of = stays((g: Game) => { const t = { stopped: 0, stop() { this.stopped++; } }; made.push(t); g.extras.add(t as unknown as Extra); return t; }); return { made, of }; };

test('made once, gone once, and out of the game', () => {
  const g = game(), { made, of } = folk(), first = of(g); expect(of(g)).toBe(first); expect(g.extras.size).toBe(1); of.goes(g); of.goes(g); expect(first.stopped).toBe(1); expect(g.extras.size).toBe(0); expect(made.length).toBe(1);
});
test('sent away before they were ever there, nobody is made for it', () => { const g = game(), { made, of } = folk(); of.goes(g); expect(made.length).toBe(0); expect(of.has(g)).toBe(false); });
test('asked for again, they come anew, and another place keeps its own', () => {
  const a = game(), b = game(), { of } = folk(), first = of(a), other = of(b); of.goes(a); expect(of(a)).not.toBe(first); expect(a.extras.size).toBe(1); expect(of(b)).toBe(other); expect(other.stopped).toBe(0);
});
