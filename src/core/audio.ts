// Nine Dragon Stack audio engine: everything is synthesised at runtime with
// plain Web Audio nodes (no assets, no AudioWorklet, no ScriptProcessor).
//
// Graph:
//   sfx voices ─▶ sfxWorld ─▶ sfxVol ─┬──────────────▶ master ─▶ glue comp ─▶ limiter ─▶ out
//                                      └▶ sfxSend ─▶ reverb ─▶ master
//   ui voices ──▶ uiVol ─────────────────────────────▶ master
//   music ──────▶ musicVol ─▶ musicDuck ─┬────────────▶ master
//                                        └▶ musicSend ─▶ reverb
//   ambience ───▶ ambVol ─▶ ambDuck ─────┬────────────▶ master
//                                        └▶ ambSend ─▶ reverb

import { Ambience, LOOP_BUS, Rig, buildLoop, levelReverb } from './audio/ambience';
import { Bank } from './audio/bank';
import { Music } from './audio/music';
import { RECIPES } from './audio/sfx';
import { S } from './audio/synth';
import { type AudioStats, LOOP_IDS, type LoopId, MUSIC_MOODS, type MusicMood, type PlayOpts, SFX_IDS, type SfxId, type Vec3 } from './audio/types';
import { VoicePool, clamp, fin, quiet, rand, report, setErrorHook } from './audio/voice';

export { SFX_IDS, LOOP_IDS, MUSIC_MOODS, setErrorHook };
export type { SfxId, LoopId, MusicMood, PlayOpts, AudioStats, Vec3 };

const SFX_CAP = 24;
const RATE_LIMIT = 0.03;
const LOOKAHEAD = 0.15;

interface Volumes {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
}

interface LoopState {
  rig: Rig | null;
  gain: number;
  pitch: number;
  appliedGain: number;
  appliedPitch: number;
  silentSince: number;
}

