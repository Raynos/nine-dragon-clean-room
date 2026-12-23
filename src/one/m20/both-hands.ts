// Mission 20: the paper in the switch house, and cutscene C10, thirty seconds in six pictures. Two words are said in all of it.
//
//   paper   a line that falls off a cliff, a line that climbs, and a stain. She has come in behind him. One fingertip goes along the bottom line; it crosses one ruled
//           line, it crosses another, and stops. She lays her palm over the place. Then he may try the lever: a finger's width, and a weight takes it back up
//   C10     1  5 s  from behind her: his back, his hand on the iron. Her point comes up out of the water
//           2  4 s  it goes down again. "Turn round." He does
//           3  7 s  her sword against the door post; the knot; the cloth falls, and the left hand comes round. She opens the fingers, and shuts them
//           4  5 s  the first sword again, past his shoulder, level with him; the second one comes off its hook
//           5  5 s  from behind him: square, both swords low, the lit valley behind her
//           6  4 s  both points touch the water. The right one lifts
//
// The lever stands where it stood in C4, on the front beside the door, so that the first picture is that one's fifth. (How her left arm looks waits for a picture.)
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { clamp, lerp } from '../../core/rng';
import type { HeroState } from '../../hero/state';
import { M } from '../../metrics';
import { bodyOf, Hers } from '../m18/her';
import { once } from '../m2/talks';
import type { Goes } from '../plain';
import { ROOF, roofOf } from '../roof/roof';
import { shot } from '../standing';
import { BEFORE } from './lamps';
import { onPaper, UP } from './up';
import { waterOf } from './water';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), EAST = Math.PI / 2, { lever: L, house: H } = ROOF;
export const PAPER = { /** he looks at it so long before she is there (s) */ alone: 3.2, /** her finger goes along the flat, and up, and stops; her palm; and he is free again (s) */ line: 4.6, up: 7.4, stops: 9.4, palm: 11.4, free: 13.6, /** the lever: down a finger's width and back up (s) */ tries: 1.5, /** and he looks at his other hand (s) */ looks: 1.4 } as const;
export const C10 = { ends: [5, 9, 16, 21, 26, 30], /** in the third: it is laid down, the knot, the cloth falls, the hand opens and shuts */ lays: 0.9, knot: 1.9, falls: 3.2, opens: 4.7, shuts: 5.7, /** in the fourth: she takes the second one down */ hook: 3.1, /** in the sixth: both touch; the right one lifts */ touch: 0.9, lifts: 3.4 } as const;
export const pictureAt = (t: number): { n: number; k: number } => { const n = Math.min(C10.ends.length - 1, C10.ends.filter((e) => e <= t).length); return { n: n + 1, k: t - (n ? C10.ends[n - 1]! : 0) }; };
/** her second sword: on the hook, and then in her left hand. And her first one, for when it leans on the door post */
export const blades = once((game: Game) => {
  const own = bodyOf(game)?.sword, one = (name: string): THREE.Group => { const g = new THREE.Group(); if (own) { const c = own.clone(true); c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.visible = true; g.add(c); } g.name = name; g.visible = false; g.traverse((o) => { o.frustumCulled = false; }); game.scene.add(g); return g; }, second = one('the second sword'), leans = one('the first sword, against the door post');
  return { second, leans, hangs(): void { game.scene.attach(second); second.visible = true; second.scale.setScalar(1); second.position.set(UP.hook.x, UP.hook.y, UP.hook.z); second.rotation.set(Math.PI, EAST, 0); }, left(): void { const g = bodyOf(game)?.sockets.gripL; if (!g) return; g.add(second); second.position.set(0, 0, 0); second.rotation.set(0, 0, 0); second.visible = true; } };
});
const stands = (at: Vec, facing: number, more: object = {}): HeroState => ({ pos: { ...at, y: at.y - M.bodySkin }, facing, vel: V(0, 0, 0), grounded: true, mode: 'move', armed: true, action: null, clip: null, blow: null, ...more }) as HeroState;
const hand = (p: Vec): Vec & { curl: number } => ({ ...p, curl: 1 });
/** where he stands at the lever, and before the paper */
const AT = V(L.x - 1.02, 0, L.z), READS = V(H.x1 - 1.3, 0, H.door.z + 0.22);

