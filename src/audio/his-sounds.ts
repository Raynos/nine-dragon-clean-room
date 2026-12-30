// What a page needs to hear him: the audio, muted for robots and waiting for the first tap, his steps, and the lens as the ear.
// The shared page makes one by itself (page/engine.ts); a page that draws him in a fight (yard/bodies.ts) makes its own. Whoever
// wants none says why (tests/audio/heard.test.ts reads every page).
import { BodySounds, type Fold, type Footfall, type FootPlants, type Moves } from './body-sounds';
import type { Points } from './climb';
import type { Vec3 } from './types';
import { AudioEngine, listenToPage, wantsSilence } from './engine';

/** where the picture is taken from (actors/camera.ts) */
export interface Ear { readonly eye: { x: number; y: number; z: number }; readonly look: { readonly yaw: number } }
export type Heard = Pick<AudioEngine, 'play' | 'loop' | 'setListener' | 'update'>;

export class HisSounds<A extends Heard = AudioEngine> {
  private readonly body: BodySounds;
  /** Called for the street even while the mixer is muted or locked. */
  onStep?: (event: Footfall) => void;
  /** While the mission has a moving support under his feet. */
  onDeckStep?: (event: Footfall) => void;
  /** An eye-level camera takes its motion from the same planted foot. */
  onWeight?: (event: Footfall) => void;
  onLanding?: (event: Footfall) => void;
  catchRain(): (at: Vec3, radius: number) => void { return this.body.catchRain(); }
  private readonly contact = (event: Footfall): void => {
    this.onStep?.(event);
    this.onDeckStep?.(event);
    this.onWeight?.(event);
    if (event.landing) this.onLanding?.(event);
  };
  get breath() { return this.body.breath; }
  /** Rain at a footfall and the source of the breaths, when a body is drawn. */
  constructor(hero: Moves, readonly audio: A, rains?: (x: number, y: number, z: number) => boolean, mouth?: () => Vec3) {
    this.body = new BodySounds(hero,audio,rains,mouth);
  }
  /** in a browser: with an audio engine of its own */
  static open(hero: Moves, tier: ConstructorParameters<typeof AudioEngine>[0], query = new URLSearchParams(location.search)): HisSounds {
    const audio = new AudioEngine(tier); if (wantsSilence(query, navigator.webdriver)) audio.setMuted(true); else listenToPage(audio, document, window);
    return new HisSounds(hero, audio);
  }
  /** once a frame, after the lens has moved */
  update(dt: number, { eye, look }: Ear, feet?: FootPlants | null, wrist?: Vec3, climb?: Points, fold?: Fold): void {
    this.audio.setListener(eye, { x: -Math.sin(look.yaw), y: 0, z: -Math.cos(look.yaw) });
    this.body.update(dt, feet, this.contact, wrist, look.yaw, climb, fold);
    this.audio.update(dt);
  }
}
