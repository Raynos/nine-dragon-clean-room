// Recorded takes (src/sound/files/effects) in place of the synthesised sound of the same name, so that every page that has the engine
// has them. The first time a sound is wanted its takes are fetched, and until they are there the synthesised one plays. As loud as
// the synthesised one was, by their loudest tenth of a second (steps, hook and umbrella louder: those could hardly be heard).
import { takes } from '../sound/book';
import { clip } from '../sound/loops';
import { another } from '../sound/play';
import type { Voice } from './voice';
import type { SfxId } from './types';

/** which take, and how much louder it must be made (dB) */
export const RECORDED: Partial<Record<SfxId, readonly [take: string, lift: number]>> = {
  step_stone: ['step-stone', 6.2], step_wet: ['step-water', 4.8], step_wood: ['step-wood', 3.7], step_metal: ['step-metal', 7.2], step_tile: ['step-tile', 6.8], step_dirt: ['step-dirt', 7.6],
  land_heavy: ['land-stone', 4.1], grapple_fire: ['hook-throw', -4.9], grapple_hit: ['hook-bite', -0.8], grapple_zip: ['hook-reel', -9.9], umbrella_open: ['umbrella-open', -3.7],
  blade_air: ['sword-swing', 1], blade_cut: ['sword-hit', -1.5], blade_clash: ['sword-clash', -1],
  'cabin-seal': ['door-steel', .3],
  'cabin-shift': ['cabin-shift', 3],
  'cabin-strap': ['cabin-strap', 1],
  'cabin-lapel': ['cabin-lapel', 1.5],
  'lantern-paper': ['lantern-paper', 0],
  'wet-snap': ['wet-snap', 1],
  shutter: ['shutter', 3],
  'bath-wave': ['bath-wave', 0], 'bath-paper': ['bath-paper', 0], 'bath-drip': ['bath-drip', 0],
  'kite-red': ['kite-red', 4.6], 'kite-jade': ['kite-jade', 2.1],
  'sky-burst': ['sky-burst', 1.5], 'sky-spark': ['sky-spark', 2.6],
  'sky-red': ['sky-red', 2.0], 'sky-jade': ['sky-jade', 1.3],
  'bay-peal': ['bay-peal', 1.8], 'bay-roll': ['bay-roll', 1.6],
  'umbrella-strain': ['umbrella-strain', 3.5],
  'umbrella-fold': ['umbrella-fold', 3.5],
  'umbrella-belt': ['umbrella-belt', 5],
  duel_breath: ['one-duel_breath', 3], duel_touch: ['one-duel_touch', 4], duel_roll: ['one-duel_roll', 3], duel_point: ['one-duel_point', 4],
  door: ['door-steel', 0.3], lift: ['lift-run', 8.1], wall_crack: ['wall-crack', 1.4], wall_fall: ['wall-fall', -1.0], tower_fall: ['tower-fall', -1.4],
  ui_tap: ['menu-move', 6.3], ui_confirm: ['menu-pick', 5.8], ui_close: ['menu-back', 1.5],
};
/** wanted at once by whoever moves: fetched as soon as there is sound at all */
const FIRST: readonly SfxId[] = ['step_stone', 'land_heavy', 'grapple_fire', 'grapple_hit', 'grapple_zip', 'umbrella_open', 'cabin-seal'];

export class Recorded {
  private readonly got = new Map<SfxId, readonly AudioBuffer[]>(); private readonly asked = new Set<SfxId>(); private readonly last = new Map<SfxId, number>();
  constructor(private readonly ctx: AudioContext) { for (const id of FIRST) this.fetch(id); }
  fetch(id: SfxId): void {
    const r = RECORDED[id];
    if (!r || this.asked.has(id) || typeof this.ctx.decodeAudioData !== 'function') return;
    this.asked.add(id);
    // (with no net the synthesised one goes on playing, and nobody is told)
    Promise.all(takes('effects', r[0]).map((url) => clip(this.ctx, url))).then((all) => { if (all.length) this.got.set(id, all); }).catch(() => {});
  }
  /** false while there is no take yet: play the synthesised one */
  play(id: SfxId, v: Voice, t: number, pitch: number): boolean {
    if (id === 'cabin-slide' || id === 'cabin-seal') {
      this.fetch('cabin-shift');
      this.fetch('cabin-strap');
      this.fetch('cabin-lapel');
    }
    // Give the passing sleeves the climb from the lower rail to load.
    if (id === 'lantern-catch') {
      this.fetch('lantern-paper');
      this.fetch('wet-snap');
      this.fetch('sky-burst');
      this.fetch('sky-red');
      this.fetch('sky-jade');
      this.fetch('sky-spark');
      this.fetch('kite-red');
      this.fetch('kite-jade');
    }
    if (id === 'umbrella_open') {
      this.fetch('umbrella-strain');
      this.fetch('umbrella-fold');
      this.fetch('umbrella-belt');
    }
    const r = RECORDED[id];
    if (!r) return false;
    const all = this.got.get(id);
    if (!all) {
      this.fetch(id);
      // Start preparing the contact layers when the first guard or cut starts.
      if (id === 'blade_air') { this.fetch('blade_cut'); this.fetch('blade_clash'); }
      return false;
    }
    const n = another(all.length, this.last.get(id) ?? -1, Math.random()), source = this.ctx.createBufferSource(), level = v.track(this.ctx.createGain());
    this.last.set(id, n);
    source.buffer = all[n]; source.playbackRate.value = pitch; level.gain.value = 10 ** (r[1] / 20);
    source.connect(level); level.connect(v.out);
    v.run(source, t, t + all[n].duration / pitch + 0.02);
    return true;
  }
}
