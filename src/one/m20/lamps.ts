// Mission 20, on the roof, before the fight: she has the switch house behind her. "They'll never do it. Look." He looks, and four towers go out.
//
//   roof-talk   the talk; then the small sun sets, and the towers go: window after window, floor by floor, all together, and the one with somebody at a window
//   last-lamp   there is one bulb left, over the switch-house door, and it is his. "You saw. Move." She looks at the dark for a long time. "I can't."
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { Hers } from '../m18/her';
import type { Goes } from '../plain';
import { ROOF } from '../roof/roof';
import { shot } from '../standing';
import { topOf } from './up';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), EAST = Math.PI / 2;
/** where she stands: before the open door */
export const BEFORE = V(ROOF.house.x0 - 1.15, 0, ROOF.house.door.z);
export const GOES = {
  /** he comes so near before she speaks (m) */ near: 4.2,
  /** the small sun sets: from when, and how long (s) */ sun: [1.2, 6] as const, /** the towers, each from when, and how long (s) */ towers: [[7.6, 4.2], [12.2, 3.6], [16.2, 0.35], [17.6, 2.2]] as const, /** there is one window left; somebody reaches for the switch; and that is all (s) */ last: 23, all: 26,
  /** after his hand on the bulb: "I can't", and then he may pass (s) */ cant: 7, over: 10,
} as const;
/** how dark each tower is at `t`, for its windows: nothing below 0, everything over 1 */
export function towersAt(t: number): readonly { gone: number; down: number; power: number }[] {
  const k = GOES.towers.map(([from, takes]) => clamp((t - from) / takes, 0, 1)); return [
    /* window after window */ { gone: k[0]! < 1 ? k[0]! ** 1.6 * 1.02 - 0.01 : 1.1, down: 1e4, power: 1 }, /* floor by floor, from the top */ { gone: -1, down: k[1]! <= 0 ? 1e4 : 110 - 190 * k[1]!, power: k[1]! < 1 ? 1 : 0 },
    /* all together */ { gone: -1, down: 1e4, power: 1 - k[2]! }, /* and one window with somebody at it */ { gone: t >= GOES.last ? 1.1 : k[3]! * 0.995 - 0.004, down: 1e4, power: 1 },
  ];
}
const sets = (game: Game, t: number): void => { const { hill, sun } = topOf(game.id), k = clamp((t - GOES.sun[0]) / GOES.sun[1], 0, 1); towersAt(t).forEach((s, i) => { const l = hill.towers[i]!; l.gone.value = s.gone; l.down.value = s.down; l.power.value = s.power; }); sun.warm = clamp(k * 1.15, 0, 1); sun.power = 1 - clamp((k - 0.55) / 0.45, 0, 1); };

export const roofTalk: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('stairhead'); game.light.reset(); sets(game, 0); const { hero } = game, her = new Hers(game, BEFORE, -EAST), said = new Set<string>(); let talk: Playing | null = null, t = -1, out = false; her.looks = () => hero.pos; her.speaks = () => !!talk && ['engines', 'stair', 'know', 'pull', 'look'].includes((game.line ?? '').split('.').pop()!);
  const says = (cue: string, at: number): void => { if (t >= at && !said.has(cue)) { said.add(cue); game.cue(cue); } }, click = (name: string, at: number, sound: string): void => { if (t >= at && !said.has(name)) { said.add(name); game.sound(sound, V(0, 8, -8)); } };
  const playing: Goes & Playing & { readonly t: number } = {
    get t() { return t; }, get hands() { return talk || t >= 0 ? 'none' as const : 'walk' as const; }, get to() { return talk || t >= 0 ? null : BEFORE; }, skip() { if (talk) talk.skip?.(); else out = true; },
    // (he turns to the wall across from the stair, and what goes out there goes out over it)
    lens(dt): Lens | null { const own = talk?.lens?.(dt); if (own) return own;
      // (two people and an open door: each from beside the other's shoulder, or he stands before her all through it)
      if (talk) { const h = hero.pos, e = BEFORE, a = game.camera.aspect, d = flat(h, e) || 1, x = (e.x - h.x) / d, z = (e.z - h.z) / d, his = (game.line ?? '').endsWith('.there'); return his ? shot(V(e.x - x * 0.2 - z * 1.15, 1.6, e.z - z * 0.2 + x * 1.15), V(h.x, 1.45, h.z), 34, a) : shot(V(h.x - x * 0.5 + z * -1.25, 1.62, h.z - z * 0.5 + x * 1.25), V(e.x, 1.42, e.z), 30, a); }
      if (t < 0) return null; const k = clamp(t / GOES.all, 0, 1), v = topOf(game.id).views?.[t < 6.6 ? 'sun' : 'towers']; if (v) return shot(V(v.eye.x + v.goes * t, v.eye.y, v.eye.z), v.look, v.fov, game.camera.aspect); return t < 6.6 ? shot(V(-7 + 0.3 * t, 3.4, 5.5), V(-20, -13, -90), 48, game.camera.aspect) : shot(V(2 - 1.2 * k, 2.9, 7.2), V(-6 + 4 * k, 24, -120), 46, game.camera.aspect); },
    draw(dt, b) { talk?.draw?.(dt, b); }, body: (dt) => talk?.body?.(dt) ?? null,
    tick(dt) {
      if (!talk && t < 0 && (out || flat(hero.pos, BEFORE) < GOES.near)) talk = game.talk('roof');
      if (talk) { if (talk.tick(dt) === 'done') { talk.stop(); talk = null; t = 0; out = false; her.looks = () => V(0, 6, -40); } return 'on'; }
      if (t < 0) return 'on'; t += dt; sets(game, t); says('small-sun-goes', GOES.sun[0] + 0.6); says('first-tower-dark', GOES.towers[0][0] + GOES.towers[0][1]); GOES.towers.forEach(([from], i) => { click(`tower ${i}`, from, 'blackout_down'); }); click('the last window', GOES.last, 'lever');
      if (out || t >= GOES.all) { sets(game, GOES.all); return 'done'; } return 'on';
    }, stop() { talk?.stop(); her.stop(); sets(game, GOES.all); },
  };
  return playing;
};
export const lastLamp: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('stairhead'); game.light.reset(); sets(game, GOES.all); const { hero } = game, her = new Hers(game, BEFORE, -EAST), at = game.marks.lamp!.at; her.looks = () => hero.pos; let t = -1, late = false, out = false;
  const playing: Goes & Playing = {
    hands: 'walk', get to() { return t < 0 ? at : null; }, get prompt() { return t < 0 && flat(hero.pos, at) < 1.5 ? { press: 'interact' as const, text: 'Turn off the last lamp' } : null; }, skip() { out = true; },
    tick(dt) {
      if (t < 0) { if (out || (playing.prompt && game.hand.consume('interact'))) { t = 0; out = false; game.light.blackout(); game.sound('lever', at); game.cue('last-lamp-out'); her.looks = () => V(-30, 0, -12); } return 'on'; }
      t += dt; if (t > GOES.cant && !late) { late = true; game.cue('after-a-long-time'); } return out || t > GOES.over ? 'done' : 'on';
    }, stop() { her.stop(); },
  };
  return playing;
};
