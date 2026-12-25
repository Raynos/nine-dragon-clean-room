// The music of the free city. A piece for some minutes and then none for some minutes, by the height he is at; another when two men or a boss are on him.
// Never over a talk or a film, and nothing of it in a mission: those have their own sound (one/beds.ts). What plays where: score.ts.
import type { AudioEngine } from '../audio/engine';
import type { Want } from './deck';
import { Ear } from './ear';
import { made, type render } from './made';
import { HANDS, RANKS } from '../core/hands';
import { SureWorker } from '../core/sure-worker';
import { Music } from './music';
import { FIGHT, PIECES } from './score';
import { streetTune } from './tunes';

type V = { readonly x: number; readonly y: number; readonly z: number };
/** as much of a foe as the music asks for */
export interface Man { readonly alive: boolean; readonly awake: boolean; readonly yielded?: boolean; readonly boss?: unknown; readonly pos: V }
export interface Street { readonly at: V; readonly foes: readonly Man[]; /** a talk, a film or a cover */ readonly quiet: boolean; /** somebody in the street says something */ readonly said?: boolean; /** something else plays a tune close by */ readonly tune?: boolean;
  /** a free place that isn't the city: no calm music and none of the city's bed, only a fight's piece */ readonly apart?: boolean }

/** What the district he is in changes in the city's bed, by layer (src/zone/open/heard.ts says it, src/one/city-bed.ts hears it), and whether the bed has stepped back for a voice */
export const HERE: { bed: Readonly<Partial<Record<string, number>>> | null; low: boolean } = { bed: null, low: false };

/** s: so long a piece, so long none, and none so long when he comes in */
export const PLAYS = 160, RESTS = 200, FIRST = 12;
/** s after a talk or a film before it comes back: the next one may follow at once */
export const BACK = 4;
/** m: a man further off than this is not on him, and nearer than that it is blows */
export const NEAR = 25, BLOWS = 9;
/** s: how long it takes to go: by itself, and for a talk or a film */
const SOFT = 5, SOON = 0.6;
/** By measure (ffmpeg's ebur128, over a whole round): the calm pieces are at -23 LUFS, the fight at -19. A voice is at -21 in its file. The engine adds 0.6 dB to
 *  the music on the way (its sliders take 6.1, its compressors give 6.7), so with this the calm ones lie 7 under a voice and 15 while somebody speaks. The fight's
 *  goes 3 dB lower than that: a foe's warning has to stand 9 dB over it, and the whole keeps 2 dB under full */
export const LEVEL = 0.5, /** and under somebody who speaks in the street */ UNDER = 0.4, /** the fight's piece, against the calm ones */ FIGHTS = 0.7;
/** those who are after him and near */
export const onHim = (s: Pick<Street, 'at' | 'foes'>): { far: number; boss: boolean }[] => s.foes.filter((f) => f.alive && f.awake && !f.yielded).map((f) => ({ far: Math.hypot(f.pos.x - s.at.x, f.pos.y - s.at.y, f.pos.z - s.at.z), boss: !!f.boss })).filter((f) => f.far < NEAR);

export class CityEar {
  private readonly ear = new Ear(); private t = RESTS - FIRST; private plays = false; private back = 0; private fights = false;
  hear(s: Street, dt: number): Want | null {
    const near = onHim(s);
    // (it takes two to begin it, and it stays until the last one)
    this.fights = near.length > 0 && (this.fights || near.length > 1 || near.some((f) => f.boss));
    this.back = s.quiet ? BACK : Math.max(0, this.back - dt);
    const want = this.ear.hear({ height: s.at.y, fight: !this.fights ? 0 : near.some((f) => f.far < BLOWS) ? 2 : 1, quiet: this.back > 0 }, dt);
    if (!want || want.play === FIGHT.play) return want;
    this.t += dt; if (this.t >= (this.plays ? PLAYS : RESTS)) { this.t = 0; this.plays = !this.plays; }
    return this.plays && !s.tune && !s.apart ? want : null;
  }
}

type Layer = ReturnType<typeof render>;
const opens = (): Worker => new Worker(new URL('./made-worker.ts', import.meta.url), { type: 'module' });
/** every layer of the list, asked for at once. Without a worker there is no music: computed here, it would stop the picture */
function ahead(): (name: string, layer: string) => Promise<Layer> {
  /* (on a phone each when it is wanted, by a worker of its own, so that whoever is needed more gets in between) */ if (HANDS.phone) return (name, layer) => new Promise((done, fails) => { const w = new SureWorker(opens, RANKS.music); w.onmessage = ({ data }: MessageEvent<{ x: Layer }>) => { w.terminate(); done(data.x); }; w.onerror = (e) => { w.terminate(); fails(new Error(e.message)); }; w.postMessage([name, layer]); });
  const waiting = new Map<string, { done(x: Layer): void; fails(e: unknown): void }>(), coming = new Map<string, Promise<Layer>>(), w = new SureWorker(opens);
  w.onmessage = ({ data: { id, x } }: MessageEvent<{ id: string; x: Layer }>) => { waiting.get(id)?.done(x); waiting.delete(id); if (!waiting.size) w.terminate(); };
  w.onerror = (e) => { w.terminate(); for (const x of waiting.values()) x.fails(new Error(e.message)); waiting.clear(); };
  for (const p of PIECES) if (p.startsWith('made:')) for (const layer of made(p.slice(5)).layers) {
    const id = `${p.slice(5)} ${layer}`, x = new Promise<Layer>((done, fails) => { waiting.set(id, { done, fails }); }); x.catch(() => undefined); coming.set(id, x); w.postMessage([p.slice(5), layer]);
  }
  return (name, layer) => { const id = `${name} ${layer}`, x = coming.get(id)!; coming.delete(id); return x; };
}

export class CityMusic {
  private readonly ear = new CityEar(); private readonly make = typeof Worker === 'undefined' ? null : ahead(); private ready = false; private loud = 1; private fight = false;
  /** what plays, for a look from outside */ music: Music | null = null;
  constructor(private readonly engine: Pick<AudioEngine, 'into'>) {}
  /** once a picture; null: he is in a mission, or somewhere else */
  update(s: Street | null, dt: number): void {
    if (!this.music) { const to = this.make && this.engine.into('music'); if (!to) return; const m = this.music = new Music(to.ctx, to.to, this.make!, HANDS.phone); m.out.gain.value = LEVEL; void m.ready().then(() => { this.ready = true; }); }
    if (!this.ready) return;
    const want = s && this.ear.hear({ ...s, tune: Math.max(streetTune.loud, streetTune.band) > 0.02 }, dt); this.music.wants(want, !s || s.quiet ? SOON : SOFT);
    /* (with none wanted as it was: it still fades) */ if (want) this.fight = want.play === FIGHT.play; const loud = (s?.said ? UNDER : 1) * (this.fight ? FIGHTS : 1); if (loud !== this.loud) { const down = loud < this.loud; this.loud = loud; this.music.out.gain.setTargetAtTime(LEVEL * loud, this.music.out.context.currentTime, down ? 0.1 : 0.6); }
  }
}
