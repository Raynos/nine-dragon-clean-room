// The bare cliff: a ledge, a freezing wind, and one steel door that Zhen has guarded for a year (missions/m16-m20.md, M16, step 4 and "The door"). She is no
// enemy here. She turns every cut with the flat, stands wherever he is aiming, and never lets steel ring; only what falls on her from the pipe over the door
// locks their blades. Then she gives no step, and the door does.
//
// Told in the ledge's own metres (districts/steel-door/where.ts; AtDoor), y up: the door stands on z 0 and the rock behind it, the ledge goes out to +z. The fight is the city's:
// what `foe` and `fight.hero` say is turned there and back here.
import { LOCK } from '../../duel/clips';
import * as THREE from 'three/webgpu';
import type { Beat, Game, Mark, Playing } from '../../../pages/one/types';
import { RUNS } from '../../districts/steel-door/runs';
import { AT, city, faces, home, LEDGE as ROCK } from '../../districts/steel-door/where';
import type { Attack } from '../../foes/data';
import type { Blow, Foe } from '../../foes/foe';
import type { Grip, Mind, OwnKind, Shown } from '../../foes/mind';
import type { HeroState } from '../../hero/state';
import { Moves } from '../../moves/moves';
import { herself, locks, Stands } from '../m10/sister';
import { flat } from '../m2/talks';
import { AtDoor, Doorway } from '../m3/where';
import { shot } from '../standing';
import { ease, talk16, V } from './talk';

const mark = (x: number, z: number, facing = Math.PI): Mark => ({ at: V(x, 0.05, z), facing });
/** the ledge as the city has it; and where she stands, and he */
export const LEDGE = { ...ROCK, at: V(0, 0, 1.15), him: V(0, 0, 3.6) } as const;
export const DOOR = new Doorway(AT, Math.PI / 2), MARKS: Readonly<Record<string, Mark>> = { start: mark(3.2, 4.6), before: mark(0, 3.6), out: mark(0, 3.4, 0) };
/** the game as whoever stands on the ledge sees it */
export const ledgeOf = (game: Game): AtDoor => new AtDoor(game, DOOR, MARKS, { id: 'ledge' });

/** Out of the wind and up to her. She doesn't draw yet */
export const door: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const her = new Stands(game, LEDGE.at, 0); her.bare = true; her.looks = () => game.hero.pos; let talk: Playing | null = null;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, get to() { return talk ? null : LEDGE.him; }, skip() { talk?.skip?.(); }, draw: (dt, k) => talk?.draw?.(dt, k), lens: (dt) => talk?.lens?.(dt) ?? null,
    tick(dt) { if (!talk && flat(game.hero.pos, her.pos) < 2.7 && game.hero.grounded) talk = talk16(game, 'door', her, 'zhen'); return talk ? talk.tick(dt) : 'on'; }, stop() { talk?.stop(); her.stop(); },
  } as Playing;
};

