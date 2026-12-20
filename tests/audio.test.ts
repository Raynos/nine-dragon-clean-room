// Audio engine smoke tests against a strict fake Web Audio implementation.
// The fake validates what real browsers throw on (non-finite values, negative
// times, exponential ramps to 0, double start, stop before start) and counts
// connected nodes so leaks show up.

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

// ---------------------------------------------------------------- fake Web Audio

let live = 0; // nodes currently connected to something
let created = 0;
let maxParamEvents = 0;
/** every error the fake raised - the engine swallows them, so collect them here */
const errors: string[] = [];
function fail(e: Error): never {
  errors.push(e.message);
  throw e;
}

class FakeParam {
  value: number;
  events = 0;
  constructor(v: number) {
    this.value = v;
  }
  private ev(v: number, t: number): this {
    if (!Number.isFinite(v)) fail(new TypeError(`non-finite param value ${v}`));
    if (!Number.isFinite(t) || t < 0) fail(new RangeError(`bad time ${t}`));
    this.events++;
    if (this.events > maxParamEvents) maxParamEvents = this.events;
    return this;
  }
  setValueAtTime(v: number, t: number) {
    return this.ev(v, t);
  }
  linearRampToValueAtTime(v: number, t: number) {
    return this.ev(v, t);
  }
  exponentialRampToValueAtTime(v: number, t: number) {
    if (v === 0 || !(Math.abs(v) > 0)) fail(new RangeError('exponential ramp to 0'));
    return this.ev(v, t);
  }
  setTargetAtTime(v: number, t: number, tc: number) {
    if (!(tc > 0) || !Number.isFinite(tc)) fail(new RangeError(`bad timeConstant ${tc}`));
    return this.ev(v, t);
  }
  cancelScheduledValues(t: number) {
    if (!Number.isFinite(t) || t < 0) fail(new RangeError('bad cancel time'));
    return this;
  }
}

class FakeNode {
  private outs = 0;
  numberOfOutputs = 1;
  constructor(public context: FakeCtx) {
    created++;
  }
  connect(dest: unknown) {
    if (!dest) fail(new TypeError('connect to nothing'));
    if (this.outs === 0) live++;
    this.outs++;
    return dest;
  }
  disconnect() {
    if (this.outs > 0) live--;
    this.outs = 0;
  }
}

class FakeSource extends FakeNode {
  started = false;
  stopped = false;
  onended: (() => void) | null = null;
  start(t = 0, offset?: number) {
    if (this.started) fail(new Error('InvalidStateError: start twice'));
    if (!Number.isFinite(t) || t < 0) fail(new RangeError('bad start'));
    if (offset !== undefined && (!Number.isFinite(offset) || offset < 0)) fail(new RangeError('bad offset'));
    this.started = true;
  }
  stop(t = 0) {
    if (!this.started) fail(new Error('InvalidStateError: stop before start'));
    if (!Number.isFinite(t) || t < 0) fail(new RangeError('bad stop'));
    this.stopped = true;
  }
}

class FakeOsc extends FakeSource {
  type = 'sine';
  frequency = new FakeParam(440);
  detune = new FakeParam(0);
}
class FakeBufSrc extends FakeSource {
  buffer: FakeBuffer | null = null;
  loop = false;
  playbackRate = new FakeParam(1);
}
class FakeGain extends FakeNode {
  gain = new FakeParam(1);
}
class FakeFilter extends FakeNode {
  type = 'lowpass';
  frequency = new FakeParam(350);
  Q = new FakeParam(1);
  gain = new FakeParam(0);
  detune = new FakeParam(0);
}
class FakePanner extends FakeNode {
  pan = new FakeParam(0);
}
class FakeDelay extends FakeNode {
  delayTime = new FakeParam(0);
}
class FakeConvolver extends FakeNode {
  buffer: FakeBuffer | null = null;
  normalize = true;
}
class FakeComp extends FakeNode {
  threshold = new FakeParam(-24);
  knee = new FakeParam(30);
  ratio = new FakeParam(12);
  attack = new FakeParam(0.003);
  release = new FakeParam(0.25);
}
class FakeBuffer {
  private data: Float32Array[];
  constructor(public numberOfChannels: number, public length: number, public sampleRate: number) {
    if (length <= 0) fail(new Error('NotSupportedError: zero-length buffer'));
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length));
  }
  get duration() {
    return this.length / this.sampleRate;
  }
  getChannelData(c: number) {
    return this.data[c];
  }
}

let lastCtx: FakeCtx | null = null;

