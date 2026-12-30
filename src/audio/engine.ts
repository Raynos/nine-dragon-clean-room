// The one Web Audio graph. Effects, ambience and music are synthesised from code (ported from V1's
// src/core/audio.ts), and steps, hook, umbrella, doors and falling walls are recorded takes (recorded.ts); speech is clips, streamed in by bank of lines (lines.ts) and placed by speech.ts.
//
//   effects  -> sfxVol -> under -+-> master -> glue comp -> limiter -> out
//                                +-> send -> reverb -> master
//   warnings -> warnVol ----------> master (and reverb): a blow announced steps back far less
//   ui       -> uiVol ------------> master
//   music    -> musicVol -> duck -> under -> master (and a little reverb)
//   ambience -> ambVol -> duck -> under -> master (and reverb)
//   speech   -> speechVol ---------> master (and reverb)
//
// `duck` is the dip under a big effect; `under` is the dip while someone speaks.

import { Ambience, LOOP_BUS, Rig, bedReverb, buildLoop, type BedId } from './ambience';
import type { WorkSound } from './work-sounds';
import { Bank } from './bank';
import { Music } from './music';
import { Recorded } from './recorded';
import { AcrossAir, RoomTone, type SoundRay } from './space';
import { RECIPES } from './sfx';
import { SpeechDesk, type Placed, type Speaking } from './speech';
import { S } from './synth';
import { type AudioStats, LOOP_IDS, type LoopId, MUSIC_MOODS, type MusicMood, type PlayOpts, SFX_IDS, type SfxId, type Stratum, type Vec3 } from './types';
import { type Voice, VoicePool, clamp, fin, quiet, rand, report, setErrorHook } from './voice';

export { SFX_IDS, LOOP_IDS, MUSIC_MOODS, setErrorHook };
export type { SfxId, LoopId, MusicMood, PlayOpts, AudioStats, Vec3, Speaking, Stratum };

/** what plays at once, and how long the reverb is: a phone has less to spend */
const LIMITS = { phone: { sfx: 16, ambience: 8, speech: 3, reverb: 1.4 }, desktop: { sfx: 24, ambience: 14, speech: 6, reverb: 2.4 } } as const;
/** how far the rest steps back: nobody speaks, street talk, the story speaks */
/** (By measure in the running game, 24 December 2026: a line of the story stood 0.1 dB over the blows of the last duel, and has to stand 8 over everything. For the story the
 *  city's bed and its calm music go down by 8 dB of themselves, one/sound.ts, but not for the street) */
const UNDER = { music: [1, 0.5, 0.5], amb: [1, 0.5, 0.6], sfx: [1, 0.7, 0.2], /** a blow announced: he has to hear it all the same */ warn: [1, 1, 0.6] } as const;
/** it stays back this long (s) after a line, so it does not pump between two */
const UNDER_HOLD = 0.6;
const RATE_LIMIT = 0.03;
/** what is left of the music while a heavy blow is announced: 4 dB less */
const HUSH = 0.63;
const LOOKAHEAD = 0.15;

interface Volumes {
  master: number;
  music: number;
  sfx: number;
  ambience: number;
  speech: number;
}

interface LoopState {
  rig: Rig | null;
  gain: number;
  pitch: number;
  pan: number;
  appliedGain: number;
  appliedPitch: number;
  appliedPan: number;
  silentSince: number;
}

/** what iOS takes as the player's leave to make sound: a finger coming up, not going down */
export const GESTURES = ['touchend', 'pointerup', 'mousedown', 'keydown'] as const;