export const paperBeat: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('lamp'); game.light.reset(); const { hero } = game, roof = roofOf(game), her = new Hers(game, BEFORE, -EAST), inside = game.marks.inside!.at, lever = game.marks.lever!.at, by = V(H.x0 - 1, 0, H.door.z + 1.7); roof.lever(0); blades(game).hangs(); her.looks = () => hero.pos; let on: 'comes' | 'reads' | 'back' | 'tries' = 'comes', t = 0, out = false, stood = false;
  // (she lets him by)
  her.goes([by], -EAST, 1.1);
  const finger = (): Vec => { const k = t < PAPER.line ? 0 : t < PAPER.up ? 0.34 * ((t - PAPER.line) / (PAPER.up - PAPER.line)) : 0.34 + 0.13 * clamp((t - PAPER.up) / (PAPER.stops - PAPER.up), 0, 1), rise = clamp((k - 0.365) / 0.105, 0, 1); return onPaper(0.02 + k, 0.075 + 0.17 * rise ** 1.7); };
  const playing: Goes & Playing & { readonly on: string } = {
    get on() { return on; }, get hands() { return on === 'reads' || on === 'tries' ? 'none' as const : 'walk' as const; }, get to() { return on === 'comes' ? inside : on === 'back' ? lever : null; }, skip() { out = true; },
    lens(): Lens | null { const { x, y, z } = UP.paper, a = game.camera.aspect; if (on === 'reads') return t < PAPER.alone ? shot(V(x - 1.55, y + 0.02, z), V(x, y, z), 34, a) : shot(V(x - 1.05 + 0.1 * clamp((t - PAPER.line) / 5, 0, 1), y - 0.08, z - 0.12), V(x, y - 0.14, z - 0.06), 40, a); if (on === 'tries') return shot(V(L.x - 1.1, 1.75, L.z + 2.1), V(L.x - 0.4, 1.35, L.z), 44, a); return null; },
    body(): HeroState | null { if (on === 'reads') return stands(READS, EAST, { armed: false, lookAt: { ...UP.paper } }); if (on !== 'tries') return null; const k = Math.sin(Math.PI * clamp(t / PAPER.tries, 0, 1)), g = roof.grip(0.035 * k); return stands(AT, EAST, { lookAt: t > PAPER.tries ? V(AT.x + 0.1, 0.7, AT.z + 0.4) : g, contact: { weight: clamp(t / 0.35, 0, 1) * clamp((PAPER.tries + 0.5 - t) / 0.4, 0, 1), left: hand(g), lean: 0.12 } }); },
    tick(dt) {
      if (out) return 'done'; t += dt;
      if (on === 'comes') { if (hero.pos.x > H.x0 + 0.5 && flat(hero.pos, inside) < 1.1) { on = 'reads'; t = 0; game.sound('lever', inside); hero.teleport({ ...READS, y: 0.02 }, EAST); } }
      else if (on === 'reads') { if (t > PAPER.alone) { if (!stood) { stood = true; her.bare = true; her.looks = null; her.put(V(H.x1 - 0.98, 0, H.door.z - 0.72), EAST - 0.35); } her.hand = t < PAPER.palm ? { at: finger(), side: 'right' } : { at: onPaper(0.47, 0.2), side: 'right' }; } if (t > PAPER.free) { on = 'back'; t = 0; her.hand = null; her.bare = false; her.looks = () => hero.pos; } }
      else if (on === 'back') { if (flat(hero.pos, lever) < 0.9) { on = 'tries'; t = 0; hero.teleport({ ...AT, y: 0.02 }, EAST); her.put(V(H.x0 - 3.4, 0, H.door.z + 0.6), EAST); } }
      else { const k = clamp(t / PAPER.tries, 0, 1); roof.lever(0.035 * Math.sin(Math.PI * k)); if (t - dt < PAPER.tries && t >= PAPER.tries) game.sound('hit_metal', lever); if (t > PAPER.tries + PAPER.looks) return 'done'; }
      return 'on';
    }, stop() { roof.lever(0); her.stop(); },
  };
  return playing;
};

