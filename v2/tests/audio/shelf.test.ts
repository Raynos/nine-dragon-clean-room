import { describe, expect, it } from 'vitest';
import type { FacePose } from '../../src/hero/anim/face';
import { sampleMouth } from '../../src/hero/anim/lipsync';
import { Shelf, type VoiceSource } from '../../src/audio/voices/shelf';

/** clips of ten seconds that arrive when told to */
function source() {
  const open = new Map<string, (ok: boolean) => void>(), stopped: string[] = [];
  const from: VoiceSource = {
    clip: (key, stop) => new Promise((res, rej) => { stop.addEventListener('abort', () => { stopped.push(key); rej(new Error('stopped')); }); open.set(key, (ok) => (ok ? res(new ArrayBuffer(8)) : rej(new Error('404')))); }),
    track: async (key) => ({ length: 10, keys: [], words: [key.length] }),
  };
  const come = async (key: string, ok = true) => { open.get(key)!(ok); await new Promise((r) => setTimeout(r)); };
  return { from, open, stopped, come };
}
const unpack = async () => ({ duration: 10 }) as AudioBuffer;

describe('the voice shelf', () => {
  it('holds what is wanted and lets the rest go', async () => {
    const s = source(), shelf = new Shelf(s.from, unpack, 'phone');
    shelf.want(['a', 'b']);
    expect(shelf.ready('a')).toBe(false);
    await s.come('a'); await s.come('b');
    expect(shelf.get('a')!.buf).not.toBeNull();
    expect(shelf.get('a')!.track).not.toBeNull();
    // through a long story a phone never holds more than the lines near now and two spare ones
    for (let i = 0; i < 40; i++) { shelf.want([`l${i}`]); await s.come(`l${i}`); expect(shelf.seconds).toBeLessThanOrEqual(30); }
    expect(shelf.get('a')).toBeNull();
    shelf.want([]);
    expect(shelf.seconds).toBeLessThanOrEqual(20);
  });
  it('a clip with no baked track gets its mouth from its sound: open in the voice, shut in the quiet', async () => {
    const s = source(), rate = 22050, pcm = new Float32Array(rate * 2);
    // half a second of nothing, a second of an open vowel, nothing
    for (let i = rate / 2; i < rate * 1.5; i++) for (let h = 1; h < 24; h++) pcm[i] += (0.2 / (1 + Math.abs(h * 130 - 750) / 200)) * Math.sin((2 * Math.PI * h * 130 * i) / rate);
    const shelf = new Shelf({ ...s.from, track: async () => { throw new Error('no track in this build'); } }, async () => ({ duration: 2, sampleRate: rate, getChannelData: () => pcm }) as unknown as AudioBuffer);
    shelf.want(['a']);
    await s.come('a');
    const { track, heard } = shelf.get('a')!, jaw = (t: number) => { const f: FacePose = {}; sampleMouth(heard!, t, f); return f.jaw!; };
    expect(track).toBeNull();
    expect([jaw(0.2), jaw(1.8)]).toEqual([0, 0]);
    expect(jaw(1)).toBeGreaterThan(0.5);
  });
  it('stops a fetch nobody wants any more, and asks again when they do', async () => {
    const s = source(), shelf = new Shelf(s.from, unpack);
    shelf.want(['a']);
    shelf.want([]);
    expect(s.stopped).toEqual(['a']);
    expect(shelf.failures).toEqual([]);
    shelf.want(['a']);
    await s.come('a');
    expect(shelf.ready('a')).toBe(true);
  });
  it('a clip that will not load is ready, silent, and keeps its mouth; a later visit tries again', async () => {
    const s = source(), shelf = new Shelf(s.from, unpack);
    shelf.want(['a']);
    await s.come('a', false);
    expect(shelf.ready('a')).toBe(true);
    expect(shelf.get('a')!.buf).toBeNull();
    expect(shelf.get('a')!.track).not.toBeNull();
    expect(shelf.failures).toHaveLength(1);
    shelf.want([]);
    shelf.want(['a']);
    await s.come('a');
    expect(shelf.get('a')!.buf).not.toBeNull();
  });
});
