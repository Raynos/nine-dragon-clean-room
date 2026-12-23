// The music player, to be listened to: where he is, whether they fight, and ten switches by themselves.
//   ?check   plays the ten switches into a file in memory and compares it, sample by sample, with what deck.ts says should be heard
import { Deck, type Want } from '../../src/sound/deck';
import type { Heard } from '../../src/sound/ear';
import { made, render, RATE } from '../../src/sound/made';
import { Music } from '../../src/sound/music';
import { FIGHT, HEIGHTS, PIECES } from '../../src/sound/score';

const $ = (id: string): HTMLElement => document.getElementById(id)!;
const PLACES = ['Deep down', 'In the streets', 'High up'], DOING = ['Nobody about', 'They look for you', 'Fight', 'Silence'];
const now: { place: number; doing: number } = { place: 1, doing: 0 };
const heard = (): Heard => ({ height: [40, 180, 320][now.place], fight: now.doing === 1 ? 1 : now.doing === 2 ? 2 : 0, quiet: now.doing === 3 });

let ctx: AudioContext | null = null, music: Music | null = null, ready = false;
/** the sound may only start at a press */
function wake(): void {
  if (!ctx) { ctx = new AudioContext(); music = new Music(ctx, ctx.destination); void music.ready().then(() => { ready = true; }); }
  void ctx.resume();
}
const buttons: (() => void)[] = [];
function button(to: string, text: string, press: () => void, on?: () => boolean): void {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
  b.onclick = () => { wake(); press(); for (const f of buttons) f(); };
  if (on) { const show = () => b.setAttribute('aria-pressed', String(on())); show(); buttons.push(show); }
  $(to).append(b);
}
let turn = 0;
PLACES.forEach((text, i) => button('where', text, () => { turn++; now.place = i; }, () => now.place === i));
DOING.forEach((text, i) => button('what', text, () => { turn++; now.doing = i; }, () => now.doing === i));
/** place and doing, one after the other */
const TEN: readonly (readonly [number, number])[] = [[2, 0], [2, 2], [2, 3], [0, 0], [0, 2], [0, 1], [1, 3], [1, 0], [1, 2], [2, 3], [2, 0]];
button('all', 'Ten switches', () => {
  const mine = ++turn;
  const go = (n: number): void => { if (mine !== turn || !TEN[n]) return; [now.place, now.doing] = TEN[n]; for (const f of buttons) f(); setTimeout(() => go(n + 1), 7000); };
  go(0);
});

const NAMES = new Map<string, string>([...HEIGHTS.map((h, i) => [h.play, PLACES[i]] as const), [FIGHT.play, 'Fight']]);
let last = performance.now();
function frame(): void {
  const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000); last = t;
  if (music && ctx) {
    if (ready) music.hear(heard(), dt);
    const c = ctx.currentTime, on = music.deck.voices.filter((v) => v.ends > c).map((v) => (v.began > c ? `${NAMES.get(v.play)}: in ${(v.began - c).toFixed(1)} s` : `${NAMES.get(v.play)}: ${Math.round(v.all.at(c) * 100)}%`));
    const text = !ready ? 'One moment' : on.join('  ·  ') || 'Silence';
    if ($('now').textContent !== text) $('now').textContent = text;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (new URLSearchParams(location.search).has('check')) void check().then((r) => { $('now').textContent = r; document.body.dataset.check = r; }, (e: unknown) => { document.body.dataset.check = `BAD ${String(e)}`; });
async function check(): Promise<string> {
  const calm = (n: number): Want => ({ play: HEIGHTS[n].play, up: HEIGHTS[n].up }), loud: Want = { play: FIGHT.play, up: FIGHT.up, now: true };
  const plan: [number, Want | null][] = [[0, calm(1)], [7.3, calm(2)], [15.1, loud], [22.7, null], [31.9, calm(2)], [38.2, calm(0)], [39, loud], [39.9, calm(0)], [40.2, null], [40.9, loud], [41.1, calm(1)]];
  // (each at its own moment, as in the game: said ahead of time, a switch would also undo what had been heard by then. The browser stops at every 128th sample)
  for (const x of plan) x[0] = Math.ceil((x[0] * RATE) / 128) * 128 / RATE;
  const SECS = 50, off = new OfflineAudioContext(1, SECS * RATE, RATE), player = new Music(off, off.destination), deck = new Deck(new Map(PIECES.filter((p) => p.startsWith('made:')).map((p) => [p, made(p.slice(5))])));
  await player.ready();
  // what the numbers say, summed by hand
  // (a browser may begin a piece on a whole sample or between two: either is right, so both are tried)
  const sums = [(b: number) => b, Math.round, Math.ceil, Math.floor].map((begin) => ({ begin, sum: new Float32Array(SECS * RATE) })), raw = new Map<string, Float32Array>();
  for (const p of PIECES) for (const l of made(p.slice(5)).layers) raw.set(`${p} ${l}`, render(p.slice(5), l));
  for (const [n, [t, w]] of plan.entries()) {
    if (n) void off.suspend(t).then(() => { player.want(w, t); void off.resume(); }); else player.want(w, t);
    deck.want(w, t);
    const to = Math.round((plan[n + 1]?.[0] ?? SECS) * RATE);
    for (const { begin, sum } of sums) for (const v of deck.voices) for (const [l, line] of v.layers) {
      const x = raw.get(`${v.play} ${l}`)!, began = begin(v.began * RATE);
      for (let i = Math.max(Math.round(t * RATE), Math.ceil(began)); i < Math.min(to, v.ends * RATE); i++) {
        const at = (i - began) % x.length, k = Math.floor(at), f = at - k;
        sum[i] += (x[k] * (1 - f) + x[(k + 1) % x.length] * f) * v.all.at(i / RATE) * line.at(i / RATE);
      }
    }
  }
  const got = (await off.startRendering()).getChannelData(0);
  let top = 0;
  for (const v of got) top = Math.max(top, Math.abs(v));
  const apart = (sum: Float32Array, from = 0, to = sum.length): number => { let wrong = 0, whole = 0; for (let i = from; i < to; i++) { wrong += (got[i] - sum[i]) ** 2; whole += sum[i] ** 2; } return 10 * Math.log10((wrong + 1e-9) / (whole + 1e-9)); };
  const all = sums.map(({ sum }) => apart(sum)), db = Math.min(...all), best = sums[all.indexOf(db)].sum;
  // (for whoever looks for the fault: how far apart in each second)
  document.body.dataset.seconds = Array.from({ length: SECS }, (_, s) => apart(best, s * RATE, (s + 1) * RATE).toFixed(0)).join(' ');
  document.body.dataset.ways = all.map((x) => x.toFixed(1)).join(' ');
  return `${db < -30 && top < 1 && top > 0.1 ? 'ALL OK' : 'BAD'}: ten switches, ${db.toFixed(1)} dB apart from the numbers, loudest ${top.toFixed(2)}`;
}
