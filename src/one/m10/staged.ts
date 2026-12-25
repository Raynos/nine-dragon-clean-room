// Mission 10 in Master Lo's room, around her fight: she sits at her bench and taps his sword; she opens the damper with her foot and takes a blade out of the
// fire; and in the end the good sword stands in the floor and hums, and she puts her good ear to it.
import * as THREE from 'three/webgpu';
import type { Beat, Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff } from '../../core/rng';
import { TalkView } from '../../game/talk-view';
import { says } from '../cabin';
import { flat, once, shot } from '../m2/talks';
import { headed, Standing } from '../standing';
import { LO } from './lo-view';
import type { LoFight } from './lo';
import { GOOD, ROOM, THERE } from './room';
import { LO_ROOM } from './where';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), ease = (k: number): number => { const t = Math.min(1, Math.max(0, k)); return t * t * (3 - 2 * t); };
/** a place of the room in the city, where her fight is; and back */
const out = (x: number, z: number): Vec => LO_ROOM.to(x, 0, z), here = (p: Vec): Vec => LO_ROOM.from(p);
/** somebody in a talk */
export interface Talks { readonly pos: Vec; looks: (() => Vec | null) | null; speaks: (() => boolean) | null }
/** a talk with one person, who has the word named `name` in it: whoever speaks is seen */
export function talkOf(game: Game, id: string, them: Talks, name: string, /** how much of the talk's lamp he has, from below, under his hat, and how much whoever faces him: the room by the fire and the gate have light enough for one of them, or for both */ lamp: { his: number; theirs: number }, line?: (now: string | null) => void): Playing {
  const talk = game.talk(id), view = new TalkView(game), quest = `m10/${id}`, /* (one and the same all through: the lens takes another for somebody new, and begins again) */ seen = { pos: them.pos, eyes: 1.46 }; let last = name, was: string | null = null; them.looks = () => game.hero.pos; them.speaks = () => last === name && !!game.line;
  return {
    hands: 'none', skip: () => talk.skip?.(), draw: (dt, k) => talk.draw?.(dt, k), lens: (dt) => view.lens(dt, { who: seen, speaks: last === 'tao' ? 'hero' : 'who', light: last === 'tao' ? { much: lamp.his, up: -0.15 } : { much: lamp.theirs } }),
    tick(dt) { last = says(quest, game.line) ?? last; if (game.line !== was) line?.(was = game.line); const h = game.hero, off = angDiff(h.facing, Math.atan2(them.pos.x - h.pos.x, them.pos.z - h.pos.z)); h.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); return talk.tick(dt); },
    stop() { view.stop(); talk.stop(); them.looks = them.speaks = null; },
  };
}
/** she herself outside her fight */
export const smith = once((game: Game) => {
  const b = ROOM.bench, s = new Standing(game.scene, LO, { ...b, facing: Math.PI / 2 }, { parts: { fittings: LO.fittings } as never }); if (typeof document !== 'undefined') void headed(s.body, 'lo'); game.extras.add(s); game.light.edge?.on(s.body.group);
  return { s, waits(): void { s.hide(false); s.put(b.x, b.z, Math.PI / 2); }, away(): void { s.hide(true); } };
});
/** In at the small quiet door and up to her bench; and there she taps his sword */
export const bench: Beat = ({ game, fresh }) => {
  if (fresh) game.put('start'); const k = smith(game); k.waits(); let talk: Playing | null = null; k.s.looks = () => (flat(game.hero.pos, k.s.pos) < 5 ? game.hero.pos : null);
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, to: ROOM.bench, skip() { talk?.skip?.(); }, draw: (dt, b) => talk?.draw?.(dt, b), lens: (dt) => talk?.lens?.(dt) ?? null,
    tick(dt) { if (talk) return talk.tick(dt); if (flat(game.hero.pos, k.s.pos) < 2.2 && game.hero.grounded) { talk = talkOf(game, 'bench', k.s, 'lo', { his: 0.15, theirs: 0 }); game.sound('table_tap', k.s.pos); } return 'on'; }, stop() { talk?.stop(); },
  } as Playing;
};

