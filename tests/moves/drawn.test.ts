// His lessons on his body in the open city (src/moves/page/body.ts): the game asks for the moves of its fight each picture, whatever boss has laid his own over them.
import { expect, it } from 'vitest';
import { Moves } from '../../src/moves/moves';
import { MovesBody, movesOf } from '../../src/moves/page/body';
import type { HeroState } from '../../src/hero/state';
import type { HeroBody } from '../../src/yard/bodies';

const moves = (stance: 'stop' | null): Moves => Object.assign(Object.create(Moves.prototype) as Moves, { arts: [{ id: 'slide', run: null }, { id: 'stop', stance }, { id: 'stoop', run: null }], on() {}, fight: { fighter: { act: null, down: false } } });
it('finds them under what a boss lays over them, and none where there are none', () => {
  const m = moves(null); expect(movesOf(m)).toBe(m); expect(movesOf({ inner: { inner: m } })).toBe(m); expect(movesOf({ inner: null, own: m })).toBe(m); expect(movesOf(null)).toBeNull(); expect(movesOf({})).toBeNull();
});
it('plants his blade in the picture as soon as he knows how, and lets a film say otherwise', () => {
  const seen: (string | undefined)[] = []; let now: Moves | null = null; const body = { update: (_: number, st: HeroState) => { seen.push(st.clip?.name); }, anim: { feet: { L: {}, R: {} } } }, drawn = new MovesBody({ body } as unknown as HeroBody, () => now);
  const draws = (): void => { body.update(0.1, { pos: { x: 0, y: 0, z: 0 }, action: null, clip: null } as unknown as HeroState); }; draws(); now = moves('stop'); draws(); drawn.quiet = true; draws(); drawn.quiet = false; now = null; draws(); expect(seen).toEqual([undefined, 'stop', undefined, undefined]);
});
