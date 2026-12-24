// Mission 19, cutscene C5, "Every screen" (missions/m16-m20.md, M19, 5): eighteen seconds in seven pictures. Zhen comes down the aisle from ten thousand doors, stops a sword's length from
// Uncle Shing and asks where they are. He says it: he had the beds made. The audience laughs. One cut, her right hand, and it kills him. Every screen in the city has the empty chair
// on, with his gold band, and his cup, still rocking. Then Tao faces her across the stage, and has his legs again (after-it).
//
//   every-screen: the film.   after-it: they run for the doors, she goes up in his lift, and he after her
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { once } from '../m2/talks';

import { bodyOf, Hers } from '../m18/her';
import { dusty } from './dust';
import type { Goes } from '../plain';
import { shot } from '../standing';
import { ELSEWHERE, hallOf, seatY, STAGE } from './stage19';

const PI = Math.PI, V = (x: number, y: number, z: number): Vec => ({ x, y, z }), { shing: HIM, her: HER, tao: TAO, lift: LIFT } = STAGE, TO_HIM = Math.atan2(HIM.x - HER.x, HIM.z - HER.z), TO_HER = TO_HIM + PI;
export const C5 = {
  /** when each picture ends (s) */ ends: [3, 6, 11, 13, 14, 17, 18], /** in the second: she has stopped, and asks; in the third: he looks at them, at his tea, opens his mouth, and says it */ asks: 1.7, them: 0.2, tea: 1.4, opens: 2.4, says: 2.9,
  /** in the fifth: her sword goes through him at the height of his chest, while he stands; so much later his knees go */ cut: 0.35, sinks: 0.27, /** each of the three other places (s) */ each: 1,
} as const;
/** which picture it is at `t`, and how far into it (s) */
export const c5At = (t: number): { n: number; k: number } => { const n = Math.min(C5.ends.length - 1, C5.ends.filter((e) => e <= t).length); return { n: n + 1, k: t - (n ? C5.ends[n - 1]! : 0) }; };
/** how far her blow is (0 to 1 of `zhen across`): quick up to him, through him, and then it stands out beyond him, level, for as long as the picture lasts */
export const cutAt = (k: number): number => (k < C5.cut ? 0.08 + 0.27 * (k / C5.cut) : 0.35 + 0.04 * Math.min(1, (k - C5.cut) / C5.sinks) + 0.11 * clamp((k - C5.cut - C5.sinks) / 0.38, 0, 1));
/** her body, for both beats: she stays where the film left her */
const made = once((game: Game) => new Hers(game, HER, TO_HIM)), herIn = (game: Game): Hers => { const her = made(game), b = bodyOf(game); game.extras.add(her); if (b) { b.group.visible = true; dusty(b); } return her; };