type Ctor = new (opts?: AudioContextOptions) => AudioContext;

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private bank: Bank | null = null;
  private recorded: Recorded | null = null;
  private failed = false;
  private everRan = false;
  private userSuspended = false;
  private unlocking: Promise<void> | null = null;

  // graph
  private master!: GainNode;
  private sfxWorld!: GainNode;
  private sfxVol!: GainNode;
  private uiVol!: GainNode;
  private warnVol!: GainNode;
  private warnUnder!: GainNode;
  private musicVol!: GainNode;
  private musicDuck!: GainNode;
  private ambVol!: GainNode;
  private sheltered = false;
  private streetLevel!: GainNode;
  private streetWall!: BiquadFilterNode;
  private ambDuck!: GainNode;
  private sfxUnder!: GainNode;
  private musicUnder!: GainNode;
  private ambUnder!: GainNode;
  private speechVol!: GainNode;
  private speechSend!: GainNode;
  private sfxSend!: GainNode;
  private ambSend!: GainNode;

  private music: Music | null = null;
  private amb: Ambience | null = null;
  private desk: SpeechDesk | null = null;
  private under: 0 | 1 | 2 = 0;
  private spokeAt = -9;
  private readonly limits: (typeof LIMITS)[keyof typeof LIMITS];
  private readonly sfx: VoicePool;
  private readonly lastPlay = new Map<SfxId, number>();
  private readonly loops = new Map<LoopId, LoopState>();
  private deadRigs: { rig: Rig; at: number }[] = [];
  private lastDuck = 0;

  // desired state (kept before unlock, applied after)
  private vol: Volumes = { master: 0.9, music: 0.55, sfx: 0.9, ambience: 0.6, speech: 1 };
  private muted = false;
  private mood: MusicMood = 'silence';
  private intensity = 0;
  private bed: BedId | null = null;
  workshops = false;
  private reverb = 0.35;
  private walls: SoundRay | null = null;
  private readonly field: AcrossAir;
  private returns: RoomTone | null = null;
  private nextSurvey = 0;
  private surveyLevel = 1;
  private soundRays = 0;
  private readonly fixed: {
    v: Voice; at: Vec3; ref: number; volume: number; gain: number; pan: number; hz: number;
    turn?: AudioParam; filter: AudioParam; next: number;
  }[] = [];
  private lpos: Vec3 = { x: 0, y: 0, z: 0 };
  private lright: Vec3 = { x: 1, y: 0, z: 0 };
  private lfwd: Vec3 = { x: 0, y: 0, z: -1 };

  constructor(tier: keyof typeof LIMITS = 'desktop') {
    this.limits = LIMITS[tier];
    this.field = new AcrossAir(tier === 'phone');
    // A pile of footsteps or impacts should not cut off a warning in flight.
    this.sfx = new VoicePool(this.limits.sfx, 'oldest', tag => tag.startsWith('tell_'));
  }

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
      this.userSuspended = false;
      if (ctx.state === 'running' && this.everRan) return Promise.resolve();
      if (this.unlocking) return this.unlocking;
      // iOS: a silent buffer started inside the gesture fully unlocks output
      quiet(() => {
        const b = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        const s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
        s.onended = () => quiet(() => s.disconnect());
      });
      if (ctx.state === 'running') {
        this.everRan = true;
        return Promise.resolve();
      }
      let resumed: Promise<void>;
      try { resumed = ctx.resume(); }
      catch (e) {
        report(e);
        return Promise.resolve();
      }
      let timer: ReturnType<typeof setTimeout> | undefined;
      this.unlocking = Promise.race([
        Promise.resolve(resumed).catch(() => {}),
        new Promise<void>(resolve => { timer = setTimeout(resolve, 1500); }),
      ]).then(() => {
        clearTimeout(timer);
        this.unlocking = null;
        if (ctx.state === 'running') this.everRan = true;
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
    this.recorded = new Recorded(ctx);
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
    verb.buffer = this.bank.makeIR(ctx, this.limits.reverb);
    const verbRet = gain(0.9, this.master);
    verb.connect(verbRet);

    this.sfxUnder = gain(1, this.master);
    this.sfxVol = gain(this.vol.sfx, this.sfxUnder);
    this.sfxWorld = gain(1, this.sfxVol);
    this.sfxSend = gain(this.reverb, verb);
    this.sfxUnder.connect(this.sfxSend);
    this.warnUnder = gain(1, this.master);
    this.warnUnder.connect(this.sfxSend);
    this.warnVol = gain(this.vol.sfx, this.warnUnder);
    this.uiVol = gain(this.vol.sfx, this.master);

    this.musicVol = gain(this.vol.music);
    this.musicUnder = gain(1, this.master);
    this.musicDuck = gain(1, this.musicUnder);
    this.musicVol.connect(this.musicDuck);
    const musicSend = gain(0.3, verb);
    this.musicUnder.connect(musicSend);

    this.ambVol = gain(this.vol.ambience);
    this.ambUnder = gain(1, this.master);
    this.ambDuck = gain(1, this.ambUnder);
    // A closed shop still transmits the bass of the street through its walls.
    // The zero-dB shelf is transparent outside. Keep speech, music, and the
    // local sounds of hands and feet off this path.
    this.streetLevel = gain(this.sheltered ? .43 : 1, this.ambDuck);
    this.streetWall = ctx.createBiquadFilter();
    this.streetWall.type = 'highshelf';
    this.streetWall.frequency.value = 740;
    this.streetWall.gain.value = this.sheltered ? -17 : 0;
    this.ambVol.connect(this.streetWall);
    this.streetWall.connect(this.streetLevel);
    this.ambSend = gain(this.reverb * 0.7, verb);
    this.ambUnder.connect(this.ambSend);

    this.speechVol = gain(this.vol.speech, this.master);
    this.speechSend = gain(this.reverb * 0.35, verb); // a voice in the same room, still easy to follow
    this.speechVol.connect(this.speechSend);
    this.desk = new SpeechDesk(ctx, this.speechVol, this.limits.speech, (at, main) => this.placeVoice(at, main));

    this.music = new Music(ctx, this.bank, this.musicVol, (m) => {
      if (this.mood === m && m === 'victory') this.setMood('peace');
    });
    this.amb = new Ambience(ctx, this.bank, this.ambVol, this.limits.ambience);

    ctx.onstatechange = () => {
      if (ctx.state === 'running') this.everRan = true;
    };

    const now = ctx.currentTime;
    if (this.mood !== 'silence') this.music.setMood(this.mood, now);
    this.music.target = this.intensity;
    this.amb.set(this.bed, now);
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
    for (const ev of GESTURES) quiet(() => d.addEventListener(ev, kick, { capture: true, passive: true }));
  }

  private ready(): AudioContext | null {
    const c = this.ctx;
    if (!c || !this.bank || c.state === 'closed') return null;
    return c;
  }

  // ---------------------------------------------------------------- sfx

  /** A visible event can give the recording time to arrive before the sound. */
  prepare(...ids: SfxId[]): void {
    if (!this.muted && this.recorded) for (const id of ids) this.recorded.fetch(id);
  }

  play(id: SfxId, opts?: PlayOpts): void {
    try {
      const ctx = this.ready();
      if (!ctx || this.muted || this.userSuspended || (ctx.state as string) !== 'running') return;
      const rec = RECIPES[id];
      if (!rec) return;
      const now = ctx.currentTime;
      const t = now + Math.max(0, fin(opts?.delay, 0)) + (rec.ui ? 0 : rand(0, 0.006));
      const last = this.lastPlay.get(id);
      if (last !== undefined && Math.abs(t - last) < RATE_LIMIT) return;

      let gain = clamp(fin(opts?.volume, 1), 0, 4) * (rec.g ?? 1);
      const spread = Math.max(0, fin(opts?.spread, rec.sp ?? 0.5));
      const pitch = clamp(fin(opts?.pitch, 1), 0.1, 8) * Math.pow(2, (rand(-1, 1) * spread) / 12);

      let pan = rec.ui ? 0 : clamp(fin(opts?.pan, 0), -1, 1);
      const volume = gain;
      let lp = 0;
      const pos = opts?.pos;
      const placed = pos && !rec.ui && Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z);
      const fixed = placed && rec.fixed;
      if (placed) {
        const p = this.hear(pos, rec.ref ?? 4, 1, !id.startsWith('tell_'), fixed);
        gain *= p.gain; pan = p.pan; lp = p.lp;
        if (gain < 0.006) return; // inaudible: don't spend a voice
      }
      this.lastPlay.set(id, t);

      this.sfx.prune(now);
      const v = this.sfx.alloc(ctx, now, t, id, gain);
      let head: AudioNode = v.out;
      let filter: AudioParam | undefined, turn: AudioParam | undefined;
      if (lp || fixed) {
        const f = v.track(ctx.createBiquadFilter());
        f.type = 'lowpass';
        filter = f.frequency;
        filter.value = lp || 20000;
        head.connect(f);
        head = f;
      }
      if ((pan || fixed) && typeof ctx.createStereoPanner === 'function') {
        const p = v.track(ctx.createStereoPanner());
        p.pan.value = pan;
        turn = p.pan;
        head.connect(p);
        head = p;
      }
      head.connect(rec.ui ? this.uiVol : id.startsWith('tell_') ? this.warnVol : this.sfxWorld);
      if (!this.recorded?.play(id, v, t, pitch)) rec.fn(new S(ctx, this.bank!, v, t, pitch));
      if (fixed && filter) this.fixed.push({
        v, at: { x: pos.x, y: pos.y, z: pos.z }, ref: rec.ref ?? 4, volume, gain, pan,
        hz: lp || 20000, turn, filter, next: t + .032,
      });
      if (rec.duck) this.duck(rec.duck * clamp(gain, 0, 1), t);
      if (opts?.hush) this.hush(opts.hush, t);
    } catch (e) {
      report(e);
    }
  }

  /** a way in for a part that brings sounds of its own (one/sound.ts): volume, mute and the dip under speech hold for them too. Null until there is sound */
  into(bus: 'sfx' | 'ambience' | 'music'): { ctx: AudioContext; to: AudioNode } | null { return this.ctx && this.everRan ? { ctx: this.ctx, to: bus === 'sfx' ? this.sfxWorld : bus === 'music' ? this.musicVol : this.ambVol } : null; }

  /** Both door transitions can happen while an outside sound is playing. */
  inside(closed: boolean): void {
    if (closed === this.sheltered) return;
    this.sheltered = closed;
    if (!this.streetWall) return;
    const now = this.ctx!.currentTime, through = closed ? .067 : .125;
    this.streetLevel.gain.setTargetAtTime(closed ? .43 : 1, now, through);
    this.streetWall.gain.setTargetAtTime(closed ? -17 : 0, now, through);
  }

  /** A short parameter glide carries each fixed sound between surveys.
   * Never touch a stolen voice's gain once its fade has begun. */
  private directions(now: number): void {
    for (let i = this.fixed.length - 1; i >= 0; i--) {
      const s = this.fixed[i];
      if (s.v.killed || now >= s.v.end) { this.fixed.splice(i, 1); continue; }
      if (now < s.next) continue;
      s.next = now + .032;
      const p = this.hear(s.at, s.ref, 1, true, true), gain = p.gain * s.volume, hz = p.lp || 20000;
      if (Math.abs(p.pan - s.pan) > .008) s.turn?.setTargetAtTime(s.pan = p.pan, now, .024);
      if (Math.abs(gain - s.gain) > .003) s.v.out.gain.setTargetAtTime(s.gain = gain, now, .043);
      if (Math.abs(hz - s.hz) > 35) s.filter.setTargetAtTime(s.hz = hz, now, .056);
    }
  }

  /** `ref`: full loudness up to here (m); `fall`: how fast it goes after that */
  private hear(pos: Vec3, ref: number, fall: number, obstruct = true, fixed = false): Placed {
    const dx = pos.x - this.lpos.x, dy = pos.y - this.lpos.y, dz = pos.z - this.lpos.z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    const gain = d > ref ? ref / (ref + (d - ref) * fall) : 1;
    if (d <= 0.5) return { gain, pan: 0, lp: 0 };
    const r = this.lright, f = this.lfwd;
    const pan = clamp(((dx * r.x + dz * r.z) / d) * 0.85, -0.85, 0.85);
    const behind = (dx * f.x + dz * f.z) / d < -0.3;
    const far = d > ref * 3 ? 18000 / (1 + (d - ref * 3) / 12) : 20000;
    const lp = Math.max(500, behind ? far * 0.45 : far);
    // The far field includes thunder and fireworks. The room replaces
    // the street mesh and would leave holes in a cast against the city.
    if (this.sheltered && fixed && d >= 20) return { gain: gain * .33, pan, lp: Math.min(lp, 780) };
    if (obstruct && this.walls && this.soundRays < 16 && d >= .85 && (d < 55 || fixed)) {
      this.soundRays++;
      // For distant fireworks and thunder only survey the final stretch
      // of the path, where a roof, wall or lintel can shelter the ear.
      const b = d < 55 ? pos : {
        x: this.lpos.x + 45 * dx / d, y: this.lpos.y + 45 * dy / d, z: this.lpos.z + 45 * dz / d,
      };
      const closed = this.field.blocked(this.walls, this.lpos, b);
      if (closed) return { gain: gain * (1 - .58 * closed), pan, lp: Math.min(lp, 8700 - closed * 6880) };
    }
    return { gain, pan, lp: lp > 16000 ? 0 : lp };
  }
  private placeVoice(at: Vec3 | null, main: boolean): Placed {
    if (!at) return { gain: 1, pan: 0, lp: 0 };
    if (!main) return this.hear(at, 2.5, 1.2);
    // the story's lines come from where they are said, but are never lost to distance or a turned back
    const p = this.hear(at, 6, 0.5, false);
    return { gain: Math.max(0.6, p.gain), pan: p.pan * 0.6, lp: 0 };
  }

  // ---------------------------------------------------------------- speech

  /** Once a frame: every line that is on, and where it is. `running`: false while the game's time stands still. */
  speech(list: readonly Speaking[], running = true): void {
    try {
      const ctx = this.ready();
      if (!ctx || !this.desk || this.userSuspended || (ctx.state as string) !== 'running') return;
      const now = ctx.currentTime;
      this.desk.frame(list, running, now);
      const is = this.vol.speech > 0 ? this.desk.speaking : 0;
      this.steps(this.vol.speech === 0 ? 0 : is, now, this.vol.speech === 0);
    } catch (e) {
      report(e);
    }
  }
  /** Once a frame, for voices that have a sound line of their own (the page's, talk/voice.ts): 2 while the story speaks, 1 while somebody in the street does, else 0. All the rest steps back for them, and comes back softly */
  yields(to: 0 | 1 | 2): void {
    try {
      const ctx = this.ready();
      if (ctx && !this.userSuspended && (ctx.state as string) === 'running') this.steps(to, ctx.currentTime);
    } catch (e) {
      report(e);
    }
  }
  private steps(is: 0 | 1 | 2, now: number, atOnce = false): void {
    if (is) this.spokeAt = now;
    const under = atOnce || is >= this.under || now - this.spokeAt > UNDER_HOLD ? is : this.under;
    if (under === this.under) return;
    const tc = under > this.under ? 0.07 : 0.45;
    this.under = under;
    for (const [g, v] of [[this.musicUnder, UNDER.music], [this.ambUnder, UNDER.amb], [this.sfxUnder, UNDER.sfx], [this.warnUnder, UNDER.warn]] as const) g.gain.setTargetAtTime(v[under], now, tc);
  }
  /** seconds from the graph's clock to the ear, where the browser says: lips wait for it (a Bluetooth headset is far behind) */
  get latency(): number {
    const c = this.ctx as (AudioContext & { outputLatency?: number }) | null;
    return c ? clamp(fin(c.outputLatency, 0) || fin(c.baseLatency, 0), 0, 0.4) : 0;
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

  /** the music steps back about 4 dB for so long (s), and is back 0.3 s later */
  private hush(secs: number, t: number): void {
    const g = this.musicDuck.gain;
    quiet(() => {
      g.cancelScheduledValues(t);
      g.setTargetAtTime(HUSH, t, 0.015);
      g.setTargetAtTime(1, t + clamp(fin(secs, 0), 0, 2), 0.1);
    });
  }

  // ---------------------------------------------------------------- loops

  loop(id: LoopId, gain: number, pitch?: number, pan = 0): void {
    try {
      if (!LOOP_BUS[id]) return;
      let st = this.loops.get(id);
      if (!st) {
        st = { rig: null, gain: 0, pitch: 1, pan: 0, appliedGain: -1, appliedPitch: -1, appliedPan: 0, silentSince: 0 };
        this.loops.set(id, st);
      }
      st.gain = clamp(fin(gain, 0), 0, 2);
      st.pan = clamp(fin(pan, 0), -1, 1);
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
        st.appliedPan = 0;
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
      if (Math.abs(st.pan - st.appliedPan) > .01) {
        r.setPan(st.pan, now, tc);
        st.appliedPan = st.pan;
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

  /** Geometry lives with the place. A late release from a previous scene
   *  must never unplug the current one or cast against its freed world. */
  acoustics(ray: SoundRay): () => void {
    this.walls = ray;
    this.nextSurvey = 0;
    return () => {
      if (this.walls !== ray) return;
      this.walls = null;
      this.surveyLevel = 1;
      if (this.ctx && this.returns) {
        this.returns.silence(this.ctx.currentTime);
        this.tail(this.ctx.currentTime);
      }
    };
  }

  private tail(now: number): void {
    const amount = this.reverb * this.surveyLevel;
    this.sfxSend.gain.setTargetAtTime(amount, now, .33);
    this.ambSend.gain.setTargetAtTime(amount * .7, now, .33);
    this.speechSend.gain.setTargetAtTime(amount * .35, now, .33);
  }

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

  /** A physical source in the district bed. Speech ducks these alongside
   * rain and room tone. Combat voices have their own reserved pool. */
  work(id: WorkSound, pos: Vec3, gain: number, pitch = 1): void {
    if (!this.amb || this.muted || !this.vol.ambience || this.ctx?.state !== 'running') return;
    const p=this.hear(pos,5,1.35);
    if (p.gain*gain < .019) return;
    this.amb.nearby(id,p.gain*gain,p.pan,p.lp,pitch);
  }

  /** the bed of the District or stratum the hero is in, or none; it crosses over by itself. Also sets the reverb to that bed's. */
  setAmbience(id: BedId | null): void {
    try {
      if (id === this.bed) return; // cheap when called every frame
      this.bed = id;
      if (id) this.setReverb(bedReverb(id));
      const ctx = this.ready();
      if (ctx && this.amb) this.amb.set(id, ctx.currentTime);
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
      this.tail(ctx.currentTime);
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

  setVolumes(v: Partial<Volumes>): void {
    try {
      for (const k of ['master', 'music', 'sfx', 'ambience', 'speech'] as const) {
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
    const key = `${this.muted}|${this.vol.master}|${this.vol.music}|${this.vol.sfx}|${this.vol.ambience}|${this.vol.speech}`;
    if (key === this.appliedVol) return; // cheap when called every frame
    this.appliedVol = key;
    const now = ctx.currentTime;
    quiet(() => {
      this.master.gain.setTargetAtTime(this.muted ? 0 : this.vol.master, now, tc);
      this.sfxVol.gain.setTargetAtTime(this.vol.sfx, now, tc);
      this.uiVol.gain.setTargetAtTime(this.vol.sfx, now, tc);
      this.warnVol.gain.setTargetAtTime(this.vol.sfx, now, tc);
      this.musicVol.gain.setTargetAtTime(this.vol.music, now, tc);
      this.ambVol.gain.setTargetAtTime(this.vol.ambience, now, tc);
      this.speechVol.gain.setTargetAtTime(this.vol.speech, now, tc);
    });
  }

  /** call when the page is hidden */
  suspend(): void {
    try {
      this.userSuspended = true;
      const ctx = this.ctx;
      if (!ctx) return;
      const p = ctx.suspend();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {
      report(e);
    }
  }

  /** call when the page is shown again (iOS may still need a gesture; the next touch recovers it) */
  resume(): void {
    try {
      this.userSuspended = false;
      const ctx = this.ctx;
      if (!ctx) return;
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
      if (!ctx || this.userSuspended || (ctx.state as string) !== 'running') return;
      this.everRan = true;
      const now = ctx.currentTime;
      const d = clamp(fin(dt, 1 / 60), 0, 0.5);
      this.soundRays = 0;
      if (this.walls && !this.muted && now >= this.nextSurvey) {
        this.nextSurvey = now + (this.limits === LIMITS.phone ? .16 : .106);
        this.returns ??= new RoomTone(ctx, this.sfxUnder, this.speechVol, this.master, this.field);
        this.field.measure(this.walls, this.lpos, this.lright);
        this.returns.set(now);
        if (Math.abs(this.surveyLevel - this.field.diffuse) > .015) {
          this.surveyLevel = this.field.diffuse;
          this.tail(now);
        }
      }
      // survive frame hitches: look further ahead when frames are long
      const ahead = clamp(d * 1.5 + 0.05, LOOKAHEAD, 0.4);
      this.sfx.prune(now);
      this.directions(now);
      this.music?.tick(now, now + ahead, d);
      this.amb?.tick(now, now + ahead, this.workshops);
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
      ambience: this.bed,
      speech: this.desk?.count ?? 0,
    };
  }
}

/** no sound from anything that is not a person playing: tests, captures, other agents' browsers */
export const wantsSilence = (q: URLSearchParams, automated: boolean): boolean => automated || q.get('mute') === '1';

/** Pages with a title wait for the confirmed choice. A touch during loading or in Settings is not a start. */
export function listenToPage(a: AudioEngine, doc: Document, win: Window, after?: string): void {
  const first = () => {
    if (doc.visibilityState === 'hidden') return;
    void a.unlock().then(() => { if (a.unlocked) for (const ev of GESTURES) doc.removeEventListener(ev, first, true); });
  };
  const arm = () => {
    for (const ev of GESTURES) doc.addEventListener(ev, first, { capture: true, passive: true });
    // The title dispatches synchronously inside the click. Preserve iOS's gesture.
    // A direct start (?go=1) still waits for a real touch or key.
    if (after && win.navigator?.userActivation?.isActive !== false) first();
  };
  if (after) doc.addEventListener(after, arm, { once: true });
  else arm();
  const seen = () => { if (doc.visibilityState === 'hidden') a.suspend(); else a.resume(); };
  doc.addEventListener('visibilitychange', seen);
  // (Safari can put a page away, and bring it back from its cache, without the event above)
  win.addEventListener('pagehide', () => a.suspend());
  win.addEventListener('pageshow', seen);
}