/** From the damper to him, in one picture: the plates light one row after another, and the blade comes out of the fire */
export class Enters {
  t = 0; private stage = 0; private at = 0; private row = 0;
  constructor(private readonly game: Game, private readonly fight: LoFight) { const { foe, mind } = fight; Object.assign(foe.pos, out(-0.6, -4.4)); foe.facing = Math.PI; mind.look.iron = null; mind.acts = { stance: 'lo_walks', at: THERE.damper, pace: 1.3 }; }
  tick(dt: number): boolean {
    const { fight, game } = this, { foe, mind } = fight, sound = (id: string): void => { game.sound(id, here(foe.pos)); }; this.t += dt; const { t } = this, near = (p: Vec): boolean => flat(foe.pos, p) < 0.1;
    if (this.stage === 0 && near(THERE.damper)) { this.stage = 1; this.at = t; mind.acts = { stance: 'lo_looks', face: out(ROOM.damper.x, -9) }; sound('lever'); sound('furnace'); }
    else if (this.stage === 1) {
      const rows = [...new Set(fight.plates.map((p) => p.at.z))].sort((a, b) => a - b), due = Math.floor((t - this.at) / 0.6); if (this.row < rows.length && due > this.row) { for (const p of fight.plates) if (p.at.z === rows[this.row]) p.light(); else if (p.at.z === rows[this.row - 2]) p.cool(); this.row++; }
      if (this.row >= rows.length) { this.stage = 2; mind.acts = { stance: 'lo_walks', at: THERE.rack, pace: 1.4, face: out(0, -9) }; }
    } else if (this.stage === 2 && near(THERE.rack)) { this.stage = 3; this.at = t; mind.acts = { stance: 'lo_picks', face: out(0, -9) }; }
    else if (this.stage === 3 && t - this.at > 0.7) { this.stage = 4; this.at = t; Object.assign(mind.look, { iron: 'soft', heat: 1, sag: 1 }); sound('hit_metal'); for (const p of fight.plates) p.cool(); mind.acts = { stance: 'lo_walks', at: THERE.at, pace: 1.3, face: fight.fight.hero.pos }; }
    else if (this.stage === 4 && t - this.at > 1) { this.stage = 5; this.at = t; game.says('m10/entrance.lo'); }
    else if (this.stage === 5 && t - this.at > 2.4) return true;
    return t > 15;
  }
  lens(): Lens { const p = here(this.fight.foe.pos), e = ease(this.t / 9); return shot(V(-2.6 + 1.2 * e, 0.55 + 0.7 * e, 1.6 + 0.9 * e), V(p.x * 0.8, 1.0, p.z), 48 - 4 * e); }
  over(): void { const { mind, foe, plates } = this.fight; mind.acts = null; Object.assign(mind.look, { iron: 'soft', heat: 1, sag: 1 }); Object.assign(foe.pos, THERE.at); foe.facing = 0; for (const p of plates) p.cool(); }
}
/** Her wrist has opened. The good sword stands in the floor between two plates and hums; she bends to it with the ear that hears, and nods */
export class Ends {
  t = 0; private hums = 0; private readonly sword: THREE.Object3D; private readonly at: Vec;
  constructor(private readonly game: Game, private readonly fight: LoFight) {
    const { mind } = fight, p = here(fight.foe.pos), h = game.hero.pos, d = flat(h, p) || 1, x = Math.max(-4.6, Math.min(4.6, p.x)), z = Math.max(-3.8, Math.min(3.4, p.z)); this.at = V(x + ((h.x - p.x) / d) * 0.75, 0, z + ((h.z - p.z) / d) * 0.75); mind.look.iron = null; mind.acts = { stance: 'lo_listens', face: out(this.at.x, this.at.z) };
    this.sword = game.scene.getObjectByName(GOOD)!.clone(); this.sword.visible = true; this.sword.name = 'the good sword in the floor'; game.scene.add(this.sword); game.sound('jian_hit', this.at); game.sound('steel_snap', this.at);
  }
  tick(dt: number): boolean { this.t += dt; if (this.t > this.hums) { this.hums += 1.3; this.game.sound('duel_point', this.at); } return this.t > 5; }
  /** the point is a hand deep in the iron; its other end shivers till she has heard enough */
  draw(): void { const k = 0.09 * Math.exp(-this.t * 0.9); this.sword.position.set(this.at.x, 0.62, this.at.z); this.sword.rotation.set(Math.PI + k * Math.sin(this.t * 61), 0.6, 0.07 + k * Math.cos(this.t * 57)); }
  lens(): Lens { const p = here(this.fight.foe.pos), e = ease(this.t / 5), a = Math.atan2(p.x - this.at.x, p.z - this.at.z) + 1.35, far = 3.2 - 0.6 * e, room = (v: number, m: number): number => Math.max(-m, Math.min(m, v)); return shot(V(room(this.at.x + Math.sin(a) * far, 5.9), 0.95, room(this.at.z + Math.cos(a) * far, 5.4)), V(p.x * 0.35 + this.at.x * 0.65, 0.78, p.z * 0.35 + this.at.z * 0.65), 42); }
  over(): void { this.sword.removeFromParent(); }
}
