// The audio engine on a strict stand-in for Web Audio (fake.ts). Ported from V1's tests/audio.test.ts; speech is new.
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { count, errors, FakeBuffer, FakeCtx, made, type FakeBufSrc } from './fake';

const g = globalThis as Record<string, unknown>;

const strata = ['floor', 'metro', 'old-streets', 'maze', 'roads', 'roofs', 'heights'] as const;

async function freshEngine(tier: 'phone' | 'desktop' = 'desktop') {
  const { AudioEngine, setErrorHook } = await import('../../src/audio/engine');
  setErrorHook((err) => errors.push(String(err instanceof Error ? err.stack : err)));
  const e = new AudioEngine(tier);
  await e.unlock();
  const ctx = made.ctx!;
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
  count.live = 0;
  count.created = 0;
  count.maxParamEvents = 0;
  errors.length = 0;
});
afterEach(() => {
  expect(errors, errors.slice(0, 5).join('\n')).toEqual([]);
  delete g.AudioContext;
  delete g.webkitAudioContext;
});

describe('audio engine', () => {
  it('puts the rinse on the low side, lets a world position take precedence and centres the UI', async () => {
    const { e, ctx } = await freshEngine();
    const start = ctx.createStereoPanner.bind(ctx);
    const heard: ReturnType<typeof start>[] = [];
    ctx.createStereoPanner = () => { const p = start(); heard.push(p); return p; };
    e.setListener({x:0,y:0,z:0}, {x:0,y:0,z:-1});
    e.play('bath-wave', {pan:-.26});
    e.play('bath-paper', {pan:1.1});
    e.play('bath-drip', {pan:1, pos:{x:-1,y:0,z:0}});
    e.play('ui_confirm', {pan:.19});
    expect(heard.map(p => p.pan.value)).toEqual([-.26, 1, -.85]);
  });
  it('puts the street behind the door, including a peal already travelling across the room', async () => {
    const { e, ctx, run } = await freshEngine();
    const start = ctx.createBiquadFilter.bind(ctx);
    const heard: ReturnType<typeof start>[] = [];
    ctx.createBiquadFilter = () => { const p = start(); heard.push(p); return p; };
    const amb = e.into('ambience')!.to as unknown as { gain: { value: number } };
    const before = amb.gain.value;
    e.setListener({x:0,y:250,z:0}, {x:0,y:0,z:-1});
    e.play('bay-peal',{pos:{x:50,y:270,z:-140}});
    const roll = heard[0].frequency;
    expect(roll.value).toBeGreaterThan(16000);
    e.inside(true);
    run(.25);
    expect(roll.target).toBeGreaterThan(300);
    expect(roll.target).toBeLessThan(1200);
    // The shelter is separate from the player's own volume controls.
    expect(amb.gain.value).toBe(before);
    heard.length = 0;
    e.play('blade_wood',{pos:{x:.4,y:250,z:-1}});
    expect(heard[0].frequency.value).toBeGreaterThan(16000);
    const steady = roll.events;
    run(.25, 1/60, () => e.inside(true));
    expect(roll.events).toBe(steady);
    e.inside(false);
    run(.25);
    expect(roll.target).toBeGreaterThan(16000);
    expect(amb.gain.value).toBe(before);
  });
  it('hears an existing sky burst cross the head as the player turns, stopping at the end of the sound', async () => {
    const { e, ctx, run } = await freshEngine();
    const pan = ctx.createStereoPanner.bind(ctx);
    const heard: ReturnType<typeof pan>[] = [];
    ctx.createStereoPanner = () => { const p = pan(); heard.push(p); return p; };
    const ear = { x: 0, y: 250, z: 0 }, at = { x: 42, y: 285, z: 0 };
    e.setListener(ear, { x: 0, y: 0, z: -1 });
    e.play('sky-burst', { pos: at });
    const slider = heard[0].pan;
    expect(slider.value).toBeGreaterThan(.52);
    // The caller's position may be a shared scratch vector.
    at.x *= -1;
    e.setListener(ear, { x: 0, y: 0, z: 1 }); run(.25);
    expect(slider.target).toBeLessThan(-.52);
    const events = slider.events;
    run(3.8);
    e.setListener(ear, { x: 0, y: 0, z: -1 }); run(.3);
    expect(slider.events).toBe(events);
  });
  it('surveys only the active city, keeps warnings clear, and retires all ray queries on exit', async () => {
    const { e, run } = await freshEngine();
    let calls = 0, stale = 0;
    const old = e.acoustics(() => { stale++; return null; });
    const leave = e.acoustics(() => { calls++; return { t: 1.5, nx: -1, ny: 0, nz: 0 }; });
    old();
    run(.32);
    expect(calls).toBeGreaterThanOrEqual(22);
    expect(calls).toBeLessThan(44);
    const sample = calls;
    const pos = { x: 5, y: 0, z: 0 };
    e.play('tell_arc', { pos });
    expect(calls).toBe(sample);
    e.play('jian_hit', { pos });
    expect(calls).toBe(sample + 2);
    leave();
    run(.4);
    e.play('step_wood', { pos });
    expect(calls).toBe(sample + 2);
    expect(stale).toBe(0);
  });

  it('is a silent no-op before unlock and without Web Audio', async () => {
    delete g.AudioContext;
    const { AudioEngine, SFX_IDS, MUSIC_MOODS, LOOP_IDS, setErrorHook } = await import('../../src/audio/engine');
    setErrorHook((err) => errors.push(String(err)));
    const e = new AudioEngine();
    expect(e.unlocked).toBe(false);
    for (const id of SFX_IDS) e.play(id, { pos: { x: 1, y: 2, z: 3 } });
    for (const l of LOOP_IDS) e.loop(l, 1, 1);
    for (const m of MUSIC_MOODS) e.setMood(m);
    e.setAmbience('maze');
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
    const { AudioEngine, setErrorHook } = await import('../../src/audio/engine');
    setErrorHook((err) => errors.push(String(err)));
    const e = new AudioEngine();
    e.setMood('peace');
    e.setAmbience('roofs');
    await e.unlock();
    await e.unlock(); // repeat is safe
    expect(e.unlocked).toBe(true);
    const ctx = made.ctx!;
    expect(ctx.sampleRate).toBe(44100);
    for (let i = 0; i < 120; i++) {
      ctx.currentTime += 1 / 30;
      e.update(1 / 30);
    }
    expect(e.stats().musicVoices).toBeGreaterThan(0);
    expect(e.stats().ambience).toBe('roofs');
  });

  it('no layer of any sound is absurdly loud: a strength and a pitch are both plain numbers, and swapping them is easy', async () => {
    const { SFX_IDS } = await import('../../src/audio/engine');
    const { S } = await import('../../src/audio/synth');
    const { e, run } = await freshEngine(), real = S.prototype.env, loud: string[] = [];
    let now = '';
    S.prototype.env = function (g, t, a, peak, ...rest) { if (!(peak <= 20)) loud.push(`${now} ${peak}`); return real.call(this, g, t, a, peak, ...rest); };
    try { for (const id of SFX_IDS) { now = id; e.play(id); run(0.05); } } finally { S.prototype.env = real; }
    expect(loud).toEqual([]);
  });

  it('plays every SfxId with bounded voices', async () => {
    const { SFX_IDS } = await import('../../src/audio/engine');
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
    const { SFX_IDS } = await import('../../src/audio/engine');
    const { e, run } = await freshEngine();
    const base = count.live;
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
    expect(count.live - base).toBeLessThan(5);
  });

  it('keeps an active attack warning through a burst of ordinary effects', async () => {
    const { SFX_IDS } = await import('../../src/audio/engine');
    const { e, ctx } = await freshEngine('phone');
    const { sfx } = e as unknown as { sfx: { live: { tag: string; killed: boolean }[] } };
    e.play('tell_shot', { pos: { x: 0, y: 0, z: 7 } });
    const warning = sfx.live[0];
    expect(warning.tag).toBe('tell_shot');
    ctx.currentTime += .02;
    for (const id of SFX_IDS.filter(id => !id.startsWith('tell_')).slice(0, 20)) e.play(id);
    expect(sfx.live).toContain(warning);
    expect(warning.killed).toBe(false);
    expect(e.stats().sfxVoices).toBe(16);
  });

  it('crosses the overhead wind without changing total power or scheduling repeated targets', async () => {
    const { e, run } = await freshEngine('phone');
    type Panel = { side: number; param: { target: number; events: number } };
    const { loops } = e as unknown as { loops: Map<string, { rig: { panels: Panel[] } }> };
    e.loop('glide', .4, 1, -1);
    run(.2);
    const panels = loops.get('glide')!.rig.panels;
    expect(panels).toHaveLength(2);
    const left = panels.find(p => p.side < 0)!.param, right = panels.find(p => p.side > 0)!.param;
    expect(left.target).toBeGreaterThan(right.target);
    run(.4, 1 / 60, () => e.loop('glide', .4, 1, -.998));
    expect(left.events).toBe(1);
    e.loop('glide', .4, 1, 7);
    run(.1);
    expect(right.target).toBeGreaterThan(left.target);
    expect(left.target ** 2 + right.target ** 2).toBeCloseTo(2);
    e.loop('glide', .4, 1, NaN);
    run(.1);
    expect(left.target).toBe(1);
    expect(right.target).toBe(1);
  });

  it('runs every loop, then tears them down', async () => {
    const { LOOP_IDS } = await import('../../src/audio/engine');
    const { e, run } = await freshEngine();
    const base = count.live;
    for (const l of LOOP_IDS) e.loop(l, 0.8, 1.2);
    run(1, 1 / 60, (t) => {
      for (const l of LOOP_IDS) e.loop(l, 0.5 + 0.3 * Math.sin(t), 1 + 0.5 * Math.sin(t * 2));
    });
    expect(e.stats().loops).toBe(LOOP_IDS.length);
    for (const l of LOOP_IDS) e.loop(l, 0);
    run(3);
    expect(e.stats().loops).toBe(0);
    expect(count.live - base).toBeLessThan(5);
  });

  it('plays every mood with intensity changes, bounded voices', async () => {
    const { MUSIC_MOODS } = await import('../../src/audio/engine');
    const { e, run } = await freshEngine();
    let maxMusic = 0;
    let maxLive = 0;
    for (const m of MUSIC_MOODS) {
      e.setMood(m);
      run(6, 1 / 30, (t) => {
        e.setIntensity(0.5 + 0.5 * Math.sin(t));
        maxMusic = Math.max(maxMusic, e.stats().musicVoices);
        maxLive = Math.max(maxLive, count.live);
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

  it('places all eight workshop sounds on the limited ambient bus, leaving combat and speech free', async () => {
    const {e, run}=await freshEngine('phone'), base=count.live;
    const {WORK_SOUNDS}=await import('../../src/audio/work-sounds');
    e.setAmbience('dragon-gate-square');
    const play=()=>{for(const sound of Object.keys(WORK_SOUNDS) as (keyof typeof WORK_SOUNDS)[])
      e.work(sound,{x:4,y:1,z:5},.7);};
    play();
    expect(e.stats().ambienceVoices).toBe(8);
    play();
    expect(e.stats().ambienceVoices).toBe(8);
    expect(e.stats().speech).toBe(0);
    e.setAmbience(null);
    run(8);
    expect(e.stats().ambienceVoices).toBe(0);
    expect(count.live-base).toBeLessThan(5);
    e.setAmbience('taiping-ward');
    e.setVolumes({ambience:0});play();
    expect(e.stats().ambienceVoices).toBe(0);
  });

  it('switches through every ambience bed and back off', async () => {
    const { e, run } = await freshEngine();
    const base = count.live;
    for (const id of [...strata, null, 'maze'] as const) {
      e.setAmbience(id);
      run(4);
      expect(e.stats().ambienceVoices).toBeLessThanOrEqual(14);
    }
    expect(e.stats().ambience).toBe('maze');
    e.setAmbience(null);
    run(8);
    expect(e.stats().ambienceVoices).toBe(0);
    expect(count.live - base).toBeLessThan(5);
  });

  it('handles volumes, mute, reverb, suspend/resume and interruption', async () => {
    const { e, ctx, run } = await freshEngine();
    e.setMood('explore');
    e.setAmbience('floor');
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
    const { LOOP_IDS } = await import('../../src/audio/engine');
    const { e, run } = await freshEngine();
    e.setMood('combat');
    e.setAmbience('heights');
    run(10, 1 / 60, (t) => {
      e.setIntensity(Math.abs(Math.sin(t)));
      e.loop('wind', 0.6, 1);
      e.loop(LOOP_IDS[Math.floor(t) % LOOP_IDS.length], 0.4, 1.1);
      e.setListener({ x: t, y: 0, z: 0 }, { x: Math.sin(t), y: 0, z: Math.cos(t) });
    });
    expect(count.maxParamEvents).toBeLessThan(400);
    expect(count.created).toBeGreaterThan(0);
  });

  it('a phone plays fewer voices at once', async () => {
    const { SFX_IDS } = await import('../../src/audio/engine');
    const { e } = await freshEngine('phone');
    for (let i = 0; i < 100; i++) e.play(SFX_IDS[i % SFX_IDS.length]);
    expect(e.stats().sfxVoices).toBe(16);
  });
});

describe('speech', () => {
  const clip = (secs: number) => new FakeBuffer(1, Math.round(44100 * secs), 44100) as unknown as AudioBuffer;
  const here = { x: 0, y: 0, z: -2 };
  const starts = () => made.ctx!.started.filter((s) => (s as FakeBufSrc).buffer === null || ((s as FakeBufSrc).buffer?.length ?? 1) > 1);

  it('follows the caller: starts once, stops when the line is gone, comes back in the middle', async () => {
    const { e, ctx, run } = await freshEngine();
    const base = count.live, buf = clip(4);
    let t = 0;
    const line = (dt: number) => { t += dt; e.speech([{ key: 'a', buf, t, at: here, main: true }]); };
    const n0 = ctx.started.length;
    run(1, 1 / 30, () => line(1 / 30));
    expect(ctx.started.length - n0).toBe(1);
    expect(e.stats().speech).toBe(1);
    // the game stands still: no sound, and it goes on from where it was
    run(2, 1 / 30, () => e.speech([{ key: 'a', buf, t, at: here, main: true }], false));
    expect(e.stats().speech).toBe(0);
    run(0.5, 1 / 30, () => line(1 / 30));
    expect(ctx.started.length - n0).toBe(2);
    expect(ctx.started.at(-1)!.from).toBeCloseTo(1 + 1 / 30, 2);
    // a jump in time: started again at the new place
    t = 3;
    line(0);
    expect(ctx.started.at(-1)!.from).toBeCloseTo(3, 5);
    // skipped
    e.speech([]);
    run(1, 1 / 30, () => e.speech([]));
    expect(e.stats().speech).toBe(0);
    expect(count.live).toBe(base);
    expect(starts().length).toBeGreaterThan(0);
  });

  it('keeps the first word through a 227 ms draw, while explicit seeks still restart the take', async () => {
    const { e, ctx } = await freshEngine();
    const buf = clip(4), n = ctx.started.length;
    const say = (t: number) => e.speech([{ key: 'arrival/shan.window', buf, t, at: here, main: true }]);
    say(.01);
    ctx.currentTime += .227;
    say(.027);
    ctx.currentTime += .016;
    say(.127);
    for (let i=1; i<=9; i++) {
      ctx.currentTime += 1/60;
      say(.127 + i/30);
    }
    expect(ctx.started.length - n).toBe(1);
    say(.21);
    expect(ctx.started.length - n).toBe(2);
    expect(ctx.started.at(-1)!.from).toBeCloseTo(.21);
    say(.81);
    expect(ctx.started.length - n).toBe(3);
    expect(ctx.started.at(-1)!.from).toBeCloseTo(.81);
  });

  it('a slow frame rate does not restart it, a stall does, once', async () => {
    const { e, ctx, run } = await freshEngine();
    const buf = clip(20);
    let t = 0;
    const n0 = ctx.started.length;
    run(6, 0.09, () => { t += 0.09 + (Math.random() - 0.5) * 0.05; e.speech([{ key: 'a', buf, t: (t = Math.min(t, 19)), at: here, main: true }]); });
    const drifted = ctx.started.length - n0;
    expect(drifted).toBeLessThanOrEqual(4);
    ctx.currentTime += 3;
    e.speech([{ key: 'a', buf, t, at: here, main: true }]);
    expect(ctx.started.length - n0).toBe(drifted + 1);
  });

  it('the music makes room for the warning of a heavy blow, and is back 0.3 s after it; the rain stays as it is', async () => {
    const { e, ctx } = await freshEngine(), said: string[] = [];
    const mix = e as unknown as Record<'musicDuck' | 'ambDuck', { gain: { setTargetAtTime(v: number, t: number, k: number): void } }>;
    for (const id of ['musicDuck', 'ambDuck'] as const) mix[id].gain.setTargetAtTime = (v, t, k) => { said.push(`${id} ${v < 1 ? 'down' : 'up'} at ${(t - ctx.currentTime).toFixed(1)}, there in ${(k * 3).toFixed(2)}`); };
    e.play('tell_leap', { spread: 0 });
    expect(said).toEqual([]);
    ctx.currentTime += 1;
    e.play('tell_leap', { hush: 0.5 });
    expect(said).toEqual(['musicDuck down at 0.0, there in 0.04', 'musicDuck up at 0.5, there in 0.30']);
  });
  it('music, ambience and effects step back for the story and for the street, and come back', async () => {
    const { e, run } = await freshEngine();
    const gains = e as unknown as Record<'musicUnder' | 'ambUnder' | 'sfxUnder', { gain: { target: number | null } }>;
    const buf = clip(9);
    let t = 0;
    run(0.2, 1 / 30, () => e.speech([{ key: 's', buf, t: (t += 1 / 30), at: here, main: false }]));
    expect(gains.musicUnder.gain.target).toBe(0.5);
    run(0.2, 1 / 30, () => e.speech([{ key: 'm', buf, t: (t += 1 / 30), at: here, main: true }]));
    expect(gains.musicUnder.gain.target).toBe(0.5);
    expect(gains.ambUnder.gain.target).toBe(0.6);
    expect(gains.sfxUnder.gain.target).toBe(0.2);
    // it waits a moment, so the music does not pump between two lines
    run(0.4, 1 / 30, () => e.speech([]));
    expect(gains.musicUnder.gain.target).toBe(0.5);
    run(0.5, 1 / 30, () => e.speech([]));
    expect(gains.musicUnder.gain.target).toBe(1);
  });

  it('does the same for voices with a sound line of their own, and a blow announced steps back far less', async () => {
    const { e, run } = await freshEngine(), gains = e as unknown as Record<'musicUnder' | 'ambUnder' | 'sfxUnder', { gain: { target: number | null } }>, all = () => [gains.musicUnder.gain.target, gains.ambUnder.gain.target, gains.sfxUnder.gain.target];
    run(0.2, 1 / 30, () => e.yields(1)); const street = all(); run(0.2, 1 / 30, () => e.yields(2)); const story = all(); expect(story[2]).toBeLessThan(street[2]!); for (const v of [...street, ...story]) expect(v).toBeLessThan(1);
    run(0.4, 1 / 30, () => e.yields(0)); expect(all()).toEqual(story); run(0.5, 1 / 30, () => e.yields(0)); expect(all()).toEqual([1, 1, 1]);
    const { warnUnder } = e as unknown as { warnUnder: { gain: { target: number | null } } }; run(0.2, 1 / 30, () => e.yields(2)); expect(warnUnder.gain.target).toBeGreaterThan(2 * all()[2]!);
  });

  it('releases the other buses when the player mutes speech while keeping the line in sync', async () => {
    const { e, ctx, run } = await freshEngine();
    const mix = e as unknown as Record<'musicUnder' | 'ambUnder' | 'sfxUnder', { gain: { target: number | null } }>;
    const buf = clip(2), main = true, key = 'talk';
    const speak = (t: number) => e.speech([{ key, buf, main, t, at: here }]);
    const before = ctx.started.length;
    speak(0);
    expect(mix.musicUnder.gain.target).toBe(.5);
    e.setVolumes({ speech: 0 });
    run(.25, 1 / 60, speak);
    expect([mix.musicUnder.gain.target, mix.ambUnder.gain.target, mix.sfxUnder.gain.target]).toEqual([1, 1, 1]);
    e.setVolumes({ speech: 1 });
    run(.25, 1 / 60, speak);
    expect(ctx.started.length - before).toBe(1);
    expect(mix.musicUnder.gain.target).toBe(.5);
  });

  it('a phone speaks three lines at once, the story first, then the nearest', async () => {
    const { e, ctx } = await freshEngine('phone');
    const talk = (key: string, z: number, main = false) => ({ key, buf: clip(5 + z), t: 0, at: { x: 0, y: 0, z: -z }, main });
    const n0 = ctx.started.length;
    e.speech([talk('far', 9), talk('near', 2), talk('mid', 5), talk('farther', 12), talk('story', 30, true)]);
    expect(e.stats().speech).toBe(3);
    expect(ctx.started.slice(n0).map((s) => Math.round((s as FakeBufSrc).buffer!.duration) - 5)).toEqual([30, 2, 5]);
  });

  it('a speaker, a helmet and a mask come and go without a trace; only a hall rings on, and not into a pause', async () => {
    const { e, run } = await freshEngine(), base = count.live, buf = clip(1);
    for (const through of ['speaker', 'helmet', 'mask'] as const) for (const pause of [false, true]) {
      let t = 0;
      run(0.5, 1 / 30, () => e.speech([{ key: 'a', buf, t: (t += 1 / 30), at: here, main: true, through, breaks: true }]));
      expect(count.live).toBeGreaterThan(base + 6);
      run(0.5, 1 / 30, () => e.speech([], !pause));
      const ringing = count.live > base;
      expect(ringing, `${through} ${pause}`).toBe(through === 'speaker' && !pause);
      run(2, 1 / 30, () => e.speech([]));
      expect(count.live).toBe(base);
    }
    expect(errors).toEqual([]);
  });

  it('a line whose file is not there costs nothing', async () => {
    const { e } = await freshEngine();
    e.speech([{ key: 'a', buf: null, t: 1, at: here, main: true }]);
    expect(e.stats().speech).toBe(0);
  });
});

describe('the page', () => {
  const doc = () => {
    const on = new Map<string, Set<() => void>>();
    return { visibilityState: 'visible', on, fire: (ev: string) => { for (const f of [...(on.get(ev) ?? [])]) f(); },
      addEventListener: (ev: string, f: () => void) => { if (!on.has(ev)) on.set(ev, new Set()); on.get(ev)!.add(f); },
      removeEventListener: (ev: string, f: () => void) => { on.get(ev)?.delete(f); } };
  };
  it('keeps the title silent until the confirmed choice and unlocks in that same gesture', async () => {
    const { AudioEngine, listenToPage } = await import('../../src/audio/engine');
    const PLAY = 'nine-dragon:play';
    const e = new AudioEngine('phone'), d = doc(), w = doc();
    made.ctx = null;
    listenToPage(e, d as unknown as Document, w as unknown as Window, PLAY);
    for (const event of ['touchend', 'pointerup', 'mousedown', 'keydown', 'visibilitychange']) d.fire(event);
    w.fire('pageshow');
    expect(made.ctx).toBeNull();
    d.fire(PLAY);
    expect(made.ctx).not.toBeNull();
    await new Promise((r) => setTimeout(r));
    expect(e.unlocked).toBe(true);
    expect(d.on.get('touchend')?.size).toBe(0);
  });

  it('makes no context until a finger lifts, then stops and starts with the page', async () => {
    const { AudioEngine, listenToPage } = await import('../../src/audio/engine');
    const e = new AudioEngine('phone'), d = doc(), w = doc();
    made.ctx = null;
    listenToPage(e, d as unknown as Document, w as unknown as Window);
    expect(made.ctx).toBe(null);
    d.fire('pointerdown'); // iOS does not count this one
    expect(made.ctx).toBe(null);
    d.fire('touchend');
    await new Promise((r) => setTimeout(r));
    const ctx = made.ctx! as FakeCtx;
    expect(e.unlocked).toBe(true);
    d.visibilityState = 'hidden'; d.fire('visibilitychange');
    expect(ctx.state).toBe('suspended');
    d.visibilityState = 'visible'; d.fire('visibilitychange');
    expect(ctx.state).toBe('running');
    w.fire('pagehide');
    expect(ctx.state).toBe('suspended');
    d.visibilityState = 'hidden';
    w.fire('pageshow');
    expect(ctx.state).toBe('suspended');
    d.visibilityState = 'visible';
    w.fire('pageshow');
    expect(ctx.state).toBe('running');
  });

  it('retries a failed initial context resume from the next genuine gesture', async () => {
    const { AudioEngine, listenToPage, setErrorHook } = await import('../../src/audio/engine');
    const d = doc(), w = doc();
    class FirstResumeFails extends FakeCtx {
      tries = 0;
      override resume() {
        if (!this.tries++) throw Error('audio device interrupted during unlock');
        return super.resume();
      }
    }
    g.AudioContext = FirstResumeFails;
    made.ctx = null;
    const e = new AudioEngine('phone');
    const interrupted: unknown[] = [];
    setErrorHook(e => interrupted.push(e));
    listenToPage(e, d as unknown as Document, w as unknown as Window);
    d.fire('touchend');
    await Promise.resolve();
    expect(e.unlocked).toBe(false);
    d.fire('touchend');
    await new Promise(resolve => setTimeout(resolve));
    expect(e.unlocked).toBe(true);
    expect((made.ctx! as FirstResumeFails).tries).toBe(2);
    expect(interrupted).toEqual([expect.objectContaining({ message: 'audio device interrupted during unlock' })]);
    setErrorHook(e => errors.push(String(e)));
  });
  it('is silent for anything automated', async () => {
    const { wantsSilence } = await import('../../src/audio/engine');
    expect(wantsSilence(new URLSearchParams(''), true)).toBe(true);
    expect(wantsSilence(new URLSearchParams('mute=1'), false)).toBe(true);
    expect(wantsSilence(new URLSearchParams(''), false)).toBe(false);
  });
});
