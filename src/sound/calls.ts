// Small sounds a street makes by itself, one at a time: a bell, a hammer along a beam, a cup put down. No recording: a few tones that die away, and a
// knock or a hiss of noise. Which district has which, and how often, is said in src/districts/heard.ts; src/zone/open/heard.ts plays them.
export interface Call {
  /** [Hz, share, seconds until it is gone]; `to`: it slides to so many times its pitch */ readonly tones?: readonly (readonly [f: number, share: number, long: number])[]; readonly to?: number;
  /** noise through a band: [Hz, share, seconds] */ readonly noise?: readonly [f: number, share: number, long: number]; /** it swells instead of beginning at once (s) */ readonly swell?: number;
  /** by measure: alone and close by they lay between -30 and -54 dB, and the softest were never heard over a street */ readonly level?: number; /** so many blows, so far apart (s) */ readonly times?: readonly [least: number, most: number]; readonly gap?: number;
}
/** The interval between the two bill openings on the train, in seconds. */
export const CANARY_GAP = .21;
const calls = {
  bell: { tones: [[587, 1, 3.4], [1410, .42, 2.2], [2390, .2, 1.1], [293, .3, 2.4]], noise: [3000, .15, .02] },
  'small-bell': { tones: [[1680, 1, 1.1], [4010, .35, .6]], times: [1, 2], gap: .34 },
  'glass-bells': { level: 1.1, tones: [[2620, 1, 1.3], [5480, .3, .7], [3930, .2, .9]], times: [2, 6], gap: .31 },
  /* (a drum some floors up: no edge left on it) */ 'band-above': { level: 2.2, tones: [[62, 1, .4], [93, .5, .26], [186, .14, .12]], noise: [170, .5, .09], times: [8, 14], gap: .46 },
  hammer: { level: 1.5, tones: [[1180, 1, .3], [2950, .45, .16], [5100, .15, .07]], noise: [2600, .8, .03], times: [3, 6], gap: .46 },
  'gold-hammers': { level: 2, tones: [[232, 1, .16], [610, .35, .08]], noise: [1300, .8, .05], times: [4, 8], gap: .31 },
  mallet: { level: 2.6, tones: [[285, 1, .13], [690, .4, .07]], noise: [900, .9, .04], times: [3, 3], gap: .52 },
  wood: { level: 2.4, tones: [[196, 1, .18], [455, .4, .1]], noise: [700, .7, .06], times: [1, 2], gap: .8 },
  cup: { level: 1.5, tones: [[2280, 1, .16], [3730, .5, .12], [5900, .2, .06]], noise: [4200, .5, .015], times: [1, 2], gap: .22 },
  plates: { level: 1.3, tones: [[1890, 1, .2], [2960, .6, .15], [4420, .3, .09]], noise: [3600, .7, .03], times: [2, 5], gap: .17 },
  chopsticks: { level: 1.8, tones: [[1520, 1, .045], [2440, .5, .03]], noise: [3000, .6, .012], times: [4, 8], gap: .13 },
  cleaver: { level: 2, tones: [[158, 1, .1]], noise: [1500, 1, .035], times: [6, 12], gap: .19 },
  sizzle: { level: 1.6, noise: [5200, 1, 2.4], swell: .12 },
  steam: { level: 1.7, noise: [3100, 1, 1.7], swell: .35 },
  broom: { level: 2.6, noise: [2100, 1, .42], swell: .16, times: [3, 6], gap: .95 },
  saw: { level: 3, noise: [1700, 1, .3], swell: .09, times: [5, 9], gap: .42 },
  paper: { level: 1.6, noise: [4300, 1, .06], swell: .01, times: [5, 11], gap: .085 },
  cloth: { level: 4.5, noise: [520, 1, .3], swell: .06, times: [1, 3], gap: .38 },
  pulley: { level: 1.2, tones: [[830, 1, .38], [1665, .45, .3]], to: 1.24, swell: .07, times: [2, 5], gap: .56 },
  rope: { tones: [[174, 1, .5], [351, .6, .42], [530, .3, .3]], to: .86, swell: .12, times: [1, 2], gap: .9 },
  tuning: { tones: [[620, 1, .8], [1248, .3, .7]], to: 2.1, noise: [1900, .7, .9], swell: .2 },
  click: { level: 2.6, tones: [[2050, .7, .02]], noise: [3800, 1, .014] },
  crickets: { level: .9, tones: [[4350, 1, .035], [4720, .5, .03]], times: [9, 22], gap: .058 },
  cluck: { level: 1.3, tones: [[610, 1, .08], [1240, .4, .05]], to: .74, noise: [1500, .25, .03], times: [2, 5], gap: .27 },
  'card-slap': { level: 1.7, noise: [2300, 1, .035], tones: [[240, .5, .05]], times: [1, 3], gap: .7 },
  thud: { level: 1.5, tones: [[47, 1, .9], [94, .5, .5]], noise: [160, .5, .25] },
  siren: { level: 0.8, tones: [[338, 1, 4.6], [507, .35, 4.2]], to: .82, swell: 1.4 },
  drop: { level: 2, tones: [[980, 1, .09], [1490, .5, .05]], to: 1.5, times: [1, 3], gap: .7 },
  // (birds in cages: a trill that falls, two notes that rise, and a soft flutter of wings)
  trill: { level: 1.3, tones: [[3650, 1, .075], [7300, .12, .04]], to: .8, swell: .012, times: [7, 15], gap: .088 },
  chirp: { level: 1.5, tones: [[2550, 1, .1], [5100, .14, .06]], to: 1.42, swell: .014, times: [2, 4], gap: .21 },
  wings: { level: 2, noise: [1150, 1, .055], swell: .012, times: [6, 12], gap: .07 },
  // One bird hopping the length of the perch and answering the sergeant.
  'cage-wings': { noise: [1740, 1, .078], swell: .018, times: [3, 3], gap: .094 },
  'cage-chirp': { level: 1.5, tones: [[2630, 1, .129], [5260, .13, .071]], to: 1.34, swell: .015, times: [2, 2], gap: CANARY_GAP },
  'bath-wash': { noise: [1260, 1, .214], tones: [[257, .08, .12]], to: .78, swell: .048 },
  'bath-drop': { tones: [[862, 1, .068], [1668, .34, .035]], noise: [1780, .36, .024], to: 1.83 },
  // A worn leather glove twists on a wire handle. Thin loose steel
  // strikes the rolled rim a little later, twice in quick succession.
  'pail-wire': { noise: [760, .8, .102], tones: [[474, .33, .12], [962, .12, .084]], to: .71, swell: .018 },
  'pail-blades': { tones: [[528, .47, .24], [1384, .91, .32], [3662, .64, .155], [4904, .2, .07]], noise: [3100, 1.1, .031], times: [2, 2], gap: .048 },
} as const satisfies Record<string, Call>;
export type CallId = keyof typeof calls;
export const CALLS: Readonly<Record<CallId, Call>> = calls;

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext): AudioBuffer { let b = noises.get(ctx); if (!b) { b = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const d = b.getChannelData(0); let s = 1979; for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; } noises.set(ctx, b); } return b; }

