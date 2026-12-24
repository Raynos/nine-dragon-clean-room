// Mission 9 round her two bets: Lady Sung at her table, the talks, and the buttons under the cup.
import * as THREE from 'three/webgpu';
import type { Game, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { angDiff, Rng } from '../../core/rng';
import { says } from '../cabin';
import { flat, once, shot } from '../m2/talks';
import { headed, shot as framed, Standing } from '../standing';
import { SUNG_BODY, sungThings } from '../../foes/bosses/sung-body';
import { Folk } from './folk';
import type { Doorway } from '../m3/where';
import { ROOM } from './room';
import type { SungFight } from './sung';

/** she herself outside her fight */
export const lady = once((game: Game) => {
  const s = new Standing(game.scene, SUNG_BODY, { x: ROOM.sits.x, z: ROOM.sits.z, facing: 0 }, { parts: { fittings: SUNG_BODY.fittings } as never }), things = sungThings(s.body, 'head'); if (typeof document !== 'undefined') void headed(s.body, 'sung'); things.sword.visible = false; game.extras.add(s); game.light.edge?.on(s.body.group);
  return { s, things, away(): void { s.hide(true); }, stands(at: Vec, facing: number): void { s.hide(false); s.put(at.x, at.z, facing); s.pos.y = 0; } };
});
/** what is kept from beat to beat: did he count right (null: he was not asked), and her people */
export const stateOf = once((game: Game) => ({
  right: null as boolean | null, folk: null as Folk | null,
  async make(): Promise<void> { lady(game).away(); this.folk = await Folk.of(game).catch((e: unknown) => { console.warn('her people do not come:', e); return null; }); },
}));
/** a talk with her over her table: whoever has the word is in the picture, past the other's shoulder */
export function talks(game: Game, id: string): Playing {
  const talk = game.talk(`m9/${id}`), quest = `m9/${id}`, { s } = lady(game); let last = 'sung'; lady(game).stands(ROOM.sits, 0); game.put('table'); s.looks = () => game.hero.pos; s.speaks = () => says(quest, game.line) === 'sung';
  return {
    hands: 'none', ...(talk.skip ? { skip: () => talk.skip!() } : {}), draw: (dt, k) => talk.draw?.(dt, k), stop() { s.speaks = null; talk.stop(); },
    tick(dt) { const { hero } = game, off = angDiff(hero.facing, Math.atan2(s.pos.x - hero.pos.x, s.pos.z - hero.pos.z)); hero.facing += Math.sign(off) * Math.min(Math.abs(off), 5 * dt); last = says(quest, game.line) ?? last; return talk.tick(dt); },
    lens() {
      const his = last === 'tao', p = game.hero.pos, a = his ? p : s.pos, b = his ? s.pos : p, d = Math.max(0.8, flat(a, b)), x = (b.x - a.x) / d, z = (b.z - a.z) / d, high = his ? 1.52 : 1.5, far = Math.min(1.9, d * 0.8);
      return shot({ x: a.x + x * far + z * 0.55, y: high + 0.05, z: a.z + z * far - x * 0.55 }, { x: a.x, y: high - 0.08, z: a.z }, 40);
    },
  };
}

/** Her entrance, one shot: she finishes the hand she is playing, gets up, and comes round her table on to the floor */
export class Enters {
  t = 0; private leg = -1; private said = false; private readonly way: readonly Vec[] = [{ x: 2.7, y: 0, z: -5.45 }, { x: 2.65, y: 0, z: -3.9 }, ROOM.at];
  /** (she is the city's, and her way over the floor is the room's: `door`) */
  constructor(private readonly game: Game, private readonly fight: SungFight, private readonly door: Doorway) { Object.assign(fight.foe.pos, this.out(ROOM.sits)); fight.foe.facing = door.out; fight.mind.acts = { stance: 'sits' }; }
  private out(p: Vec): Vec { return this.door.to(p.x, p.y, p.z); }
  tick(dt: number): boolean {
    const { fight, game } = this, way = this.way.map((p) => this.out(p)), him = this.out(game.hero.pos), { foe, mind } = fight; this.t += dt; if (this.t < 1.5) return false;
    if (this.leg < 0 || (this.leg < way.length && flat(foe.pos, way[this.leg]) < 0.12)) { if (this.leg < 0) game.sound('cards', this.door.from(foe.pos)); this.leg++; mind.acts = this.leg < way.length ? { stance: 'walks', at: way[this.leg], pace: 1.75, face: him } : { stance: 'stands', face: him }; }
    if (!this.said && this.leg >= way.length - 1) { this.said = true; game.says('m9/entrance.sung'); }
    return this.t > 10 || (this.leg >= way.length && this.t > 8);
  }
  lens(): Lens { const foe = { pos: this.door.from(this.fight.foe.pos) }, e = ease(this.t / 7.5); return framed({ x: -1.9 + 0.9 * e, y: 1.25 + 0.15 * e, z: -2.4 + 3.4 * e }, { x: foe.pos.x, y: 1.05 + 0.2 * Math.min(1, this.t / 2.2), z: foe.pos.z }, 40, this.game.camera.aspect); }
  over(): void { Object.assign(this.fight.foe.pos, this.out(ROOM.at)); this.fight.mind.acts = null; }
}

// ---------------------------------------------------------------- the buttons
const WORDS = ['None left over', 'One left over', 'Two left over', 'Three left over'] as const;
export const COUNT = { /** s the cup is up */ up: 2, /** the fewest, and how many more at most */ least: 13, more: 9, /** s between two fours that are pushed aside */ four: 0.28 } as const;
/** where they lie, never two on each other */
export function strewn(n: number, rng: Rng): [number, number][] {
  const all: [number, number][] = [];
  for (let tried = 0; all.length < n && tried < 9000; tried++) { const a = rng.next() * Math.PI * 2, d = Math.sqrt(rng.next()) * 0.17, x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d; if (all.every(([p, q]) => Math.hypot(p - x, q - z) > 0.041)) all.push([x, z]); }
  return all;
}
const ease = (k: number): number => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
/** The talk, the cup up for two seconds, his answer in one of four bowls, and then she counts them off in fours before his eyes */
export function count(game: Game): Playing {
  let talk: Playing | null = talks(game, 'cup'), t = 0, stage: 'talk' | 'up' | 'asks' | 'counts' = 'talk', answer = -1, told = 0;
  const rng = new Rng(Math.floor(Math.random() * 1e9)), state = stateOf(game), all = strewn(COUNT.least + Math.floor(rng.next() * (COUNT.more + 1)), rng), left = all.length % 4, fours = Math.floor(all.length / 4); state.right = null;
  const g = new THREE.Group(), brass = new THREE.MeshStandardNodeMaterial({ color: 0xd9a23c, roughness: 0.28, metalness: 0.9 }), black = new THREE.MeshStandardNodeMaterial({ color: 0x120c0a, roughness: 0.25 }), geo = new THREE.CylinderGeometry(0.0175, 0.0185, 0.007, 20);
  const buttons = all.map(([x, z]) => { const m = new THREE.Mesh(geo, brass); m.position.set(x, 0.004, z); m.castShadow = true; g.add(m); return m; }), cup = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.16, 36, 1).translate(0, 0.08, 0), black); cup.castShadow = true; g.add(cup); g.position.set(ROOM.cup.x, ROOM.cup.y, ROOM.cup.z); game.scene.add(g);
  const goes = (to: typeof stage): void => { stage = to; t = 0; };
  return {
    get hands() { return stage === 'asks' ? 'walk' as const : 'none' as const; }, skip() { if (talk) talk.skip?.(); else if (stage === 'counts') t = 99; },
    use() {
      if (stage !== 'asks') return null; const h = game.hero.pos; let k = 0; ROOM.bowls.forEach((x, i) => { if (Math.abs(x - h.x) < Math.abs(ROOM.bowls[k] - h.x)) k = i; }); if (h.z > -ROOM.hz + 1.7 || Math.abs(ROOM.bowls[k] - h.x) > 0.9) return null;
      return { at: { x: ROOM.bowls[k], y: 1.05, z: -ROOM.hz }, word: WORDS[k], press() { answer = k; state.right = k === left; game.sound('coin', game.hero.pos); goes('counts'); } };
    },
    tick(dt) {
      if (talk) { const is = talk.tick(dt); if (is !== 'done') return is; talk.stop(); talk = null; goes('up'); game.sound('lid', ROOM.cup); return 'on'; }
      t += dt; if (stage === 'up' && t > COUNT.up + 0.75) { game.sound('table_tap', ROOM.cup); goes('asks'); }
      if (stage === 'counts') { const n = Math.min(fours, Math.floor((t - 0.7) / COUNT.four)); if (n > told) { told = n; game.sound('click', ROOM.cup); } if (t > 0.7 + COUNT.four * fours + 2) { game.sound(answer === left ? 'yes' : 'no', ROOM.cup); return 'done'; } }
      return 'on';
    },
    draw(dt, k) {
      talk?.draw?.(dt, k); const up = stage === 'up' ? ease(t / 0.35) - ease((t - COUNT.up - 0.35) / 0.3) : stage === 'counts' ? ease(t / 0.4) : 0; cup.position.set(0.5 * up, 0.22 * Math.sin(Math.min(1, up) * Math.PI * 0.75), 0); cup.visible = stage !== 'counts' || up < 1;
      if (stage === 'counts') buttons.forEach((b, i) => { const row = Math.floor(i / 4), over = i >= all.length - left, e = ease((t - 0.7 - COUNT.four * row) / 0.25), x = over ? ((i % 4) - (left - 1) / 2) * 0.05 + 0.04 : -0.36 + row * 0.055, z = over ? 0 : -0.06 + (i % 4) * 0.042; b.position.x = all[i][0] + (x - all[i][0]) * e; b.position.z = all[i][1] + (z - all[i][1]) * e; });
    },
    lens(dt): Lens | null { if (talk) return talk.lens?.(dt) ?? null; if (stage === 'asks') return null; const c = ROOM.cup, { aspect } = game.camera; return framed({ x: c.x, y: c.y + (aspect < 1 ? 0.95 : 0.8), z: c.z + 0.34 }, c, 42, aspect); },
    stop() { talk?.stop(); game.scene.remove(g); geo.dispose(); },
  };
}