/** How fast she is there; how near the door she lets him; s till she has driven him out to the edge if he only hacks at her; s that he has to hold */
export const KEEP = { pace: 5.4, line: 1.7, drives: 14, holds: 2.6, shows: 22 } as const;
/** She before the door, with no renderer: she strikes nobody. */
export class Keeper implements Mind {
  readonly look: Shown = { stance: 'stands', k: 0 }; readonly dogged = true; readonly stays = true; readonly swivel = 9; /** s since she turned something aside; how often */ turned = 9; n = 0; drives = 0; locked = false; private t = 0;
  constructor(readonly f: Foe, private readonly b: Grip, private readonly on: (e: 'turns' | 'locks' | 'drives') => void) {}
  /** where she has to be so that he doesn't get past: on the line from him to the door, near it */
  get place(): { x: number; z: number } { const h = home(this.f.fight.hero.pos), k = this.drives > 0; /* (he is over her: she steps out from under the pipe and looks up) */ if (h.y > 2.5) return { x: Math.max(-1.5, Math.min(1.5, h.x * 0.75)), z: LEDGE.at.z + 1.25 }; return { x: Math.max(-1.5, Math.min(1.5, h.x * 0.75)), z: k ? Math.min(h.z - 1.3, LEDGE.out - 2.2) : LEDGE.at.z }; }
  tick(): void { const DT = 1 / 60; this.turned += DT; this.t += DT; if (this.drives > 0 && (this.drives -= DT) <= 0) this.t = 0; }
  fight(): boolean {
    const { f, b } = this, { fight } = f, h = home(fight.hero.pos), me = home(f.pos); b.face(fight.hero.pos, 9); if (this.locked) return true; const p = this.place, to = city(V(p.x, 0, p.z)), dx = to.x - f.pos.x, dz = to.z - f.pos.z, d = Math.hypot(dx, dz); if (d > 0.08) b.put({ x: f.pos.x + (dx / d) * Math.min(d, KEEP.pace / 60), y: f.pos.y, z: f.pos.z + (dz / d) * Math.min(d, KEEP.pace / 60) });
    // (whoever only hacks at her for a while is walked out to the edge, and she goes back and waits)
    if (this.t > KEEP.drives && this.n > 4 && this.drives <= 0 && h.y < 1) { this.drives = 1.6; this.n = 0; this.on('drives'); }
    if (h.y < 1.2 && fight.hero.grounded && (this.drives > 0 ? h.z < LEDGE.out - 1.2 && Math.hypot(h.x - me.x, h.z - me.z) < 1.7 : h.z < KEEP.line && Math.abs(h.x) < 2.6)) fight.fighter.step(faces(0), 0.5, 0.16);
    return true;
  }
  blow(b: Blow) { if (this.locked) return { amount: 0, poise: 0, knock: 0, blocked: true }; if (b.drop) { this.locked = true; this.on('locks'); } else { this.turned = 0; this.n++; this.on('turns'); } return { amount: 0, poise: 0, knock: 0, blocked: true }; }
  slips(): boolean { return false; }
}
const NONE: Attack = { id: 'none', name: '', strike: 'arc', from: [0, 1], wind: 1, recover: 1, cd: 99, mul: 0, reach: 1, arc: 1, lock: 0.1 } as Attack;
export function keeperIn(game: Pick<Game, 'fight'>, on: (e: 'turns' | 'locks' | 'drives') => void): { foe: Foe; her: Keeper } { let her!: Keeper; const own = { id: 'zhen-door', family: 'gang', name: 'Zhen', zh: '', levels: [1, 20], outline: '', asks: '', /* (nothing hurts her, and the screen shows no number: `endless`, src/mmo/hud/target.ts) */ hp: 1e5, speed: 3, keep: 2, poise: 1e6, radius: 0.34, height: 1.68, elite: true, attacks: [NONE], mind: (f: Foe, b: Grip) => (her = new Keeper(f, b, on)) } as unknown as OwnKind, foe = game.fight.spawn('cleaver_boy', game.fight.fighter.level, city(LEDGE.at), { own, facing: faces(0), committed: true }); foe.wake(); return { foe, her }; }

