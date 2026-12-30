// A mission's beats as one thing that is played in the city (src/zone/stories/beats.ts), and the game as a part of it sees it (as.ts).
import { expect, it } from 'vitest';
import type { Game, Playing } from '../../pages/one/types';
import { as } from '../../src/zone/stories/as';
import { Beats, type BeatPart } from '../../src/zone/stories/beats';

/** a beat of so many ticks, that writes down what happens to it */
const beat = (id: string, log: string[], ticks = 1, more: Partial<BeatPart> = {}, says: Partial<Playing> = {}, how: 'done' | 'lost' = 'done'): BeatPart => ({ id, ...more, start(fresh) { let n = 0; log.push(`${id}${fresh ? ' fresh' : ''}`); return { ...says, tick: () => (++n >= ticks ? how : 'on'), stop: () => { log.push(`${id} ends`); } }; } });

it('plays them in their order, says each step when its beat is done, and ends each one once', () => {
  const log: string[] = [], steps: string[] = [], kept: string[] = [], b = new Beats([beat('a', log, 2, { step: 'one' }), beat('b', log), beat('c', log, 1, { step: 'two' })], { on: (id) => kept.push(id), done: (s) => steps.push(s) }), is: string[] = [];
  for (let i = 0; i < 4; i++) is.push(b.playing.tick(1 / 60)); b.playing.stop();
  expect(is).toEqual(['on', 'on', 'on', 'done']); expect(log).toEqual(['a fresh', 'a ends', 'b', 'b ends', 'c', 'c ends']); expect(steps).toEqual(['one', 'two']); expect(kept).toEqual(['a', 'b', 'c']);
});
it('goes on at the beat that was kept, or at the earlier one that this names', () => {
  const log: string[] = [], parts = [beat('a', log), beat('b', log), beat('c', log, 1, { back: 'b' })];
  expect(new Beats(parts, { at: 'b' }).beat).toBe('b'); expect(new Beats(parts, { at: 'c' }).beat).toBe('b'); expect(new Beats(parts, { at: 'gone' }).beat).toBe('a');
});
it('holds a continuous camera through an async handover without showing the hero or black for one frame', async () => {
  const lens = { eye: { x: .62, y: 1.6, z: 3.05 }, look: { yaw: .5, pitch: -.2 }, fov: 44, hero: false };
  const b = new Beats([beat('boarding', [], 1, {}, { lens: () => lens }),
    { id: 'bucket', holdLens: true, start: async () => ({ tick: () => 'done', stop() {} }) }]);
  expect(b.playing.lens?.(0)).toBe(lens);
  b.playing.tick(.016);
  expect(b.playing.lens?.(0)).toBe(lens);
  expect(b.playing.black).toBeUndefined();
  await null;
  expect(b.playing.lens?.(0) ?? null).toBeNull();
  b.playing.stop();
});

it('has the hands, the lens and the buttons of the beat that is on, and nobody has them while the next one is made', async () => {
  let ready = (_: Playing): void => undefined; const log: string[] = [], lens = { eye: { x: 1, y: 2, z: 3 }, look: { yaw: 0, pitch: 0 }, fov: 40 };
  const b = new Beats([beat('a', log, 1, {}, { hands: 'walk', lens: () => lens }), { id: 'b', start: () => new Promise<Playing>((r) => { ready = r; }) }]);
  expect(b.playing.hands).toBe('walk'); expect(b.playing.lens?.(0)).toBe(lens); b.playing.tick(0); expect(b.playing.hands).toBe('none'); expect(b.playing.lens?.(0) ?? null, 'his own look again').toBeNull(); expect(b.playing.tick(0)).toBe('on');
  ready({ tick: () => 'done', stop() {} }); await null; expect(b.playing.hands).toBe('all'); expect(b.playing.tick(0)).toBe('done');
});
it('ends one that comes only after he has gone, tells who has lost, and does not swallow a fault', async () => {
  let ready = (_: Playing): void => undefined, ended = 0; const log: string[] = [], late = new Beats([{ id: 'a', start: () => new Promise<Playing>((r) => { ready = r; }) }]);
  late.playing.stop(); ready({ tick: () => 'on', stop: () => { ended++; } }); await null; expect(ended).toBe(1);
  expect(new Beats([beat('a', log, 1, {}, {}, 'lost')]).playing.tick(0)).toBe('lost');
  const bad = new Beats([{ id: 'a', start: () => { throw new Error('no car'); } }]); expect(() => bad.playing.tick(0)).toThrow('no car');
});
it('loses no beat for a deadly fall, unless that beat says so; and is over for whoever walks away from it, but never in a film', () => {
  let fell = true, left = false; const o = { fell: () => fell, left: () => left }, log: string[] = [], on = (says: Partial<Playing> = {}, how: 'done' | 'lost' = 'lost', ticks = 1): Playing => new Beats([beat('a', log, ticks, {}, says, how)], o).playing;
  const falls = on(); expect(falls.comesBack).toBe(true); expect(falls.tick(0)).toBe('on'); fell = false; expect(falls.tick(0)).toBe('lost'); fell = true;
  const chase = on({ fallLoses: true }); expect(chase.comesBack).toBe(false); expect(chase.tick(0)).toBe('lost'); expect(on({ duel: true }).comesBack).toBe(false); expect(new Beats([beat('a', log)]).playing.comesBack).toBe(false);
  left = true; expect(on({}, 'done', 9).tick(0)).toBe('lost'); expect(on({ film: true }, 'done', 9).tick(0)).toBe('on'); expect(on({ hands: 'none' }, 'done', 9).tick(0)).toBe('on');
});
it('keeps the picture black from the end of a dark beat until the next one is there', async () => {
  let ready = (_: Playing): void => undefined; const log: string[] = [], b = new Beats([beat('a', log), { id: 'b', dark: true, start: () => new Promise<Playing>((r) => { ready = r; }) }]);
  expect(!!b.playing.black).toBe(false); b.playing.tick(0); expect(b.playing.black).toBe(true); ready({ tick: () => 'on', stop() {} }); await null; expect(!!b.playing.black).toBe(false);
});
it('it is known that beats are played, from the first to the end, however they end', () => {
  const was = Beats.on, one = new Beats([beat('a', []), beat('b', [])]), two = new Beats([beat('a', [], 9)]), bad = new Beats([{ id: 'a', start: () => { throw new Error('no car'); } }]); expect(Beats.on).toBe(was + 3); expect(() => bad.playing.tick(0)).toThrow('no car'); bad.playing.stop(); expect(Beats.on).toBe(was + 2);
  one.playing.tick(0); expect(one.playing.tick(0)).toBe('done'); one.playing.stop(); expect(Beats.on).toBe(was + 1); two.playing.stop(); two.playing.stop(); expect(Beats.on).toBe(was);
});
it('the game as a story sees it: its own marks, and everything else is the game itself', () => {
  const game = { armed: true, marks: { a: 1 }, name(this: { armed: boolean }) { return this.armed; } } as unknown as Game & { armed: boolean; name(): boolean }, own = as(game, { marks: { b: 2 } as unknown as Game['marks'] }) as typeof game;
  own.armed = false; expect(game.armed).toBe(false); expect(own.name()).toBe(false); expect(own.marks).toEqual({ b: 2 }); expect(game.marks).toEqual({ a: 1 });
});