class FakeCtx {
  currentTime = 0;
  sampleRate = 44100; // never assume 48 kHz
  state: string = 'suspended';
  destination: FakeNode;
  onstatechange: (() => void) | null = null;
  constructor() {
    this.destination = new FakeNode(this);
    lastCtx = this;
  }
  resume() {
    this.state = 'running';
    this.onstatechange?.();
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
  createGain() {
    return new FakeGain(this);
  }
  createOscillator() {
    return new FakeOsc(this);
  }
  createBufferSource() {
    return new FakeBufSrc(this);
  }
  createBiquadFilter() {
    return new FakeFilter(this);
  }
  createStereoPanner() {
    return new FakePanner(this);
  }
  createDelay() {
    return new FakeDelay(this);
  }
  createConvolver() {
    return new FakeConvolver(this);
  }
  createDynamicsCompressor() {
    return new FakeComp(this);
  }
  createBuffer(ch: number, len: number, sr: number) {
    return new FakeBuffer(ch, len, sr);
  }
}

const g = globalThis as Record<string, unknown>;

async function freshEngine() {
  const { AudioEngine, setErrorHook } = await import('../src/core/audio');
  setErrorHook((err) => errors.push(String(err instanceof Error ? err.stack : err)));
  const e = new AudioEngine();
  await e.unlock();
  const ctx = lastCtx!;
  const run = (secs: number, dt = 1 / 30, each?: (t: number) => void) => {
    const n = Math.round(secs / dt);
    for (let i = 0; i < n; i++) {
      ctx.currentTime += dt;
      each?.(ctx.currentTime);
      e.update(dt);
    }
  };
  return { e, ctx, run };
}

beforeEach(() => {
  g.AudioContext = FakeCtx;
  live = 0;
  created = 0;
  maxParamEvents = 0;
  errors.length = 0;
});
afterEach(() => {
  expect(errors, errors.slice(0, 5).join('\n')).toEqual([]);
  delete g.AudioContext;
  delete g.webkitAudioContext;
});

describe('audio engine', () => {
  it('is a silent no-op before unlock and without Web Audio', async () => {
    delete g.AudioContext;
    const { AudioEngine, SFX_IDS, MUSIC_MOODS, LOOP_IDS, setErrorHook } = await import('../src/core/audio');
    setErrorHook((err) => errors.push(String(err)));
    const e = new AudioEngine();
    expect(e.unlocked).toBe(false);
    for (const id of SFX_IDS) e.play(id, { pos: { x: 1, y: 2, z: 3 } });
    for (const l of LOOP_IDS) e.loop(l, 1, 1);
    for (const m of MUSIC_MOODS) e.setMood(m);
    e.setAmbience(4);
    e.setIntensity(0.5);
    e.setVolumes({ master: 0.5, music: NaN });
    e.setMuted(true);
    e.setReverb(0.9);
    e.setListener({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 });
    e.suspend();
    e.resume();
    e.update(0.016);
    await e.unlock(); // no AudioContext available at all
    e.play('jian_hit');
    e.update(0.016);
    expect(e.unlocked).toBe(false);
    expect(e.stats().state).toBe('unavailable');
  });

  it('falls back to webkitAudioContext and applies pre-unlock state', async () => {
    delete g.AudioContext;
    g.webkitAudioContext = FakeCtx;
    const { AudioEngine, setErrorHook } = await import('../src/core/audio');
    setErrorHook((err) => errors.push(String(err)));
    const e = new AudioEngine();
    e.setMood('peace');
    e.setAmbience(5);
    await e.unlock();
    await e.unlock(); // repeat is safe
    expect(e.unlocked).toBe(true);
    const ctx = lastCtx!;
    expect(ctx.sampleRate).toBe(44100);
    for (let i = 0; i < 120; i++) {
      ctx.currentTime += 1 / 30;
      e.update(1 / 30);
    }
    expect(e.stats().musicVoices).toBeGreaterThan(0);
    expect(e.stats().ambienceLevel).toBe(5);
  });

  it('plays every SfxId with bounded voices', async () => {
    const { SFX_IDS } = await import('../src/core/audio');
    const { e, run } = await freshEngine();
    e.setListener({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 });
    let maxVoices = 0;
    for (const id of SFX_IDS) {
      e.play(id);
      e.play(id, { pos: { x: Math.random() * 40 - 20, y: 0, z: Math.random() * 40 - 20 }, volume: 0.8, pitch: 1.1, delay: 0.01 });
      maxVoices = Math.max(maxVoices, e.stats().sfxVoices);
      run(0.05);
    }
    expect(maxVoices).toBeLessThanOrEqual(24);
    expect(maxVoices).toBeGreaterThan(0);
  });

  it('caps simultaneous voices, rate-limits repeats and frees nodes', async () => {
    const { SFX_IDS } = await import('../src/core/audio');
    const { e, run } = await freshEngine();
    const base = live;
    for (let i = 0; i < 200; i++) e.play(SFX_IDS[i % SFX_IDS.length]);
    expect(e.stats().sfxVoices).toBe(24);
    run(0.1);
    const before = e.stats().sfxVoices;
    for (let i = 0; i < 10; i++) e.play('step_stone');
    expect(e.stats().sfxVoices - before).toBeLessThanOrEqual(1);
    // far away + garbage options are handled
    e.play('jian_hit', { pos: { x: 1e6, y: 0, z: 0 } });
    e.play('jian_hit', { pos: { x: NaN, y: 0, z: 0 }, volume: NaN, pitch: -3, spread: Infinity, delay: -1 });
    run(8);
    expect(e.stats().sfxVoices).toBe(0);
    expect(live - base).toBeLessThan(5);
  });

  it('runs every loop, then tears them down', async () => {
    const { LOOP_IDS } = await import('../src/core/audio');
    const { e, run } = await freshEngine();
    const base = live;
    for (const l of LOOP_IDS) e.loop(l, 0.8, 1.2);
    run(1, 1 / 60, (t) => {
      for (const l of LOOP_IDS) e.loop(l, 0.5 + 0.3 * Math.sin(t), 1 + 0.5 * Math.sin(t * 2));
    });
    expect(e.stats().loops).toBe(LOOP_IDS.length);
    for (const l of LOOP_IDS) e.loop(l, 0);
    run(3);
    expect(e.stats().loops).toBe(0);
    expect(live - base).toBeLessThan(5);
  });

  it('plays every mood with intensity changes, bounded voices', async () => {
    const { MUSIC_MOODS } = await import('../src/core/audio');
    const { e, run } = await freshEngine();
    let maxMusic = 0;
    let maxLive = 0;
    for (const m of MUSIC_MOODS) {
      e.setMood(m);
      run(6, 1 / 30, (t) => {
        e.setIntensity(0.5 + 0.5 * Math.sin(t));
        maxMusic = Math.max(maxMusic, e.stats().musicVoices);
        maxLive = Math.max(maxLive, live);
      });
    }
    expect(maxMusic).toBeLessThanOrEqual(72);
    expect(maxMusic).toBeGreaterThan(5);
    expect(maxLive).toBeLessThan(1500);
  });

  it('victory returns to peace by itself', async () => {
    const { e, run } = await freshEngine();
    e.setMood('victory');
    run(12);
    expect(e.stats().mood).toBe('peace');
  });

  it('combat at full intensity for a long time stays bounded and clean', async () => {
    const { e, run } = await freshEngine();
    e.setMood('final_boss');
    e.setIntensity(1);
    run(20);
    expect(e.stats().musicVoices).toBeLessThanOrEqual(72);
    e.setMood('silence');
    run(8);
    expect(e.stats().musicVoices).toBe(0);
  });

  it('survives low frame rates and stalls', async () => {
    const { e, ctx, run } = await freshEngine();
    e.setMood('combat');
    e.setIntensity(1);
    run(3, 0.25);
    ctx.currentTime += 5; // tab stalled without update
    e.update(5);
    expect(e.stats().musicVoices).toBeLessThanOrEqual(72);
    run(2, 0.1);
  });

  it('switches through every ambience bed and back off', async () => {
    const { e, run } = await freshEngine();
    const base = live;
    for (const lv of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0, 12, NaN, 4.4]) {
      e.setAmbience(lv);
      run(4);
      expect(e.stats().ambienceVoices).toBeLessThanOrEqual(14);
    }
    expect(e.stats().ambienceLevel).toBe(4);
    e.setAmbience(0);
    run(8);
    expect(e.stats().ambienceVoices).toBe(0);
    expect(live - base).toBeLessThan(5);
  });

  it('handles volumes, mute, reverb, suspend/resume and interruption', async () => {
    const { e, ctx, run } = await freshEngine();
    e.setMood('explore');
    e.setAmbience(1);
    e.setVolumes({ master: 0.7, music: -1, sfx: 5, ambience: NaN });
    e.setReverb(0.8);
    e.setReverb(NaN);
    e.setMuted(true);
    e.play('gong');
    expect(e.stats().sfxVoices).toBe(0);
    e.setMuted(false);
    e.suspend();
    e.play('gong');
    e.update(0.016);
    expect(e.stats().sfxVoices).toBe(0);
    e.resume();
    ctx.state = 'interrupted'; // iOS phone call
    e.play('gong');
    e.update(0.016);
    await e.unlock();
    expect(ctx.state).toBe('running');
    e.play('gong');
    expect(e.stats().sfxVoices).toBe(1);
    run(2);
  });

  it('never piles automation events onto long-lived params', async () => {
    const { LOOP_IDS } = await import('../src/core/audio');
    const { e, run } = await freshEngine();
    e.setMood('combat');
    e.setAmbience(9);
    run(10, 1 / 60, (t) => {
      e.setIntensity(Math.abs(Math.sin(t)));
      e.loop('wind', 0.6, 1);
      e.loop(LOOP_IDS[Math.floor(t) % LOOP_IDS.length], 0.4, 1.1);
      e.setListener({ x: t, y: 0, z: 0 }, { x: Math.sin(t), y: 0, z: Math.cos(t) });
    });
    expect(maxParamEvents).toBeLessThan(400);
    expect(created).toBeGreaterThan(0);
  });
});
