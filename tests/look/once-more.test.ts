import { expect, it } from 'vitest';
import { OnceMore, type Wants } from '../../src/look/once-more';

/** three's store, and a chip that refuses so many times */
function stage(refuses: number) {
  const store = new Map<object, { pipeline?: unknown; error?: boolean }>(), made: Wants[] = [], p = {}, clock = { at: 0 }; store.set(p, {});
  const chip = (item: Wants): void => { made.push(item); const is = store.get(item.pipeline!)!; if (refuses-- > 0) is.error = true; else is.pipeline = 'there'; more.answered(item.pipeline, 'coat on Tsang'); };
  const more = new OnceMore((x) => store.get(x)!, (item) => chip(item), () => clock.at); return { more, made, p, clock, is: () => store.get(p)!, chip };
}

it('makes a refused shader once more when its thing is drawn the next time, and then it is there', () => {
  const { more, made, p, is, chip } = stage(1), coat = { pipeline: p }; chip(coat); expect([more.failed, is().pipeline]).toEqual([['coat on Tsang'], undefined]);
  more.drawn(coat); expect([more.failed.length, more.missing, is().pipeline, is().error]).toEqual([1, 0, 'there', undefined]); more.drawn(coat); more.drawn({ pipeline: p }); expect(made.length).toBe(2);
});
it('asks once for all who wear it, while it is on its way', () => {
  const store = { error: true } as { error?: boolean }, asked: Wants[] = [], p = {}, more = new OnceMore(() => store, (x) => asked.push(x)); more.answered(p, 'wall'); for (let i = 0; i < 5; i++) more.drawn({ pipeline: p }); expect(asked.length).toBe(1); expect(more.missing).toBe(1);
});
it('gives up on one that fails every time, and says that it is missing for as long as it should be seen', () => {
  const { more, made, p, chip, clock } = stage(99), wall = { pipeline: p }; chip(wall); for (let i = 0; i < 20; i++) { clock.at += 500; more.drawn(wall); expect(more.missing).toBe(1); } expect(made.length).toBe(4); expect(more.failed.length).toBe(4);
});
it('does not count whoever is not drawn: never yet, or no longer. If he comes back he has his next try', () => {
  const { more, p, chip, clock, is } = stage(2), guard = { pipeline: p }; chip(guard); expect([more.failed.length, more.missing]).toEqual([1, 0]);
  clock.at = 10; more.drawn(guard); expect([more.failed.length, more.missing]).toEqual([2, 1]); clock.at = 1500; expect(more.missing).toBe(0); more.drawn(guard); expect([more.missing, is().pipeline]).toEqual([0, 'there']);
});
it('leaves alone whoever is well, or has none yet', () => { const { more, made, p, chip } = stage(0); chip({ pipeline: p }); more.drawn({ pipeline: p }); more.drawn({}); more.answered(undefined, 'nobody'); expect([made.length, more.missing, more.failed.length]).toEqual([1, 0, 0]); });
