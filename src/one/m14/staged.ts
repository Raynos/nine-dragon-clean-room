// Mission 14 in the white room around the fight: who stands there, and the two talks over the sleeping man, one before and one after (story/talks/m14).
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import type { GangRole } from '../../hero/gang';
import type { RGB } from '../../hero/garments';
import { says } from '../cabin';
import { once } from '../m2/talks';
import { Standing, shot } from '../standing';
import { machine, WHITE } from './white';

const INK: RGB = [0.014, 0.012, 0.012], GREEN: RGB = [0.055, 0.2, 0.135], PALE: RGB = [0.24, 0.36, 0.4], CLOG: RGB = [0.5, 0.52, 0.48];
const scrubs = (col: RGB, hair: GangRole['outfit']['hair']): GangRole['outfit'] => ({ coat: { col, trim: col.map((v) => v * 0.7) as RGB, hem: 0.76, flare: 0.02, sleeve: 0.55, sash: null, belt: null }, trousers: col, boots: { col: CLOG, top: 1.96, sole: 0.016 }, bracers: null, scarf: null, hat: null, sword: false, hook: false, hair, held: null });
/** Doctor Lin until her own body is there (src/foes/bosses/lin-body.ts, by whoever makes the bodies): 45, theatre green, her hair up */
export const LIN_BODY: GangRole = { seed: 1445, params: { sex: 1, age: 45, height: 1.66, build: -0.15, muscle: 0.15, skin: 0.4 }, outfit: scrubs(GREEN, { col: INK, style: 'bun' }) };
/** Ping, the twelfth climber: a nurse */
const PING: GangRole = { seed: 1412, params: { sex: 0, age: 27, height: 1.71, build: -0.35, muscle: 0.3, skin: 0.44 }, outfit: scrubs(PALE, { col: INK, style: 'short' }) };

const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z), to = (a: Vec, b: Vec): number => Math.atan2(b.x - a.x, b.z - a.z);
export interface Cast { readonly lin: Standing; readonly ping: Standing }
/** She behind the table, he at the sleeping man's head. Made and drawn once before anybody sees the room */
export const cast = once((game: Game): Cast => {
  const lin = new Standing(game.scene, LIN_BODY, { ...WHITE.lin, facing: 0 }), ping = new Standing(game.scene, PING, { ...WHITE.nurse, facing: -Math.PI / 2 });
  for (const s of [lin, ping]) { game.extras.add(s); game.light.edge?.on(s.body.group); } return { lin, ping };
});
/** the sleeping man, whom everybody here is quiet for */
const HIM = { x: 0, y: -0.4, z: 0 };

/** A talk over the table. Whoever has the word is in the picture, from over the other one's shoulder; `low`: by torchlight, from nearer */
export function over(game: Game, id: string, o: { low?: boolean } = {}): Playing {
  const talk = game.talk(id), quest = `m14/${id}`, { lin, ping } = cast(game); let last = says(quest, game.line) ?? 'lin';
  lin.looks = () => game.hero.pos; ping.looks = () => (last === 'lin' ? HIM : lin.pos); lin.speaks = () => says(quest, game.line) === 'lin';
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), stop() { lin.speaks = null; lin.looks = ping.looks = null; talk.stop(); },
    tick(dt) { const { hero } = game, off = angDiff(hero.facing, to(hero.pos, lin.pos)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); last = says(quest, game.line) ?? last; return talk.tick(dt); },
    lens(): Lens {
      const his = last === 'tao', a = his ? game.hero.pos : lin.pos, b = his ? lin.pos : game.hero.pos, d = Math.max(0.8, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, high = his ? 1.52 : 1.5, far = Math.min(o.low ? 1.5 : 1.75, d * 0.8);
      return shot({ x: a.x + x * far + z * 0.55, y: high + 0.08, z: a.z + z * far - x * 0.55 }, { x: a.x, y: high - 0.1, z: a.z }, 42, game.camera.aspect);
    },
  };
}
/** He comes in at the door. One lamp, one patient, and nobody looks up; the talk begins when he is at the table */
export const room: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); game.light.reset(); const c = cast(game); c.lin.hide(false); c.ping.hide(false); c.lin.put(WHITE.lin.x, WHITE.lin.z, 0); c.ping.put(WHITE.nurse.x, WHITE.nurse.z, -Math.PI / 2); machine(game).breath = null; machine(game).dead = false;
  c.lin.looks = () => (flat(game.hero.pos, c.lin.pos) < 4.4 ? game.hero.pos : HIM); c.ping.looks = () => HIM; let talk: Playing | null = null;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, skip() { talk?.skip?.(); }, draw: (dt, k) => talk?.draw?.(dt, k), // (from the door, over the room: with a wall at his back his own lens would turn aside and show him a bench)
    lens: (dt) => talk?.lens?.(dt) ?? shot({ x: 1.9, y: 1.85, z: 4.75 }, { x: -0.15, y: 1.05, z: -0.4 }, 50, game.camera.aspect),
    tick(dt) { if (talk) return talk.tick(dt); if (game.hero.grounded && game.hero.pos.z < 2.1) talk = over(game, 'white-room'); return 'on'; }, stop() { talk?.stop(); c.lin.hide(true); },
  };
};
/** The breaker is pulled: black, and the machine stops in the middle of a breath. Her torch in his good hand is all the light there is */
export const light: Beat = ({ game }) => {
  const c = cast(game), m = machine(game), torch = torchOf(game); game.put('light'); game.light.blackout(); m.breath = null; m.dead = true; c.lin.hide(false); c.ping.hide(false); c.lin.put(WHITE.lin.x + 0.25, -0.85, 0); c.ping.put(WHITE.nurse.x - 0.35, -0.7, -Math.PI / 2);
  torch.intensity = 26; const talk = over(game, 'light', { low: true });
  return { ...talk, get hands() { return 'none' as const; }, lens: talk.lens, stop() { talk.stop(); torch.intensity = 0; m.dead = false; game.light.back(); } };
};
/** made as the place opens, dark, so that no talk waits for a shader */
export const torchOf = once((game: Game) => {
  const l = new THREE.SpotLight(0xffe9c4, 0, 7, 0.62, 0.55, 1.3); l.position.set(-0.75, 1.95, 0.75); l.target.position.set(0.35, 0.95, -0.35); l.castShadow = false; l.name = 'her torch'; game.scene.add(l, l.target); return l;
});
/** a part that is still being built: it says so, and goes on */
export const unbuilt = (what: string): Beat => () => { let t = 0; return { hands: 'none', black: `${what} That part is still being built.`, skip() { t = 9; }, tick: (dt) => ((t += dt) > 2.6 ? 'done' : 'on'), stop() { /* nothing to leave */ } }; };