export const everyScreen: Beat = ({ game }) => {
  const h = hallOf(game), her = herIn(game), { shing } = h, heard = new Set<string>(); let t = 0, out = false, was = 0, word: (() => void) | null = null;
  game.put('tao'); h.seat(true, true); h.aim = 'shing'; h.fell = -1; h.mood = 'clap'; shing.put(HIM.x, HIM.z, 0); shing.st.mode = 'move'; shing.st.down = null; her.bare = false; her.looks = null; her.clipAt(null);
  const once1 = (name: string, f: () => void): void => { if (!heard.has(name)) { heard.add(name); f(); } }, says = (id: string, who: 'her' | 'him'): void => { word?.(); word = game.says(`m19/every-screen.${id}`); const at = t; (who === 'her' ? her : shing).speaks = () => !!word && t - at < 1.6; };
  /** down the aisle, step by step */ const aisle = (z0: number, z1: number): Vec[] => { const w: Vec[] = []; for (let z = z0; z > z1; z -= 0.5) w.push(V(0, seatY(z), z)); return w; };
  const step = (): void => {
    const { n, k } = c5At(t);
    if (n === 1) once1('comes', () => { her.put(V(0, seatY(20.4), 20.4), PI); her.goes(aisle(20, 13), PI, 1.55); }); if (n === 1 && k > 1.6) h.mood = 'sit';
    if (n === 2) { once1('stops', () => { her.put(V(0.06, 0, 3.5), PI); her.goes([HER], TO_HIM, 1.75); shing.put(HIM.x, HIM.z, TO_HER); h.mood = 'sit'; }); shing.looks = () => her.pos; her.looks = () => shing.pos; if (k > C5.asks) once1('asks', () => says('where', 'her')); }
    if (n === 3) { once1('turns', () => { her.put(HER, TO_HIM); shing.put(HIM.x, HIM.z, 0.12); }); shing.looks = k > C5.says ? () => her.pos : k > C5.opens ? () => V(-0.5, 0, 9) : k > C5.tea ? () => V(HIM.x - 0.17, -0.55, HIM.z + 0.5) : () => V(k * 2 - 2, 0, 12); if (k > C5.says) once1('says', () => says('beds', 'him')); }
    if (n === 4) { /* (it stops dead by itself where she cuts) */ once1('laughs', () => game.sound('laughing-cut', V(0, 2, 14))); h.mood = 'laugh'; shing.looks = () => V(0, 0.4, 14); }
    if (n === 5) { once1('ready', () => { her.put(HER, TO_HIM); shing.put(HIM.x, HIM.z, TO_HER); shing.looks = () => her.pos; game.sound('jian_swing', HER); }); her.clipAt('zhen across', cutAt(k)); if (k > C5.cut) once1('cut', () => { game.sound('jian_hit', HIM); h.mood = 'still'; h.fell = 0; shing.st.contact = undefined; shing.st.action = { name: 'hit', t: 0 }; shing.looks = null; }); if (k > C5.cut + C5.sinks) once1('sinks', () => { shing.st.action = null; shing.st.mode = 'down'; shing.st.down = { t: 0, crumples: true }; }); }
    if (n >= 6) { once1('chair', () => { h.aim = 'chair'; her.clipAt(null); her.put(HER, PI / 2 * -1); game.sound('duel_touch', STAGE.chair); }); her.looks = n === 7 ? () => TAO : null; }
    if (shing.st.action) shing.st.action.t += t - was; if (shing.st.down) shing.st.down.t += t - was;
  };
  const lenses = (): Lens => {
    const { n, k } = c5At(t), a = game.camera.aspect, tall = a < 1;
    // (from the last row, with the stage small and bright at the end; she goes by, and away)
    if (n === 1) return shot(V(0.95, seatY(22.6) + 1.72, 22.7), V(0.05, 1.5 + 0.25 * k, 6), tall ? 40 : 34, a);
    if (n === 2) return shot(V(0.75, 1.35, tall ? 9.6 : 7.6), V(0.75, 1.75, 0), tall ? 52 : 48, a);
    if (n === 3) return shot(V(HIM.x - 0.35 + 0.02 * k, 1.42, HIM.z + 2.5), V(HIM.x + 0.05, 1.56, HIM.z), 36, a);
    if (n === 4) return shot(V(HIM.x + 0.75, 2.15, HIM.z - 1.35), V(-1.6, 1.15, 8.5), 56, a);
    // (never beyond the stage's front edge: there the hall's lamps burn, and they take a second to change)
    if (n === 5) return shot(V((HIM.x + HER.x) / 2, 1.2, tall ? 5.35 : 5.1), V((HIM.x + HER.x) / 2, 1.0, 0.7), tall ? 50 : 40, a);
    if (n === 6) { const i = Math.min(2, Math.floor(k / C5.each)), { x } = ELSEWHERE[i]!; return i === 0 ? shot(V(x + 0.75, 1.72, 2.9), V(x + 0.1, 1.62, -1.6), 48, a) : i === 1 ? shot(V(x + 1.5, 1.6, 2.9), V(x + 0.05, 1.55, -1.7), 46, a) : shot(V(x + 0.4, 1.5, 5.4), V(x, 3.1, -2.5), 56, a); }
    return shot(V(TAO.x - 1.75, 1.78, TAO.z - 0.42), V(HER.x, 1.2, HER.z), 50, a);
  };
  const playing: Playing & { readonly picture: number } = {
    film: true, hands: 'none', get picture() { return c5At(t).n; }, skip() { out = true; }, lens: lenses,
    tick(dt) { was = t; t += dt; step(); return out || t >= C5.ends.at(-1)! ? 'done' : 'on'; },
    stop() { word?.(); shing.speaks = her.speaks = null; shing.st.action = null; /* (whoever skips it comes out where it ends) */ if (h.fell < 0) { h.fell = 9; h.mood = 'still'; } h.aim = 'chair'; shing.st.contact = undefined; shing.st.mode = 'down'; shing.st.down = { t: Math.max(3, shing.st.down?.t ?? 0), crumples: true }; shing.looks = null; her.clipAt(null); her.put(HER, -PI / 2); her.looks = () => TAO; },
  };
  step(); return playing;
};

/** when she goes, and so near the lift he can press for it */
export const AFTER = { goes: 2.6, runs: 1.1, near: 1.7 } as const;
/** he has his legs. A thousand people run for the doors; she wipes nothing, says nothing, and goes to the lift */
export const afterIt: Beat = ({ game }) => {
  const h = hallOf(game), her = herIn(game), { hero } = game; let t = 0, up = false, gone = false;
  const at = V(LIFT.x, 1.1, LIFT.z), playing: Goes = {
    hands: 'walk', get to() { return gone ? LIFT : null; }, skip() { up = true; }, use: () => (gone && !up && Math.hypot(hero.pos.x - LIFT.x, hero.pos.z - LIFT.z) < AFTER.near ? { at, word: "Go up to Shing's studio", press: () => { up = true; game.sound('lift', at); } } : null),
    tick(dt) {
      t += dt; if (t > AFTER.runs && h.mood !== 'run') { h.mood = 'run'; h.ran = 0; game.sound('grille', V(0, 3, STAGE.doors)); } if (t > AFTER.goes && t - dt <= AFTER.goes) { her.looks = null; her.goes([V(2.6, 0, 1.7), V(4.6, 0, -0.6), V(LIFT.x - 0.6, 0, LIFT.z)], PI / 2, 1.5); } if (!gone && t > AFTER.goes + 1 && !her.walking) { gone = true; her.put(V(0, -40, 0), 0); game.sound('lift', at); }
      if (h.shing.st.down) h.shing.st.down.t += dt; return up ? 'done' : 'on';
    },
    stop() { her.stop(); },
  };
  return playing;
};
