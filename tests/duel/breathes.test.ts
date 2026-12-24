// The breath between two stages of a duel: it lifts him to three fifths of his health, over a second; it takes nothing from whoever has more, and gives nothing to whoever comes back
import { expect, it } from 'vitest';
import type { Extra, Game } from '../../pages/one/types';
import { BREATH, breathes } from '../../src/duel/breathes';

const at = (hp: number, o: { fresh?: boolean; tries?: number; blow?: number } = {}) => {
  const extras = new Set<Extra>(), heard: string[] = [], fighter = { hp, maxHp: 1000, alive: true }, game = { fight: { fighter }, extras, sound: (id: string) => { heard.push(id); } } as unknown as Game;
  breathes({ game, fresh: !!o.fresh, tries: o.tries ?? 0 }); const first = fighter.hp; let ticks = 0; while (extras.size && ticks < 999) { if (o.blow && ticks === 20) fighter.hp -= o.blow; for (const e of [...extras]) e.tick!(1 / 60); ticks++; } return { hp: fighter.hp, first, heard, secs: ticks / 60 };
};
it('lifts him to three fifths, and not at once', () => { const is = at(10); expect(is.first).toBe(10); expect(is.hp).toBe(600); expect(is.heard).toEqual(['duel_breath']); expect(is.secs).toBeCloseTo(BREATH.secs, 1); });
it('leaves whoever has more, or comes back to it, as he is', () => { for (const is of [at(600), at(930), at(10, { fresh: true }), at(10, { tries: 2 })]) { expect(is.hp).toBe(is.first); expect(is.heard).toEqual([]); } });
it('takes a blow that falls meanwhile off what he has', () => { expect(at(300, { blow: 120 }).hp).toBe(480); });