/** where she stands in the first picture, the door post, and where the fight begins */
const HER = V(3.4, 0, 1.15), POST = V(H.x0 - 0.62, 0, H.door.z - 0.2), BEGINS = { she: V(-1.6, 0, 0), he: V(3.4, 0, 0) };
export const c10: Beat = ({ game }) => {
  game.light.reset(); const roof = roofOf(game), b = blades(game), her = new Hers(game, HER, EAST), water = waterOf(game), said: (() => void)[] = [], heard = new Set<string>(); let t = 0, out = false; roof.lever(0); b.hangs();
  const first = (name: string, does: () => void): void => { if (!heard.has(name)) { heard.add(name); does(); } }, tipOf = (side: number): Vec => V(BEGINS.she.x + 0.75, 0, BEGINS.she.z - side * 0.5);
  const step = (): void => {
    const { n, k } = pictureAt(t), free = n > 3 || (n === 3 && k > C10.falls); her.st.tied = !free; her.bare = n === 3 && k > C10.lays; b.leans.visible = her.bare; her.hand = null; her.looks = null;
    if (n === 1) { her.put(V(L.x - 2.75, 0, L.z - 0.15), EAST); const u = clamp((k - 2.2) / 2.2, 0, 1); her.clipAt(u > 0 ? 'zhen rising' : 'zhen rest', u * 0.4); if (k > 2.2) first('lifts', () => { water.ring(V(her.pos.x + 0.8, 0, her.pos.z - 0.35), UP.water, true); }); }
    if (n === 2) { her.clipAt(k < 0.9 ? 'zhen rising' : 'zhen rest', k < 0.9 ? 0.4 * (1 - k / 0.9) : 1); if (k > 0.8) first('down', () => { water.ring(V(her.pos.x + 0.8, 0, her.pos.z - 0.35), UP.water, false); }); if (k > 1.2) first('round', () => { said.push(game.says('m20/both-hands.round')); }); her.looks = () => AT; }
    if (n === 3) { her.clipAt(null); her.put(POST, -EAST + 0.35); b.leans.position.set(H.x0 - 0.12, 0.8, H.door.z - H.door.hz - 0.22); b.leans.rotation.set(0.12, EAST, Math.PI); if (k > C10.lays) first('laid', () => { game.sound('duel_touch', POST); }); const c = Math.cos(her.facing), s = Math.sin(her.facing), side = (r: number, y: number, f: number): Vec => V(POST.x + s * f - c * r, y, POST.z + c * f + s * r);
      if (k > C10.knot && k < C10.falls + 0.2) her.hand = { at: side(-0.12, 1.08, 0.2), side: 'right' }; if (k > C10.falls) first('falls', () => { game.sound('rustle', POST); }); if (k > C10.falls + 0.4) { const u = clamp((k - C10.falls - 0.4) / 0.9, 0, 1); her.hand = { at: side(-0.2 + 0.05 * u, 0.95 + 0.32 * u, 0.12 + 0.26 * u), side: 'left' }; } }
    if (n === 4) { const u = clamp(k / C10.hook, 0, 1); if (k < 0.05) her.put(POST, 0.2); her.pos.x = lerp(POST.x, H.x0 - 0.62, u); her.pos.z = lerp(POST.z, UP.hook.z - 0.35, u); her.facing = lerp(0.1, 0.75, u); her.st.vel = u < 1 ? V(0.05, 0, 1.1) : V(0, 0, 0); if (k > C10.hook - 0.5 && k < C10.hook + 0.1) her.hand = { at: { ...UP.hook }, side: 'left' }; if (k > C10.hook + 0.1) { b.left(); first('off its hook', () => { game.sound('jian_swing', UP.hook); }); } }
    if (n >= 5) { her.put(BEGINS.she, EAST); b.left(); her.clipAt('zhen rest', 1); her.looks = () => BEGINS.he; if (n === 6 && k > C10.touch) first('both touch', () => { water.ring(tipOf(1), UP.water, false); water.ring(tipOf(-1), UP.water, false, 'left'); }); if (n === 6 && k > C10.lifts) { first('and the right one lifts', () => { water.ring(tipOf(1), UP.water, true); }); her.clipAt('zhen across', 0.35 * clamp((k - C10.lifts) / 0.6, 0, 1)); } }
  };
  const lens = (): Lens => {
    const { n, k } = pictureAt(t), a = game.camera.aspect; if (n === 1) return shot(V(L.x - 4.4, 1.72, L.z + 0.62), V(L.x, 1.15, L.z), 44, a); if (n === 2) return shot(V(L.x - 0.2, 1.62, L.z + 1.5), V(L.x - 1.7, 1.35, L.z - 0.1), 46, a);
    if (n === 3) return shot(V(POST.x - 1.75, 1.42, POST.z + 0.55 - 0.03 * k), V(POST.x, 1.2, POST.z), 38, a); if (n === 4) return shot(V(AT.x - 2.2, 1.6, AT.z + 0.5), V(UP.hook.x - 0.3, 1.3, UP.hook.z - 0.35), 46, a);
    if (n === 5) return shot(V(BEGINS.he.x + 1.7, 1.75, BEGINS.he.z + 0.72), V(BEGINS.she.x, 1.15, BEGINS.she.z), 40, a); return shot(V(BEGINS.she.x + 2.9, 0.5, BEGINS.she.z + 0.5), V(BEGINS.she.x, 0.75, BEGINS.she.z), 48, a);
  };
  const playing: Playing & { readonly picture: number } = {
    film: true, hands: 'none', get picture() { return pictureAt(t).n; }, skip() { out = true; }, lens,
    // his hand comes off the iron, he turns, and his sword is up while she walks past the end of it
    body(): HeroState { const { n, k } = pictureAt(t); if (n === 1 || (n === 2 && k < 1.9)) { const g = roof.grip(0); return stands(AT, EAST, { contact: { weight: n === 1 ? 1 : clamp((1.9 - k) / 0.4, 0, 1), left: hand(g), lean: 0.12 } }); } if (n >= 5) return stands(BEGINS.he, -EAST, { lookAt: { ...BEGINS.she, y: 1.5 } }); const turned = n > 2 ? 1 : clamp((k - 1.9) / 0.8, 0, 1); return stands(AT, EAST + Math.PI * turned, { lookAt: { ...her.pos, y: 1.5 } }); },
    tick(dt) { t += dt; step(); return out || t >= C10.ends.at(-1)! ? 'done' : 'on'; },
    stop() { for (const s of said) s(); her.clipAt(null); her.stop(); b.leans.visible = false; game.hero.teleport({ ...BEGINS.he, y: 0.02 }, -EAST); },
  };
  step(); return playing;
};
/** What the owner has not decided yet is not here: the last clash, the choice, the switch, and afterwards. Whoever comes this far stands on the roof */
export const closed: Beat = () => ({ hands: 'walk', tick: () => 'on', stop() { /* nothing began */ } });
