import { afterEach, expect, it, vi } from 'vitest';
import { Voices } from '../../src/talk/voice';
import type { FacePose } from '../../src/hero/anim/face';

afterEach(() => vi.unstubAllGlobals());

function played(name: string, lengths: number[]) {
  const rate = 16000;
  // Identical silent envelopes keep a spectrum-only mouth at rest. These
  // takes have different consonants at the same point in playback.
  const takes = lengths.map(duration => {
    const pcm = new Float32Array(Math.round(rate * duration));
    return { duration, sampleRate: rate, getChannelData: () => pcm };
  });
  const node = { connect() {}, disconnect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, start() {}, stop() {}, addEventListener() {} };
  const ctx = { currentTime: 0, destination: node, createGain: () => ({ ...node }), createBufferSource: () => ({ ...node }),
    decodeAudioData: (b: ArrayBuffer) => Promise.resolve(takes[new Uint8Array(b)[0]]) };
  const voice = 'm1/bucket.' + name;
  vi.stubGlobal('fetch', async (url: string) => ({ ok: true, arrayBuffer: async () => Uint8Array.of(Number(url)).buffer }));
  const actor = new Voices(ctx as never, () => takes.map((_, i) => String(i)), node as never);
  return async () => {
    const at = ctx.currentTime + .01;
    await actor.say(voice);
    return (time: number) => {
      const face: FacePose = {};
      ctx.currentTime = at + time;
      expect(actor.mouth(voice, face)).not.toBeNull();
      return face;
    };
  };
}

it('closes Ho’s lips for the B of bucket and the P of please on both takes', async () => {
  const next = played('evening', [4.554, 4.750]);
  const first = await next();
  expect(first(3.61).press).toBeGreaterThan(.85);
  expect(first(4).press).toBeGreaterThan(.85);
  expect(first(2.69).funnel).toBeGreaterThan(.55);
  const second = await next();
  expect(second(3.61).press).toBeLessThan(.1);
  expect(second(3.78).press).toBeGreaterThan(.85);
  expect(second(4.16).press).toBeGreaterThan(.85);
  expect(second(4.77).funnel).toBe(0);
});

it('touches the lip to the teeth twice in Tao’s answer and keeps the long pause', async () => {
  const next = played('fit', [3.76, 3.962, 3.764]);
  for (const f of [3.48, 3.72, 3.48]) {
    const at = await next();
    expect(at(.53).fv).toBeGreaterThan(.8);
    expect(at(1.4).jaw).toBe(0);
    expect(at(f).fv).toBeGreaterThan(.8);
  }
});

it('times the sergeant’s M in Master after each different pause', async () => {
  const next = played('other', [4.653, 4.493]);
  const first = await next();
  expect(first(2.84).press).toBeGreaterThan(.85);
  const second = await next();
  expect(second(2.59).press).toBeGreaterThan(.85);
});

it('leaves a replacement recording to the sound-driven face', async () => {
  const at = await played('other', [3.1])();
  expect(at(2.84).press).toBe(0);
});
