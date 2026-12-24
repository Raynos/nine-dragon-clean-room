// Whoever reads the last line of a talk with E, beside a counter, does not end in its shop: that press is the talk's (pages/one/spent.ts)
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Spent } from '../../pages/one/spent';
import type { Playing } from '../../pages/one/types';
import { Input } from '../../src/core/input';

afterEach(() => { vi.unstubAllGlobals(); });

const plays = (p: Partial<Playing>): Playing => ({ tick: () => 'on', stop() {}, ...p });
/** the page's own order in a tick, before a counter that opens with E, and with Space he jumps */
function page() {
  const canvas = new EventTarget(), win = new EventTarget(), doc = Object.assign(new EventTarget(), { hidden: false, pointerLockElement: null }); vi.stubGlobal('window', win); vi.stubGlobal('document', doc); vi.stubGlobal('navigator', {});
  const input = new Input(canvas as unknown as HTMLElement), spent = new Spent(input), all = { talking: false, playing: plays({ hands: 'all' }), next: null as Playing | null, shops: 0, jumps: 0, held: 0 }; let time = 0;
  const key = (code: string, down: boolean): void => { win.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { code, repeat: false })); };
  const ticks = (n = 1): void => { while (n--) {
    time += 1 / 60; input.update(time); spent.tick(all.talking, all.playing); const free = !all.talking && all.playing.hands === 'all'; if (input.consume('jump') && free) all.jumps++; if (free && input.consume('interact')) all.shops++; if (free && input.isHeld('interact')) all.held++;
    if (all.next) { all.playing = all.next; all.next = null; all.talking = false; } spent.tick(all.talking, all.playing);
  } };
  return { all, key, ticks };
}

describe('the press that ends a talk', () => {
  it('opens no counter and makes nobody jump, and the next one does both', () => {
    for (const code of ['KeyE', 'Space']) {
      const { all, key, ticks } = page(); all.talking = true; ticks(3); key(code, true); all.talking = false; /* (the box has heard it too, and shuts) */ ticks(2); key(code, false); ticks(20); expect([all.shops, all.jumps, all.held]).toEqual([0, 0, 0]);
      key('KeyE', true); ticks(); key('KeyE', false); key('Space', true); ticks(); key('Space', false); expect([all.shops, all.jumps]).toEqual([1, 1]);
    }
  });
  it('is not heard either by whoever keeps it down, until he lets it go', () => {
    const { all, key, ticks } = page(); all.talking = true; ticks(3); key('KeyE', true); all.talking = false; ticks(90); expect([all.shops, all.held]).toEqual([0, 0]); key('KeyE', false); ticks(3); expect(all.shops).toBe(0); key('KeyE', true); ticks(5); expect([all.shops, all.held]).toEqual([1, 5]);
  });
  it('is the talk\'s too when it ends a moment later, in its own time, and so is the one that ends a film', () => {
    for (const talking of [true, false]) { const { all, key, ticks } = page(); all.talking = talking; all.playing = plays({ hands: 'none' }); ticks(3); key('KeyE', true); ticks(4); all.next = plays({ hands: 'all' }); ticks(1); key('KeyE', false); ticks(20); expect(all.shops).toBe(0); }
  });
  it('and one after it, in the very next moment, is the street\'s', () => {
    const { all, key, ticks } = page(); all.talking = true; all.playing = plays({ hands: 'none' }); ticks(3); all.next = plays({ hands: 'all' }); ticks(1); key('KeyE', true); ticks(1); expect(all.shops).toBe(1);
  });
  it('leaves a hand that holds on to something where it is, while a beat takes its words down and puts them up again', () => {
    const { all, key, ticks } = page(), p = { hands: 'none' as const, tick: () => 'on' as const, stop() {}, prompt: { press: 'interact' as const, text: 'Hold on', hold: 2 } as Playing['prompt'] | null }; all.playing = p as Playing; ticks(2); key('KeyE', true); ticks(5); p.prompt = null; ticks(5); p.prompt = { press: 'interact', text: 'Hold on', hold: 2 }; ticks(2); all.playing = plays({ hands: 'all' }); ticks(3); expect(all.held).toBeGreaterThan(0);
  });
});
