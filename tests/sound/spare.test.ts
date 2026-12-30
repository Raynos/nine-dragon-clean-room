// A phone's sounds: unpacked small, and a loop let go when it has been silent for a while.
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LETS_GO, OneSound } from '../../src/one/sound';
import { clip, LOW, SPARE } from '../../src/sound/loops';
import { loopClips } from '../../src/sound/book';
import { KEPT, Voices } from '../../src/talk/voice';

class Unpacked {
  private readonly ears: Float32Array[]; readonly length: number; readonly numberOfChannels: number; readonly sampleRate: number;
  constructor(o: { length: number; numberOfChannels: number; sampleRate: number }) { this.length = o.length; this.numberOfChannels = o.numberOfChannels; this.sampleRate = o.sampleRate; this.ears = Array.from({ length: o.numberOfChannels }, () => new Float32Array(o.length)); }
  getChannelData(c: number): Float32Array { return this.ears[c]!; }
}
/** the file has two ears, 0.5 in the left one and 0.1 in the right one, and is one second long */
const both = (rate: number): Unpacked => { const b = new Unpacked({ length: rate, numberOfChannels: 2, sampleRate: rate }); b.getChannelData(0).fill(.5); b.getChannelData(1).fill(.1); return b; };
class Offline { constructor(_ears: number, _length: number, private readonly rate: number) {} async decodeAudioData(): Promise<Unpacked> { return both(this.rate); } }
const param = () => ({ value: 0, cancelScheduledValues() {}, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {} });
function desk() {
  const now = { started: 0, stopped: 0, gone: 0 }, node = (more: object = {}) => { const n = { gain: param(), frequency: param(), connect: () => n, disconnect() { now.gone++; }, ...more }; return n; };
  return { now, ctx: { currentTime: 0, sampleRate: 48_000, decodeAudioData: async () => both(48_000), createBuffer: (n: number, length: number, sampleRate: number) => ({ ...new Unpacked({ length, numberOfChannels: n, sampleRate }), copyToChannel() {} }),
    createGain: () => node(), createBiquadFilter: () => node(), createBufferSource: () => node({ start() { now.started++; }, stop() { now.stopped++; } }) } as unknown as AudioContext };
}
let asked: string[] = []; const settled = async (): Promise<void> => { for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r)); };
beforeEach(() => { asked = []; vi.stubGlobal('AudioBuffer', Unpacked); vi.stubGlobal('OfflineAudioContext', Offline); vi.stubGlobal('fetch', async (url: string) => { asked.push(String(url)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; }); });
afterEach(() => { SPARE.phone = false; vi.unstubAllGlobals(); });

it('is unpacked for one ear and at a lower rate on a phone, a quarter of what it is on a computer', async () => {
  const { ctx } = desk(), size = (b: AudioBuffer): number => b.length * b.numberOfChannels, large = await clip(ctx, 'a.m4a'); SPARE.phone = true; const small = await clip(ctx, 'b.m4a');
  expect([large.numberOfChannels, large.sampleRate]).toEqual([2, 48_000]); expect([small.numberOfChannels, small.sampleRate, small.duration ?? small.length / small.sampleRate]).toEqual([1, LOW, 1]); expect(size(small) * 4).toBe(size(large));
  expect(small.getChannelData(0)[7]).toBeCloseTo(.3);
});
it('retains separate ears only for the wide location beds at the phone rate and releases them', async () => {
  SPARE.phone = true;
  const { ctx } = desk();
  for (const name of ['one-market', 'street-night', 'street-day', 'one-rain', 'one-roof']) {
    const { clips } = await loopClips(ctx, name);
    const clip = [...clips.values()][0]!;
    expect(clip.sampleRate).toBe(LOW);
    if (name === 'one-roof') expect(clip.numberOfChannels).toBe(1);
    else {
      expect(clip.numberOfChannels, name).toBe(2);
      expect(clip.getChannelData(0)[0]).toBeCloseTo(.5);
      expect(clip.getChannelData(1)[0]).toBeCloseTo(.1);
    }
  }
  await settled();
  const before = asked.length;
  await loopClips(ctx, 'one-market');
  expect(asked.length).toBe(before + 1);
});

it('is kept for the next one who asks, only not a loop on a phone', async () => {
  const { ctx } = desk(); await clip(ctx, 'c.m4a', true); await clip(ctx, 'c.m4a', true); expect(asked).toEqual(['c.m4a']);
  SPARE.phone = true; asked = []; await Promise.all([clip(ctx, 'd.m4a', true), clip(ctx, 'd.m4a', true)]); expect(asked).toEqual(['d.m4a']); await settled(); await clip(ctx, 'd.m4a', true); expect(asked).toEqual(['d.m4a', 'd.m4a']);
  asked = []; await clip(ctx, 'e.m4a'); await settled(); await clip(ctx, 'e.m4a'); expect(asked).toEqual(['e.m4a']);
});
it('lets a silent loop go on a phone, and fetches it anew when it is wanted again; a computer keeps it', async () => {
  /* (the phone first: a computer keeps what it has, also for the next in this list) */ for (const phone of [true, false]) {
    SPARE.phone = phone; const { ctx, now } = desk(), one = new OneSound({ play: vi.fn(), into: () => ({ ctx, to: ctx.createGain() }) } as never), cam = { eye: { x: 0, y: 0, z: 0 }, look: { yaw: 0 } }, wait = (s: number): void => { for (let i = 0; i < s; i++) one.update(1, cam); };
    const inside = (): number => asked.filter((u) => u.includes('one-inside')).length; one.beat('bucket'); wait(1); await settled(); expect(inside(), 'it is on').toBe(1); const on = now.started; expect(on).toBeGreaterThan(0);
    wait(LETS_GO * 2); expect(now.stopped, 'whatever is heard stays').toBe(0);
    one.beat('dark'); wait(LETS_GO - 2); expect(now.stopped).toBe(0); wait(4); expect(now.stopped > 0, phone ? 'a phone lets go' : 'a computer does not').toBe(phone);
    const was = now.started; one.beat('bucket'); wait(1); await settled(); expect(now.started > was, 'again').toBe(phone); asked = [];
  }
});
it('a spoken line is as small as any other clip there', async () => {
  const { ctx } = desk(), played: { length: number }[] = [], source = { set buffer(b: { length: number }) { played.push(b); }, connect() {}, start() {}, stop() {}, addEventListener() {} };
  const voices = new Voices({ ...ctx, createBufferSource: () => source } as never, () => ['line.m4a'], { connect() {} } as never); SPARE.phone = true; await voices.say('q/t.l'); expect(played.map((b) => b.length)).toEqual([LOW]);
});
it('a phone keeps the last lines that were said, and what is ready for later; a computer keeps all', async () => {
  const { ctx } = desk(), source = { connect() {}, start() {}, stop() {}, addEventListener() {} }, made = (): Voices => new Voices({ ...ctx, createBufferSource: () => ({ ...source }) } as never, (id) => [`${id}.m4a`], { connect() {} } as never), lines = Array.from({ length: KEPT + 2 }, (_, i) => `l${i}`);
  for (const phone of [true, false]) {
    SPARE.phone = phone; const v = made(); v.warm(['later']); for (const l of lines) await v.say(l); asked = [];
    await v.say('later'); await v.say(lines.at(-1)!); expect(asked).toEqual([]); await v.say(lines[0]!); expect(asked).toEqual(phone ? ['l0.m4a'] : []);
  }
});