/** He goes for the door, and she has to stop him. It can't be lost */
export const clash: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('before'); const { fight, hero } = game, body = new Stands(game, LEDGE.at, 0), was = fight.moves; const moves = fight.moves = new Moves(fight, { does: () => true }); let t = 0, held = 0, falls = -1, note = 0;
  const { foe, her } = keeperIn(game, (e) => { const at = home(foe.chest); if (e === 'turns') game.sound('duel_touch', at); else if (e === 'locks') { game.sound('land_heavy', at); game.sound('duel_roll', at); game.cam.shake?.(0.3); } else game.sound('rustle', at); }); body.looks = () => hero.pos; body.tick = () => { body.t += 1 / 60; Object.assign(body.pos, home(foe.pos)); body.facing = foe.facing - faces(0); }; game.wears(foe, { group: new THREE.Group(), draw() { /* her own body is drawn */ } });
  const from = home(foe.pos), at = (): number => ease(held / KEEP.holds), tip = (): number => (falls < 0 ? 0 : Math.min(1, (falls / 0.85) ** 2));
  const playing: Playing = {
    get hands() { return her.locked ? 'none' as const : 'all' as const; }, get to() { return her.locked || t < 6 ? null : V(2.4, LEDGE.pipe.y + LEDGE.pipe.r, LEDGE.pipe.z); }, get prompt() { return her.locked && falls < 0 ? { text: 'Hold', press: 'interact' as const, hold: KEEP.holds, far: held / KEEP.holds } : null; },
    use: () => (!her.locked && t > KEEP.shows ? { at: V(2.4, LEDGE.pipe.y + 0.9, LEDGE.pipe.z), word: 'Up on the pipe, and cut on the way down', mute: true as const, press() { /* it only says so */ } } : null), skip() { her.locked = true; falls = 9; },
    tick(dt) {
      t += dt; if (!her.locked) { Object.assign(from, home(foe.pos)); fight.fighter.hp = Math.max(1, fight.fighter.hp); return 'on'; }
      if (falls < 0) { const z = from.z + (0.42 - from.z) * at(); foe.carry(() => city(V(from.x, 0, z)), 0); hero.carry(V(from.x, 0.05, z + LOCK.apart), 0); if (game.hand.isHeld('interact')) held += dt; else held = Math.max(0, held - dt * 0.6); if ((note -= dt) <= 0 && held > 0) { note = 0.7; game.sound('groan', LEDGE.at); } if (held >= KEEP.holds) { falls = 0; RUNS.light = true; game.sound('steel_snap', LEDGE.at); } return 'on'; }
      const old = falls; falls += dt; if (old < 0.85 && falls >= 0.85) { game.sound('land_heavy', LEDGE.at); game.sound('block_fall', LEDGE.at); } return falls > 1.5 ? 'done' : 'on';
    },
    draw() { body.locked = her.locked ? 0 : null; if (her.locked) body.t = t; if (!her.locked && her.turned < 0.3) (body as unknown as { st: HeroState }).st.action = { name: 'parry', t: her.turned }; RUNS.falls = tip(); if (falls >= 0 && body.body) { const a = tip() * (Math.PI / 2); body.body.group.position.set(from.x, Math.cos(a) * 0.05 + 0.12 * tip(), 0.2 - Math.sin(a) * 0.4 - tip() * 0.6); body.body.group.rotation.x = -a * 0.92; } },
    body(): HeroState | null { if (!her.locked) return null; const z = falls < 0 ? hero.pos.z : 0.42 + LOCK.apart - 2 * tip(); return { pos: V(from.x, 0.05 + 0.25 * tip(), z), facing: Math.PI, vel: V(0, 0, 0), grounded: true, mode: tip() > 0.6 ? 'cower' : 'move', armed: true, ...locks(t), blow: null, lookAt: V(from.x, 1.4, home(foe.pos).z) } as HeroState; },
    lens() { if (!her.locked) return null; if (falls < 0) return shot(V(from.x + 2.1, 1.5, home(foe.pos).z + 1.35), V(from.x, 1.28, home(foe.pos).z + 0.45), 44 - 5 * at(), game.camera.aspect); return shot(V(from.x + 0.9, 1.75, 4.1 - falls), V(0, 1.2 - 0.5 * tip(), -1.5), 50, game.camera.aspect); },
    stop() { moves.end(); fight.moves = was; if (!foe.gone) fight.remove(foe); if (body.body) body.body.group.rotation.x = 0; body.stop(); },
  } as Playing;
  return Object.defineProperties(playing, { her: { value: her }, foe: { value: foe }, /* (for whoever plays it in a test) */ fight: { value: { her, foe } } });
};
export { herself };
