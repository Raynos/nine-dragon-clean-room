// What one hears behind the twelve doors: another home behind each. Made only of sounds the game has (src/audio/work-sounds.ts, the engine's own, and the tunes of the old radio),
// quiet, and only for whoever stands near. No words: nobody here opens, and nobody is spied on.
import type { Extra, Game } from '../../../pages/one/types';
import type { AudioEngine } from '../../audio/engine';
import type { WorkSound } from '../../audio/work-sounds';
import { TUNES } from '../../zone/radio/heard';
import { lampAt } from './dressing';
import { endless } from '../../core/ends';

/** `every`: s between two of them, from and to. `work`: at work, with a pitch; `once`: any sound of the game; `radio`: which tune of the old radio plays on and on */
export type Home = { readonly every: readonly [number, number] } & ({ readonly work: WorkSound; readonly pitch?: number } | { readonly once: string }) | { readonly radio: number };
export const WEST: readonly Home[] = [{ radio: 0 }, { work: 'stitch', every: [2.2, 6] }, { work: 'bubbles', every: [1.1, 2.4] }, { once: 'ui_piece', every: [.7, 4] }, { work: 'hammer', pitch: .8, every: [5, 12] }, { once: 'neon_buzz', every: [6, 13] }];
export const EAST: readonly Home[] = [{ work: 'bowls', every: [3, 8] }, { once: 'step_wood', every: [.6, 1.9] }, { work: 'crank', every: [2, 6] }, { radio: 2 }, { work: 'bowls', pitch: 1.25, every: [5, 11] }, { work: 'pipe', every: [6, 14] }];
/** m: from here on a home is heard */ export const NEAR = 7;
export interface Door { readonly home: Home; readonly at: { x: number; y: number; z: number } }
export const doors = (): Door[] => [WEST, EAST].flatMap((row, k) => row.map((home, i): Door => { const [x, y, z] = lampAt(k === 0, i); return { home, at: { x: x + (k ? .9 : -.9), y: y - 1.2, z } }; }));
export function homes(game: Pick<Game, 'sound' | 'hero'>, audio: () => (Pick<AudioEngine, 'into'> & Partial<Pick<AudioEngine, 'work'>>) | null | undefined, dice: () => number = Math.random): Extra {
  const all = doors().map((d) => ({ ...d, t: dice() * 3, n: 0, next: 0 })); let box: { ctx: AudioContext; out: GainNode; to: BiquadFilterNode } | null = null;
  const note = (hz: number, wave: OscillatorType, at: number, lasts: number, loud: number): void => { const { ctx, to } = box!, o = ctx.createOscillator(), g = ctx.createGain(); o.type = wave; o.frequency.value = hz; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(loud, at + .02); g.gain.exponentialRampToValueAtTime(.0008, at + lasts); o.connect(g).connect(to); o.start(at); o.stop(at + lasts + .02); };
  return {
    draw(dt) {
      const p = game.hero.pos, radio = all.reduce<(typeof all)[number] | null>((a, d) => ('radio' in d.home && far(d.at, p) < NEAR && (!a || far(d.at, p) < far(a.at, p)) ? d : a), null);
      for (const d of all) {
        const { home } = d; if ('radio' in home || far(d.at, p) > NEAR || (d.t -= dt) > 0) continue; d.t = home.every[0] + dice() * (home.every[1] - home.every[0]);
        if ('work' in home) audio()?.work?.(home.work, d.at, .5, home.pitch); else game.sound(home.once, d.at);
      }
      // the radio behind a wall: only its low notes come through. One at a time, the nearer
      const bus = radio && !box ? audio()?.into('ambience') : null; if (bus) { const { ctx, to: end } = bus, out = ctx.createGain(), to = ctx.createBiquadFilter(); to.type = 'lowpass'; to.frequency.value = 620; out.gain.value = 0; to.connect(out).connect(end); box = { ctx, out, to }; }
      if (!box) return; box.out.gain.setTargetAtTime(radio ? .5 * (1 - far(radio.at, p) / NEAR) : 0, box.ctx.currentTime, .15); if (!radio) return;
      const t = TUNES[(radio.home as { radio: number }).radio]!, now = box.ctx.currentTime; if (radio.next < now) radio.next = now + .05;
      let n = 0; while (radio.next < now + .2 && ++n <= 1000) { const a = t.line[radio.n % t.line.length], b = t.bass?.[radio.n % t.bass.length]; if (a != null) note(t.root * 2 ** (a / 12), t.wave, radio.next, t.lasts, t.loud); if (b != null) note(t.root * 2 ** (b / 12) * 2, 'triangle', radio.next, t.lasts * 1.6, .2); radio.n++; radio.next += 1 / t.pace; } if (n > 1000) endless('the notes behind a wall', 1000);
    },
    stop() { box?.out.disconnect(); box = null; },
  };
}
const far = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