/** Plays it into `out` from `when` on, and says when it is over (s, of the context's clock). `dice`: 0 to 1, for the number of blows and how even they are */
export function call(ctx: BaseAudioContext, out: AudioNode, id: CallId, when: number, loud: number, dice: () => number = Math.random): number {
  const { level = 1, tones = [], to = 1, noise: hiss, swell = .003, times = [1, 1], gap = 0 } = CALLS[id], n = times[0] + Math.floor(dice() * (times[1] - times[0] + 1)), tune = .96 + dice() * .08; let end = when;
  const falls = (share: number, long: number, t: number): GainNode => { const g = ctx.createGain(), up = Math.min(swell, long * .6), top = loud * level * share; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(top, t + up); g.gain.exponentialRampToValueAtTime(top * .001, t + long); g.gain.setValueAtTime(0, t + long); g.connect(out); end = Math.max(end, t + long); return g; };
  for (let i = 0; i < n; i++) {
    const t = when + i * gap * (.94 + dice() * .12), k = .7 + dice() * .3;
    for (const [f, share, long] of tones) { const o = ctx.createOscillator(); o.frequency.setValueAtTime(f * tune, t); if (to !== 1) o.frequency.exponentialRampToValueAtTime(f * tune * to, t + long); o.connect(falls(share * k, long, t)); o.start(t); o.stop(t + long + .02); }
    if (hiss) { const [f, share, long] = hiss, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise(ctx); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = .7; s.connect(b); b.connect(falls(share * k, long, t)); s.start(t, dice() * .5, long + .02); }
  }
  return end;
}
