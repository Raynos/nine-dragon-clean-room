// The gangs call out while they fight him: as they see him, as a heavy blow comes, as one of theirs goes down, as one gives up. Seldom, one at a time and
// each from where he stands. A line of the story goes before all of it: while one is up nobody calls, and whoever is calling stops. The words are in
// ../aside/gangs.ts; the files come one by one, each when it is first called (src/talk/clips.ts), and one that comes too late is not heard.
import type { Foe } from '../../foes/foe';
import { clip } from '../../sound/loops';
import { takesOf } from '../../talk/clips';
import { CALLS, callOf, throatOf, type Call } from '../aside/gangs';
import type { Part } from '../open';

/** s between two calls, at least and at most; how often one is made at all when there is a reason; s after its reason it is too late for one (a blow is over soon; whoever has seen him may shout a little later) */
const PAUSE = [3.5, 7] as const, OFTEN: Readonly<Record<Call, number>> = { sees: .9, helps: .8, blow: .22, falls: .5, wins: .4, gives: .7 }, LATE: Readonly<Record<Call, number>> = { sees: 1.8, helps: 1.2, blow: .6, falls: 1.2, wins: 1.5, gives: 1.8 };
/** m: half as loud from here, and not at all from there */
const HALF = 9, FAR = 30, LOUD = .85, /** so near to one of them, the list of the calls comes (3 KB). No call itself does before it is made */ SOON = 40;
/** these have no voice: they are no people, or none any more */
const DUMB: ReadonlySet<string> = new Set(['hound', 'gundrone', 'hopper']);

export default {
  id: 'calls',
  begin(o) {
    if (o.inside || !o.audio) return; const { fight, game, audio } = o, last = new Map<Call, number>(); let wait = 0, over = false, turn = 0, now: { source: AudioBufferSourceNode; gain: GainNode; ctx: AudioContext } | null = null;
    const quiet = (): boolean => !!game.saying || !!game.line || !!o.film || !!o.voice?.busy, hush = (): void => { const was = now; now = null; if (!was) return; was.gain.gain.setTargetAtTime(0, was.ctx.currentTime, .04); was.source.stop(was.ctx.currentTime + .2); };
    const far = (f: Foe): number => Math.hypot(f.pos.x - game.hero.pos.x, f.pos.y - game.hero.pos.y, f.pos.z - game.hero.pos.z), can = (f: Foe, m = FAR): boolean => !DUMB.has(f.kind.id) && f.rank !== 'boss' && far(f) < m;
    const plays = (f: Foe, buffer: AudioBuffer): void => {
      const out = audio.into('sfx'); if (!out) return; const { ctx, to } = out, { eye, look: { yaw } } = game.cam, x = f.pos.x - eye.x, z = f.pos.z - eye.z, d = Math.hypot(x, z); hush();
      const source = ctx.createBufferSource(), side = ctx.createStereoPanner(), gain = ctx.createGain(); source.buffer = buffer; side.pan.value = Math.max(-.7, Math.min(.7, (x * Math.cos(yaw) - z * Math.sin(yaw)) / Math.max(4, d))); gain.gain.value = LOUD / (1 + (far(f) / HALF) ** 2);
      source.connect(side).connect(gain).connect(to); source.start(); const it = { source, gain, ctx }; now = it; source.onended = () => { gain.disconnect(); if (now === it) now = null; };
    };
    const calls = (f: Foe | undefined, call: Call): void => {
      if (!f || wait > 0 || now || quiet() || !can(f) || Math.random() > OFTEN[call]) return; const out = audio.into('sfx'); if (!out) return;
      wait = PAUSE[0] + Math.random() * (PAUSE[1] - PAUSE[0]); /* (never the same words twice running) */ const n = ((last.get(call) ?? turn++) + 1) % CALLS[call].length, at = performance.now(); last.set(call, n);
      void (async () => {
        const { roleOf, lookIn } = await import('../../yard/bodies'), [url] = await takesOf(callOf(throatOf(roleOf(f.kind.id, f.id, lookIn(f)).params, f.id), call, n)); if (!url) return;
        const buffer = await clip(out.ctx, url); if (!over && !quiet() && performance.now() - at < LATE[call] * 1000) plays(f, buffer);
      })().catch(() => {});
    };
    /** the nearest who can still shout */
    const nearest = (of: (f: Foe) => boolean = () => true): Foe | undefined => fight.foes.filter((f) => f.alive && f.awake && !f.yielded && can(f) && of(f)).sort((a, b) => far(a) - far(b))[0];
    const deaf = fight.on((e) => {
      if (over) return;
      if (e.type === 'wake') calls(nearest((f) => f.den === e.den), 'sees'); else if (e.type === 'called') calls(e.foe, 'helps'); else if (e.type === 'tell') { if (e.tell.strikeAt - e.tell.t0 > .7) calls(e.tell.foe, 'blow'); }
      else if (e.type === 'kill') { if (e.cause === 'hero') calls(nearest((f) => f !== e.foe), 'falls'); } else if (e.type === 'hero_down') calls(e.tell?.foe ?? nearest(), 'wins'); else if (e.type === 'hurt') { if (e.amount > fight.fighter.maxHp * .15) calls(e.tell.foe, 'wins'); }
      else if (e.type === 'give_up') { wait = Math.min(wait, 0); calls(e.foe, 'gives'); }
    });
    let had = false, look = 0; const lists = (): void => { had = true; void import('../../yard/bodies').then(() => takesOf(callOf('hard', 'sees', 0))).catch(() => {}); };
    return { tick(dt) { wait -= dt; if (now && quiet()) hush(); if (!had && (look -= dt) < 0) { look = 1; if (fight.foes.some((f) => f.alive && can(f, SOON))) lists(); } }, end() { over = true; deaf(); hush(); } };
  },
} satisfies Part;