type Ctor = new (opts?: AudioContextOptions) => AudioContext;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private bank: Bank | null = null;
  private failed = false;
  private everRan = false;
  private userSuspended = false;
  private unlocking: Promise<void> | null = null;

  // graph
  private master!: GainNode;
  private sfxWorld!: GainNode;
  private sfxVol!: GainNode;
  private uiVol!: GainNode;
  private musicVol!: GainNode;
  private musicDuck!: GainNode;
  private ambVol!: GainNode;
  private ambDuck!: GainNode;
  private sfxSend!: GainNode;
  private ambSend!: GainNode;

  private music: Music | null = null;
  private amb: Ambience | null = null;
  private readonly sfx = new VoicePool(SFX_CAP, 'oldest');
  private readonly lastPlay = new Map<SfxId, number>();
  private readonly loops = new Map<LoopId, LoopState>();
  private deadRigs: { rig: Rig; at: number }[] = [];
  private lastDuck = 0;

  // desired state (kept before unlock, applied after)
  private vol: Volumes = { master: 0.9, music: 0.55, sfx: 0.9, ambience: 0.6 };
  private muted = false;
  private mood: MusicMood = 'silence';
  private intensity = 0;
  private ambLevel = 0;
  private reverb = 0.35;
  private lpos: Vec3 = { x: 0, y: 0, z: 0 };
  private lright: Vec3 = { x: 1, y: 0, z: 0 };
  private lfwd: Vec3 = { x: 0, y: 0, z: -1 };

  get unlocked(): boolean {
    return !!this.ctx && this.everRan;
  }

  /** must be called from a user gesture; safe to call repeatedly */
  unlock(): Promise<void> {
    try {
      if (this.failed) return Promise.resolve();
      if (!this.ctx) {
        const C = ((globalThis as { AudioContext?: Ctor }).AudioContext ?? (globalThis as { webkitAudioContext?: Ctor }).webkitAudioContext) as Ctor | undefined;
        if (!C) {
          this.failed = true;
          return Promise.resolve();
        }
        let ctx: AudioContext;
        try {
          ctx = new C({ latencyHint: 'interactive' });
        } catch {
          ctx = new C();
        }
        this.ctx = ctx;
        this.build(ctx);
        this.installGestureRecovery();
      }
      const ctx = this.ctx;
      // iOS: a silent buffer started inside the gesture fully unlocks output
      quiet(() => {
        const b = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
        s.onended = () => quiet(() => s.disconnect());
      });
      this.userSuspended = false;
      if (ctx.state === 'running') {
        this.everRan = true;
        return Promise.resolve();
      }
      if (this.unlocking) return this.unlocking;
      this.unlocking = new Promise<void>((resolve) => {
        const done = () => {
          this.unlocking = null;
          if (ctx.state === 'running') this.everRan = true;
          resolve();
        };
        const timer = setTimeout(done, 1500);
        let p: Promise<void> | undefined;
        try {
          p = ctx.resume();
        } catch (e) {
          report(e);
        }
        if (p && typeof p.then === 'function') {
          p.then(
            () => {
              clearTimeout(timer);
              done();
            },
            () => {
              clearTimeout(timer);
              done();
            },
          );
        } else {
          clearTimeout(timer);
          done();
        }
      });
      return this.unlocking;
    } catch (e) {
      report(e);
      this.failed = true;
      return Promise.resolve();
    }
  }

  private build(ctx: AudioContext): void {
    this.bank = new Bank(ctx);
    const gain = (v: number, to?: AudioNode): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      if (to) g.connect(to);
      return g;
    };
    // master chain: glue compressor -> brickwall-ish limiter
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -18;
    glue.knee.value = 10;
    glue.ratio.value = 3;
    glue.attack.value = 0.006;
    glue.release.value = 0.22;
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -2.5;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.001;
    lim.release.value = 0.12;
    glue.connect(lim);
    lim.connect(ctx.destination);
    this.master = gain(this.muted ? 0 : this.vol.master, glue);

    const verb = ctx.createConvolver();
    verb.normalize = false;
    verb.buffer = this.bank.makeIR(ctx, 2.4);
    const verbRet = gain(0.9, this.master);
    verb.connect(verbRet);

    this.sfxVol = gain(this.vol.sfx, this.master);
    this.sfxWorld = gain(1, this.sfxVol);
    this.sfxSend = gain(this.reverb, verb);
    this.sfxVol.connect(this.sfxSend);
    this.uiVol = gain(this.vol.sfx, this.master);

    this.musicVol = gain(this.vol.music);
    this.musicDuck = gain(1, this.master);
    this.musicVol.connect(this.musicDuck);
    const musicSend = gain(0.3, verb);
    this.musicDuck.connect(musicSend);

    this.ambVol = gain(this.vol.ambience);
    this.ambDuck = gain(1, this.master);
    this.ambVol.connect(this.ambDuck);
    this.ambSend = gain(this.reverb * 0.7, verb);
    this.ambDuck.connect(this.ambSend);

    this.music = new Music(ctx, this.bank, this.musicVol, (m) => {
      if (this.mood === m && m === 'victory') this.setMood('peace');
    });
    this.amb = new Ambience(ctx, this.bank, this.ambVol);

    ctx.onstatechange = () => {
      if (ctx.state === 'running') this.everRan = true;
    };

    const now = ctx.currentTime;
    if (this.mood !== 'silence') this.music.setMood(this.mood, now);
    this.music.target = this.intensity;
    if (this.ambLevel) this.amb.set(this.ambLevel, now);
  }

  /** iOS interruptions (calls, Siri, other audio) leave the context 'interrupted'/'suspended'; recover on the next touch */
  private installGestureRecovery(): void {
    const d = (globalThis as { document?: Document }).document;
    if (!d || typeof d.addEventListener !== 'function') return;
    const kick = () => {
      const ctx = this.ctx;
      if (!ctx || this.userSuspended) return;
      if ((ctx.state as string) !== 'running' && (ctx.state as string) !== 'closed') void this.unlock();
    };
    for (const ev of ['touchend', 'pointerdown', 'keydown']) quiet(() => d.addEventListener(ev, kick, { capture: true, passive: true }));
  }

  private ready(): AudioContext | null {
    const c = this.ctx;
    if (!c || !this.bank || c.state === 'closed') return null;
    return c;
  }

  // ---------------------------------------------------------------- sfx

  play(id: SfxId, opts?: PlayOpts): void {
    try {
      const ctx = this.ready();
      if (!ctx || this.muted || (ctx.state as string) !== 'running') return;
      const rec = RECIPES[id];
      if (!rec) return;
      const now = ctx.currentTime;
      const t = now + Math.max(0, fin(opts?.delay, 0)) + (rec.ui ? 0 : rand(0, 0.006));
      const last = this.lastPlay.get(id);
      if (last !== undefined && Math.abs(t - last) < RATE_LIMIT) return;

      let gain = clamp(fin(opts?.volume, 1), 0, 4) * (rec.g ?? 1);
      const spread = Math.max(0, fin(opts?.spread, rec.sp ?? 0.5));
      const pitch = clamp(fin(opts?.pitch, 1), 0.1, 8) * Math.pow(2, (rand(-1, 1) * spread) / 12);

      let pan = 0;
      let lp = 0;
      const pos = opts?.pos;
      if (pos && !rec.ui && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z)) {
        const dx = pos.x - this.lpos.x, dy = pos.y - this.lpos.y, dz = pos.z - this.lpos.z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const ref = rec.ref ?? 4;
        if (d > ref) gain *= ref / (ref + (d - ref) * 1.0);
        if (d > 0.5) {
          const r = this.lright;
          pan = clamp(((dx * r.x + dz * r.z) / d) * 0.85, -0.85, 0.85);
          const f = this.lfwd;
          const behind = (dx * f.x + dz * f.z) / d < -0.3;
          const far = d > ref * 3 ? 18000 / (1 + (d - ref * 3) / 12) : 20000;
          lp = Math.max(500, behind ? far * 0.45 : far);
          if (lp > 16000) lp = 0;
        }
        if (gain < 0.006) return; // inaudible: don't spend a voice
      }
      this.lastPlay.set(id, t);

      this.sfx.prune(now);
      const v = this.sfx.alloc(ctx, now, t, id, gain);
      let head: AudioNode = v.out;
      if (lp) {
        const f = v.track(ctx.createBiquadFilter());
        f.type = 'lowpass';
        f.frequency.value = lp;
        head.connect(f);
        head = f;
      }
      if (pan && typeof ctx.createStereoPanner === 'function') {
        const p = v.track(ctx.createStereoPanner());
        p.pan.value = pan;
        head.connect(p);
        head = p;
      }
      head.connect(rec.ui ? this.uiVol : this.sfxWorld);
      rec.fn(new S(ctx, this.bank!, v, t, pitch));
      if (rec.duck) this.duck(rec.duck * clamp(gain, 0, 1), t);
    } catch (e) {
      report(e);
    }
  }

  private duck(amount: number, t: number): void {
    if (amount < 0.05 || t - this.lastDuck < 0.08) return;
    this.lastDuck = t;
    const d = 1 - clamp(amount, 0, 0.7);
    for (const g of [this.musicDuck.gain, this.ambDuck.gain]) {
      quiet(() => {
        g.cancelScheduledValues(t);
        g.setTargetAtTime(d, t, 0.015);
        g.setTargetAtTime(1, t + 0.18, 0.35);
      });
    }
  }

  // ---------------------------------------------------------------- loops

  loop(id: LoopId, gain: number, pitch?: number): void {
    try {
      if (!LOOP_BUS[id]) return;
      let st = this.loops.get(id);
      if (!st) {
        st = { rig: null, gain: 0, pitch: 1, appliedGain: -1, appliedPitch: -1, silentSince: 0 };
        this.loops.set(id, st);
      }
      st.gain = clamp(fin(gain, 0), 0, 2);
      if (pitch !== undefined) st.pitch = clamp(fin(pitch, 1), 0.25, 4);
    } catch (e) {
      report(e);
    }
  }

  private updateLoops(ctx: AudioContext, now: number): void {
    for (let i = this.deadRigs.length - 1; i >= 0; i--) {
      if (now > this.deadRigs[i].at) {
        this.deadRigs[i].rig.dispose();
        this.deadRigs.splice(i, 1);
      }
    }
    for (const [id, st] of this.loops) {
      if (st.gain > 0.001 && !st.rig && !this.muted) {
        st.rig = new Rig(ctx, this.bank!, LOOP_BUS[id] === 'amb' ? this.ambVol : this.sfxWorld, 0);
        buildLoop(id, st.rig);
        st.appliedGain = -1;
        st.appliedPitch = -1;
      }
      const r = st.rig;
      if (!r) continue;
      const tc = id === 'charge' || id === 'zip' ? 0.04 : id === 'wind' || id === 'glide' ? 0.1 : 0.3;
      if (Math.abs(st.gain - st.appliedGain) > 0.005) {
        r.out.gain.setTargetAtTime(st.gain, now, st.gain === 0 ? tc * 1.5 : tc);
        st.appliedGain = st.gain;
      }
      if (Math.abs(st.pitch - st.appliedPitch) > 0.005) {
        r.setPitch(st.pitch, now, tc);
        st.appliedPitch = st.pitch;
      }
      if (st.gain <= 0.001) {
        if (!st.silentSince) st.silentSince = now;
        else if (now - st.silentSince > 1.5) {
          r.stop(now + 0.05);
          this.deadRigs.push({ rig: r, at: now + 0.2 });
          st.rig = null;
          st.silentSince = 0;
        }
      } else st.silentSince = 0;
    }
  }

  // ---------------------------------------------------------------- world state

  setListener(pos: Vec3, forward: Vec3): void {
    try {
      if (!pos || !forward) return;
      this.lpos = { x: fin(pos.x, 0), y: fin(pos.y, 0), z: fin(pos.z, 0) };
      let fx = fin(forward.x, 0), fz = fin(forward.z, -1);
      const l = Math.hypot(fx, fz);
      if (l < 1e-4) return;
      fx /= l;
      fz /= l;
      this.lfwd = { x: fx, y: 0, z: fz };
      this.lright = { x: -fz, y: 0, z: fx };
    } catch (e) {
      report(e);
    }
  }

  /** per-city-level ambience bed 1..9; anything else turns the bed off. Also resets the reverb send to the level's default (call setReverb after it to override). */
  setAmbience(cityLevel: number): void {
    try {
      let lv = Number.isFinite(cityLevel) ? Math.round(cityLevel) : 0;
      if (lv < 1 || lv > 9) lv = 0;
      if (lv === this.ambLevel) return; // cheap when called every frame
      this.ambLevel = lv;
      const rv = levelReverb(this.ambLevel);
      if (rv !== undefined) this.setReverb(rv);
      const ctx = this.ready();
      if (ctx && this.amb) this.amb.set(this.ambLevel, ctx.currentTime);
    } catch (e) {
      report(e);
    }
  }

  /** reverb send for sfx + ambience, 0..1 (wells and the sump are echoey) */
  setReverb(amount: number): void {
    try {
      const r = clamp(fin(amount, this.reverb), 0, 1);
      if (Math.abs(r - this.reverb) < 1e-3) return;
      this.reverb = r;
      const ctx = this.ready();
      if (!ctx) return;
      const now = ctx.currentTime;
      this.sfxSend.gain.setTargetAtTime(this.reverb, now, 0.4);
      this.ambSend.gain.setTargetAtTime(this.reverb * 0.7, now, 0.4);
    } catch (e) {
      report(e);
    }
  }

  setMood(mood: MusicMood): void {
    try {
      if (!MUSIC_MOODS.includes(mood)) return;
      this.mood = mood;
      const ctx = this.ready();
      if (ctx && this.music) this.music.setMood(mood, ctx.currentTime);
    } catch (e) {
      report(e);
    }
  }

  get currentMood(): MusicMood {
    return this.mood;
  }

  setIntensity(v: number): void {
    this.intensity = clamp(fin(v, 0), 0, 1);
    if (this.music) this.music.target = this.intensity;
  }

  setVolumes(v: { master?: number; music?: number; sfx?: number; ambience?: number }): void {
    try {
      if (!v) return;
      for (const k of ['master', 'music', 'sfx', 'ambience'] as const) {
        if (v[k] !== undefined) this.vol[k] = clamp(fin(v[k], this.vol[k]), 0, 2);
      }
      this.applyVolumes(0.05);
    } catch (e) {
      report(e);
    }
  }

  setMuted(m: boolean): void {
    this.muted = !!m;
    this.applyVolumes(0.03);
  }

  private appliedVol = '';
  private applyVolumes(tc: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const key = `${this.muted}|${this.vol.master}|${this.vol.music}|${this.vol.sfx}|${this.vol.ambience}`;
    if (key === this.appliedVol) return; // cheap when called every frame
    this.appliedVol = key;
    const now = ctx.currentTime;
    quiet(() => {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol.master, now, tc);
      this.sfxVol.gain.setTargetAtTime(this.vol.sfx, now, tc);
      this.uiVol.gain.setTargetAtTime(this.vol.sfx, now, tc);
      this.musicVol.gain.setTargetAtTime(this.vol.music, now, tc);
      this.ambVol.gain.setTargetAtTime(this.vol.ambience, now, tc);
    });
  }

  /** call when the page is hidden */
  suspend(): void {
    try {
      const ctx = this.ctx;
      if (!ctx) return;
      this.userSuspended = true;
      const p = ctx.suspend();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
      report(e);
    }
  }

  /** call when the page is shown again (iOS may still need a gesture; the next touch recovers it) */
  resume(): void {
    try {
      const ctx = this.ctx;
      if (!ctx) return;
      this.userSuspended = false;
      const p = ctx.resume();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
      report(e);
    }
  }

  /** call every frame: schedules music + ambience ahead, smooths loops, frees finished voices */
  update(dt: number): void {
    try {
      const ctx = this.ready();
      if (!ctx || (ctx.state as string) !== 'running') return;
      this.everRan = true;
      const now = ctx.currentTime;
      const d = clamp(fin(dt, 1 / 60), 0, 0.5);
      // survive frame hitches: look further ahead when frames are long
      const ahead = clamp(d * 1.5 + 0.05, LOOKAHEAD, 0.4);
      this.sfx.prune(now);
      this.music?.tick(now, now + ahead, d);
      this.amb?.tick(now, now + ahead);
      this.updateLoops(ctx, now);
    } catch (e) {
      report(e);
    }
  }

  /** debug / test counters */
  stats(): AudioStats {
    let loops = 0;
    for (const st of this.loops.values()) if (st.rig) loops++;
    return {
      state: this.ctx ? (this.ctx.state as string) : this.failed ? 'unavailable' : 'locked',
      sfxVoices: this.sfx.count,
      musicVoices: this.music?.voices ?? 0,
      ambienceVoices: this.amb?.voices ?? 0,
      loops,
      mood: this.mood,
      ambienceLevel: this.ambLevel,
    };
  }
}

export const audio = new AudioEngine();
