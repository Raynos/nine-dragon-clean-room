// What a talk's voice fetches: of a line with several takes only the one that is said next, and that one once.
import { afterEach, expect, it, vi } from 'vitest';
import { Voices } from '../../src/talk/voice';
import type { FacePose } from '../../src/hero/anim/face';

afterEach(() => { vi.unstubAllGlobals(); });
it('fetches the next take and no other', async () => {
  const got: string[] = []; vi.stubGlobal('fetch', (url: string) => { got.push(url); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }); });
  const node = { connect: (to: unknown) => to, disconnect: () => {}, gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, start: () => {}, stop: () => {}, addEventListener: () => {} }, ctx = { currentTime: 0, destination: node, createGain: () => ({ ...node }), createBufferSource: () => ({ ...node }), decodeAudioData: () => Promise.resolve({ duration: 1, sampleRate: 8000, getChannelData: () => new Float32Array(8000) }) };
  const v = new Voices(ctx as never, (id) => (id === 'q/t.l' ? ['1', '2', '3'] : []), node as never);
  v.warm(['q/t.l', 'q/t.none']); await vi.waitFor(() => { expect(got).toEqual(['1']); }); expect(v.sounds).toBe(null); expect(await v.say('q/t.l')).toBeCloseTo(1); expect(got).toEqual(['1']); expect(v.sounds).toBe('q/t.l'); ctx.currentTime = 2; expect(v.sounds).toBe(null); ctx.currentTime = 0;
  v.warm(['q/t.l']); await vi.waitFor(() => { expect(got).toEqual(['1', '2']); });
});

it('places a timed mouth on the selected take and closes it through gaps, while waiting for a reply, and after a skip', async () => {
  const rate = 24000;
  // A voiced section with a pause in the middle. The second take begins silently.
  const takes = [0, .32].map(begin => {
    const pcm = Float32Array.from({ length: rate }, (_, i) =>
      i < begin * rate || (i > rate * .44 && i < rate * .74) ? 0 : .15 * Math.sin(2 * Math.PI * 715 * i / rate));
    return { duration: 1, sampleRate: rate, getChannelData: () => pcm };
  });
  vi.stubGlobal('fetch', async (url: string) => ({ ok: true, arrayBuffer: async () => Uint8Array.of(Number(url)).buffer }));
  const node = { connect() {}, disconnect() {}, gain: { setValueAtTime() {}, linearRampToValueAtTime() {} }, start() {}, stop() {}, addEventListener() {} };
  const ctx = { currentTime: 0, destination: node, createGain: () => ({ ...node }), createBufferSource: () => ({ ...node }),
    decodeAudioData: (b: ArrayBuffer) => Promise.resolve(takes[new Uint8Array(b)[0]]) };
  const voice = new Voices(ctx as never, id => id === 'absent' ? [] : ['0', '1']);
  const face: FacePose = {};
  expect(voice.mouth('ho', face)).toBeNull();
  expect(await voice.say('absent', 'reply', 'ho')).toBeCloseTo(2.12);
  ctx.currentTime = .19;
  expect(voice.mouth('reply', face)).toBeCloseTo(.18);
  expect(face.jaw).toBeGreaterThan(.38);
  expect(voice.mouth('ho', face)).toBe(0);
  expect(face.jaw).toBe(0);
  ctx.currentTime = 1.27;
  expect(voice.mouth('ho', face)).toBeCloseTo(.14);
  expect(face.jaw).toBeGreaterThan(.38);
  ctx.currentTime = 1.72; voice.mouth('ho', face);
  expect(face.jaw).toBeLessThan(.025);
  ctx.currentTime = 2.3;
  expect(voice.mouth('ho', face)).toBe(1);
  expect(face.jaw).toBe(0);
  await voice.say('ho'); ctx.currentTime += .19;
  expect(voice.mouth('ho', face)).toBeCloseTo(.18);
  expect(face.jaw).toBeLessThan(.025);
  ctx.currentTime += .14; voice.mouth('ho', face);
  expect(face.jaw).toBeGreaterThan(.38);
  voice.stop();
  expect(voice.mouth('ho', face)).toBeNull();
});
