// What a talk's voice fetches: of a line with several takes only the one that is said next, and that one once.
import { afterEach, expect, it, vi } from 'vitest';
import { Voices } from '../../src/talk/voice';

afterEach(() => { vi.unstubAllGlobals(); });
it('fetches the next take and no other', async () => {
  const got: string[] = []; vi.stubGlobal('fetch', (url: string) => { got.push(url); return Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }); });
  const node = { connect: (to: unknown) => to, disconnect: () => {}, gain: { setValueAtTime: () => {}, linearRampToValueAtTime: () => {} }, start: () => {}, stop: () => {}, addEventListener: () => {} }, ctx = { currentTime: 0, destination: node, createGain: () => ({ ...node }), createBufferSource: () => ({ ...node }), decodeAudioData: () => Promise.resolve({ duration: 1, sampleRate: 8000, getChannelData: () => new Float32Array(8000) }) };
  const v = new Voices(ctx as never, (id) => (id === 'q/t.l' ? ['1', '2', '3'] : []), node as never);
  v.warm(['q/t.l', 'q/t.none']); await vi.waitFor(() => { expect(got).toEqual(['1']); }); expect(v.sounds).toBe(null); expect(await v.say('q/t.l')).toBeCloseTo(1); expect(got).toEqual(['1']); expect(v.sounds).toBe('q/t.l'); ctx.currentTime = 2; expect(v.sounds).toBe(null); ctx.currentTime = 0;
  v.warm(['q/t.l']); await vi.waitFor(() => { expect(got).toEqual(['1', '2']); });
});
