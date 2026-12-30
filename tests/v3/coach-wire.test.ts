import { expect, it, vi } from 'vitest';
import { Wire } from '../../src/one/wire';
import { OneSound } from '../../src/one/sound';

const arc = (wire: Wire, angle: number, dt: number, x: number) => {
  const hand = { x, y: 1.5, z: 2.33 };
  return wire.step(dt, hand, { x: x + .175 * Math.sin(angle), y: hand.y - .175 * Math.cos(angle), z: hand.z });
};

it.each([24, 30, 60, 90])('hears the wire rub the glove, then the loose blades at the far end of a swing at %i Hz', hz => {
  const wire = new Wire(), heard: [string, number][] = [];
  const offer = (time: number): number => time < 0 || time > .34 ? 0 : .125 * Math.sin(Math.PI * time / .34);
  for (let i = -hz; i < 2 * hz; ++i) {
    const t = i / hz;
    const sound = arc(wire, offer(t) + .008 * Math.sin(t * 16), 1 / hz, t * 2.5);
    if (sound) heard.push([sound, t]);
  }
  expect(heard.map(([s]) => s)).toEqual(['pail-wire', 'pail-blades']);
  expect(heard[0][1]).toBeLessThan(.13);
  expect(heard[1][1]).toBeGreaterThan(.15);
  expect(heard[1][1]).toBeLessThan(.26);
});

it('ignores ordinary sway, silent pose resets and a stationary arm on the moving train', () => {
  const wire = new Wire();
  for (let i = 0; i < 160; ++i) expect(arc(wire, .018 * Math.sin(i * .04), 1 / 30, i * .08)).toBeNull();
  expect(arc(wire, .12, .8, -50)).toBeNull();
  expect(arc(wire, .12, 0, 0)).toBeNull();
  for (let i = 0; i < 80; ++i) expect(arc(wire, .12, 1 / 60, i * .04)).toBeNull();
});

it('lets the rim ring through the next correction of the wrist', () => {
  const wire = new Wire(), heard: string[] = [];
  for (let i = 0; i < 120; ++i) {
    const t = i / 60 - .4;
    const a = t > 0 && t % .8 < .28 ? .13 * Math.sin(Math.PI * (t % .8) / .28) : 0;
    const sound = arc(wire, a, 1 / 60, 0);
    if (sound) heard.push(sound);
  }
  expect(heard).toEqual(['pail-wire', 'pail-blades']);
});

it('places the ring to the side of the near listener and disconnects afterwards', () => {
  const pan = { value: 0 }, side = { pan, connect() {}, disconnect: vi.fn() };
  const param = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
  const at = new Set<number>();
  const ctx = {
    currentTime: 0, sampleRate: 48000, createStereoPanner: () => side, createGain: () => ({ gain: param, connect() {} }),
    createBuffer: () => ({ getChannelData: () => new Float32Array(2) }),
    createBufferSource: () => ({ connect() {}, start() {} }),
    createBiquadFilter: () => ({ frequency: {}, Q: {}, connect() {} }),
    createOscillator: () => ({ frequency: param, start: (t: number) => at.add(t), stop() {}, connect() {} }),
  };
  const engine = { play: vi.fn(), into: vi.fn(() => ({ ctx, to: {} })) };
  const sound = new OneSound(engine as never);
  Object.assign(sound, { eye: { eye: { x: 0, y: 1.56, z: 0 }, look: { yaw: 0 } } });
  vi.useFakeTimers();
  try {
    sound.sound('pail-blades', { x: .38, y: 1.28, z: -.72 });
    expect(engine.into).toHaveBeenCalledWith('sfx');
    expect(pan.value).toBeGreaterThan(.31);
    expect(at.size).toBe(2);
    expect(Math.max(...at)).toBeLessThan(.064);
    vi.advanceTimersByTime(1000);
    expect(side.disconnect).toHaveBeenCalledOnce();
  } finally { vi.useRealTimers(); }
});
