import { afterEach, expect, it, vi } from 'vitest';
import type { Game } from '../../pages/one/types';
import { Hawkers, WHO } from '../../src/night/hawkers';
import * as loops from '../../src/sound/loops';

afterEach(() => { vi.restoreAllMocks(); });

function below() {
  const high = 227.46, { x, z } = WHO[0]!;
  const pos = { x, y: high, z }, eye = { ...pos, x: x - 5 }, look = { yaw: 0 };
  const game = { hero: { pos }, fight: { fighting: false }, cam: { eye, look } } as unknown as Game;
  const parameter = () => ({ value: 0, fade: 0, setTargetAtTime(value: number, _: number, fade: number) { this.value = value; this.fade = fade; } });
  const gain = parameter(), pan = parameter(), frequency = parameter(), start = vi.fn(), stop = vi.fn();
  const connect = (to: unknown) => to;
  const ctx = {
    currentTime: 2,
    createBufferSource: () => ({ connect, start, stop }), createGain: () => ({ connect, gain }),
    createBiquadFilter: () => ({ connect, frequency }), createStereoPanner: () => ({ connect, pan }),
  } as unknown as AudioContext;
  vi.spyOn(Math, 'random').mockReturnValue(0);
  vi.spyOn(loops, 'clip').mockResolvedValue({} as AudioBuffer);
  const sellers = new Hawkers(game, high, () => ({ ctx, to: {} as AudioNode }));
  sellers.draw(3.1);
  return { sellers, pos, eye, look, gain, pan, frequency, start, stop };
}

it('hears the cook across the turn, then through the opening far below', async () => {
  const { sellers, eye, look, gain, pan, frequency, start, stop } = below();
  await Promise.resolve();
  expect(start).toHaveBeenCalledOnce();
  const close = gain.value, clear = frequency.value;
  expect(close).toBeGreaterThan(.8);
  expect(pan.value).toBeGreaterThan(.5);
  look.yaw = Math.PI;
  sellers.draw(.05);
  expect(pan.value).toBeLessThan(-.5);
  eye.y += 22;
  sellers.draw(.05);
  expect(gain.value).toBeLessThan(close / 4);
  expect(frequency.value).toBeLessThan(clear / 2);
  expect(Math.abs(pan.value)).toBeLessThan(.3);
  sellers.hush();
  expect(gain.fade).toBeGreaterThan(.2);
  expect(stop).toHaveBeenCalledOnce();
});

it('leaves an unfinished download silent when the district goes to sleep', async () => {
  const { sellers, start } = below();
  sellers.hush();
  await Promise.resolve();
  expect(start).not.toHaveBeenCalled();
});

it('stays quiet when a dive is over by the time the recording arrives', async () => {
  const { start, pos } = below();
  pos.y += 25;
  await Promise.resolve();
  expect(start).not.toHaveBeenCalled();
});
