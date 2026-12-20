import { describe, expect, it } from 'vitest';
import type { FacePose } from '../../src/hero/anim/face';
import { sampleMouth } from '../../src/hero/anim/lipsync';
import { Shelf, type VoiceSource } from '../../src/audio/voices/shelf';
import type { MouthTrack } from '../../src/scene/mouth';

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
  it('what comes soon is fetched small, two at a time in order, and unpacked only when its turn is near', async () => {
    const s = source(); let unpacked = 0;
    const shelf = new Shelf(s.from, async () => { unpacked++; return { duration: 3 } as AudioBuffer; }, 'phone'), quest = Array.from({ length: 20 }, (_, i) => `q${i}`);
    shelf.near(quest);
    expect([...s.open.keys()]).toEqual(['q0', 'q1']);
    await s.come('q0'); await s.come('q1');
    expect([...s.open.keys()]).toEqual(['q0', 'q1', 'q2', 'q3']);
    expect([unpacked, shelf.seconds]).toEqual([0, 0]);
    // its turn: no second fetch
    shelf.want(['q0', 'q1']);
    await new Promise((r) => setTimeout(r));
    expect(shelf.get('q0')!.buf).not.toBeNull();
    expect([unpacked, s.open.size]).toEqual([2, 4]);
    // one that is wanted before its file was in line for it jumps the queue
    shelf.want(['q9']);
    expect(s.open.has('q9')).toBe(true);
    await s.come('q9');
    expect(shelf.ready('q9')).toBe(true);
    // the next quest: the old one's files go, and what was on its way is stopped
    shelf.want([]); shelf.near(['r0']);
    expect(s.stopped.sort()).toEqual(['q2', 'q3']);
    expect(shelf.packed).toBe(0);
  });
  it('a file that is not there holds nothing up, and is tried again at the next step', async () => {
    const s = source(), shelf = new Shelf(s.from, unpack);
    shelf.near(['a', 'b', 'c', 'd']);
    await s.come('a', false); await s.come('b', false);
    expect([...s.open.keys()]).toEqual(['a', 'b', 'c', 'd']);
    s.open.clear();
    shelf.near(['a', 'c', 'd']);
    expect([...s.open.keys()]).toEqual([]);
    await Promise.resolve(); shelf.want(['a']);
    expect([...s.open.keys()]).toEqual(['a']);
    await s.come('a');
    expect(shelf.get('a')!.buf).not.toBeNull();
  });
  it('two who ask do not take each other\'s clips away', async () => {
    const s = source(), shelf = new Shelf(s.from, unpack, 'phone');
    shelf.want(['a'], 'scene'); shelf.want(['b'], 'teller');
    await s.come('a'); await s.come('b');
    for (let i = 0; i < 9; i++) { shelf.want([`t${i}`], 'teller'); await s.come(`t${i}`); }
    expect(shelf.get('a')!.buf).not.toBeNull();
  });
  it('makes a decoded clip audible while its mouth track is still arriving', async () => {
    const s = source();
    let finish!: (track: MouthTrack) => void;
    const waiting = new Promise<MouthTrack>(resolve => { finish = resolve; });
    const shelf = new Shelf({ ...s.from, track: () => waiting }, unpack);
    shelf.want(['a']);
    await s.come('a');
    expect(shelf.get('a')).toMatchObject({ buf: { duration: 10 }, track: null, heard: null });
    expect(shelf.ready('a')).toBe(false);
    const track = { length: 10, keys: [], words: [.1] };
    finish(track);
    await new Promise(resolve => setTimeout(resolve));
    expect(shelf.get('a')!.track).toEqual(track);
    expect(shelf.ready('a')).toBe(true);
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
