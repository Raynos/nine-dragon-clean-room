// The sound of a page of the game, in three calls: make it, tell it once a frame where the ears are, give it the fight.
import type { CityQuery } from '../city/query';
import type { Fight } from '../combat/fight';
import type { Physics } from '../core/physics';
import { AudioEngine, listenToPage, wantsSilence, type Speaking } from './engine';
import { fightCues } from './fight-cues';
import { Listener } from './place';
import { files, unpack } from './voices/files';
import { Shelf } from './voices/shelf';
import { Teller } from './voices/teller';
import type { Vec3 } from './types';

/** a driven browser is silent by itself, and ?mute=1 is for people; ?rain=0..1 for how hard it rains */
export class PageSound {
  readonly audio: AudioEngine;
  readonly shelf: Shelf;
  /** lines said outside a scene: teller.say('seven.weather', mouth) */
  readonly teller: Teller;
  /** what the street says (town/talk.ts keeps its time) */
  readonly street: Teller;
  /** how hard it rains on the city, 0 to 1: the weather's to say */
  wet: number;
  readonly place: Listener | null;

  constructor(q: URLSearchParams, tier: 'phone' | 'desktop', city?: { where: CityQuery; phys: Physics }) {
    this.audio = new AudioEngine(tier);
    this.audio.setMuted(wantsSilence(q, navigator.webdriver));
    listenToPage(this.audio, document, window);
    this.shelf = new Shelf(files, unpack, tier);
    this.teller = new Teller(this.shelf);
    this.street = new Teller(this.shelf, 0, 'street');
    this.wet = Math.min(1, Math.max(0, Number(q.get('rain') ?? 0.7) || 0));
    this.place = city ? new Listener(city.where, (x, y, z, dx, dy, dz, max) => city.phys.cast(x, y, z, dx, dy, dz, max)?.t ?? null) : null;
  }
  fight(f: Fight): void { fightCues(f, this.audio); }

  /** Once a frame. `running`: false while the game's time stands still. `also`: what a cutscene says (ScenePlayer.speaking) */
  draw(dt: number, eye: Vec3, yaw: number, running = true, also: readonly Speaking[] = []): void {
    const { audio, teller } = this;
    if (this.place) {
      const a = this.place.tick(eye, this.wet);
      audio.setAmbience(a.bed);
      // (in steps: each change leaves an event on three parameters)
      audio.setReverb(Math.round(a.echo * 20) / 20);
      audio.loop('rain', a.rain);
      audio.loop('rain_roof', a.roof);
      audio.loop('rain_far', 0.7 * a.beyond);
    }
    if (running) teller.tick(dt);
    audio.setListener(eye, { x: -Math.sin(yaw), y: 0, z: -Math.cos(yaw) });
    audio.speech([...also, ...teller.speaking(), ...this.street.speaking()], running);
    audio.update(dt);
  }
}
