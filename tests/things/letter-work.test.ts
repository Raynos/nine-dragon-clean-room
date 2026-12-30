import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { HANDS, RANKS, takesTurn } from '../../src/core/hands';
import { letterWork } from '../../src/things/letter-work';

const cells = ['song茶', 'kai龍'], drawn = vi.fn();
class Hand {
  static opened: Hand[] = [];
  constructor() { Hand.opened.push(this); }
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  postMessage = vi.fn();
  terminate = vi.fn();
}
beforeEach(() => {
  HANDS.phone = true; Hand.opened.length = 0; drawn.mockClear(); vi.useFakeTimers();
  vi.stubGlobal('Worker', Hand); vi.stubGlobal('OffscreenCanvas', class {});
});
afterEach(() => { HANDS.phone = false; vi.useRealTimers(); vi.unstubAllGlobals(); });

it('paints the whole sheet just once, closes the transferred bitmap and hands back its turn', () => {
  letterWork(cells, drawn);
  const next = vi.fn(), end = takesTurn(RANKS.shapes, next), hand = Hand.opened[0]!, image = { close: vi.fn() };
  expect(next).not.toHaveBeenCalled(); expect(hand.postMessage).toHaveBeenCalledWith(cells);
  hand.onmessage!({ data: image }); vi.runAllTimers();
  expect(drawn).toHaveBeenCalledTimes(1); expect(drawn).toHaveBeenCalledWith(image);
  expect(hand.terminate).toHaveBeenCalledOnce(); expect(image.close).toHaveBeenCalledOnce();
  expect(next).toHaveBeenCalledOnce(); end();
});

it('falls back to page fonts after a stalled worker and releases late bitmaps', () => {
  letterWork(cells, drawn); const hand = Hand.opened[0]!, image = { close: vi.fn() };
  vi.runAllTimers(); hand.onmessage!({ data: image });
  expect(drawn).toHaveBeenCalledTimes(1); expect(drawn).toHaveBeenCalledWith(null);
  expect(hand.terminate).toHaveBeenCalledOnce(); expect(image.close).toHaveBeenCalledOnce();
});

it('a disposed sheet waiting in line neither loads nor paints', () => {
  const give = takesTurn(RANKS.people, () => {});
  const stop = letterWork(cells, drawn); stop(); give(); vi.runAllTimers();
  expect(Hand.opened).toHaveLength(0); expect(drawn).not.toHaveBeenCalled();
});

it('a blocked worker falls back immediately and does not block the next job', () => {
  vi.stubGlobal('Worker', class { constructor() { throw new Error('workers blocked'); } });
  letterWork(cells, drawn);
  const next = vi.fn(), end = takesTurn(RANKS.shapes, next); vi.runAllTimers();
  expect(drawn).toHaveBeenCalledTimes(1); expect(drawn).toHaveBeenCalledWith(null);
  expect(next).toHaveBeenCalledOnce(); end();
});

it('uses page fonts if the worker cannot load the faces or the browser cannot draw to a worker canvas', () => {
  letterWork(cells, drawn);
  Hand.opened[0]!.onmessage!({ data: null });
  vi.stubGlobal('OffscreenCanvas', undefined);
  letterWork(cells, drawn);
  expect(Hand.opened).toHaveLength(1);
  expect(drawn.mock.calls).toEqual([[null], [null]]);
});
