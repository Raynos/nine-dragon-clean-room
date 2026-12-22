// Mission 1, its end (missions/m01-m05.md, "8. The wreck"): his back to the pillar and forty men on the stair, every light in the market goes
// out, two seconds of nothing, one bulb, and Mrs Fong. Her lines bring the lamps back and the grille down, and then his leg gives way.
//
// `dark` ends when the bulb is on; `fong` is her talk. What happens hangs on the lines she has said, and all of it stands when the
// talk is skipped. Places are the market's marks: `stair` (its foot, facing into the market), `pillar`, `lamp`.
import type { Beat, Extra, Game, Lens } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { KNEE } from '../hero/anim/animator';
import type { HeroState } from '../hero/state';
import { NOTHING } from '../look/light/one';
import { says } from './cabin';
import { marketCrowd, type Market } from './crowds';
import { FONG } from './folk';
import { Standing } from './standing';

export const END = {
  /** the forty stand for so long before the light goes; from then to the bulb; and how long one looks at her before she speaks (s) */ stands: 1, bulb: NOTHING + 0.5, looks: 1.4,
  /** his step, and how long he stays on his knee before it is over (s); how far he comes (m) */ step: 0.75, stays: 2.2, far: 0.6,
} as const;
const flat = (a: Vec, b: Vec) => { const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, d }; };

const markets = new WeakMap<Game, Promise<Market>>();
/** The market's people, once for the place: whoever asks first brings them (the page as it opens it; the wreck, for the forty) */
export function marketOf(game: Game): Promise<Market> { let m = markets.get(game); if (!m) markets.set(game, (m = marketCrowd(game).then((all) => { game.extras.add(all); return all; }))); return m; }

/** what happens to him and the market, whatever is on the screen. Pure time: `tick` is told how far she is */
export class Turns {
  /** since the light went (s), -1 before; since the lamps came back; since he took his step */
  out = -1; lit = -1; steps = -1; private readonly said = new Set<string>();
  /** `line`: on the screen now. `over`: she has finished, or was skipped */
  tick(dt: number, line: string | null, over = false): void {
    if (this.out >= 0) this.out += dt; if (this.lit >= 0) this.lit += dt; if (this.steps >= 0) this.steps += dt;
    if (line) this.said.add(line); const past = (id: string): boolean => over || (this.said.has(id) && line !== id);
    if (this.lit < 0 && past('light')) this.lit = 0; if (this.steps < 0 && past('now')) this.steps = 0;
  }
  /** the bulb is on, and one has looked at her */
  get seen(): boolean { return this.out >= END.bulb + END.looks; }
  get over(): boolean { return this.steps >= END.step + KNEE.knee + END.stays; }
  /** how far his step is, 0 to 1, and how long he has been going down on his knee; null: not yet */
  get step(): number { return Math.min(1, Math.max(0, this.steps / END.step)); }
  get knee(): number | null { return this.steps < END.step ? null : Math.min(this.steps - END.step, KNEE.over[0] - 0.01); }
}

class End implements Extra {
  readonly turns = new Turns(); readonly fong: Standing; private readonly hose: { at: Vec; facing: number }; private shut = false; private rang = false;
  private readonly from: Vec; private readonly turned: number; private readonly way: { x: number; z: number };
  private constructor(private readonly game: Game, private readonly market: Market) {
    const { scene, marks } = game, lamp = marks.lamp.at, him = marks.pillar.at, foot = marks.stair, to = flat(lamp, him), side = { x: to.z, z: -to.x };
    this.fong = new Standing(scene, FONG, { x: lamp.x + side.x * 0.45, y: lamp.y, z: lamp.z + side.z * 0.45, facing: Math.atan2(to.x, to.z) });
    this.fong.looks = () => game.hero.pos; this.fong.speaks = () => says('m1/wreck', game.line) === 'fong'; this.fong.body.group.visible = false;
    // (the hose lies between her and the stair, on the side away from him)
    const s = flat(lamp, foot.at), off = Math.sign(s.z * -to.x + s.x * to.z) || 1; this.hose = { at: { x: lamp.x + s.x * 2.6 - s.z * 1.5 * off, y: lamp.y, z: lamp.z + s.z * 2.6 + s.x * 1.5 * off }, facing: Math.atan2(-s.x, -s.z) };
    game.show('grille', 'up');
    // to leave: past her, away from the stair
    this.from = { ...him }; const out = flat(foot.at, him), hers = flat(him, lamp), k = out.x * hers.x + out.z * hers.z, w = { x: out.x - hers.x * Math.max(0, k), z: out.z - hers.z * Math.max(0, k) }, l = Math.hypot(w.x, w.z) || 1;
    this.way = { x: w.x / l, z: w.z / l }; this.turned = Math.atan2(hers.x, hers.z); game.extras.add(this);
  }
  static async of(game: Game, fresh: boolean): Promise<End> {
    const market = await marketOf(game), { at, facing } = game.marks.stair; let e = ends.get(game); if (!e) ends.set(game, (e = new End(game, market)));
    // (begun here, he has not seen them come down)
    if (fresh) { game.put('pillar'); if (!market.forty.there) market.forty.come(at, facing, true); } return e;
  }

  lightsOut(): void { if (this.turns.out >= 0) return; this.turns.out = 0; this.game.light.blackout(); this.game.sound('lights-out'); }
  /** one tick of the talk */
  goes(dt: number, line: string | null, over: boolean): void {
    const { turns, game, from, way } = this; turns.tick(dt, line, over); this.world();
    if (turns.steps >= 0) { const k = turns.step, s = k * k * (3 - 2 * k) * END.far; game.hero.carry({ x: from.x + way.x * s, y: game.hero.pos.y, z: from.z + way.z * s }, 0); }
    const want = turns.steps < 0 ? this.turned : Math.atan2(way.x, way.z), off = angDiff(game.hero.facing, want); game.hero.facing += Math.sign(off) * Math.min(Math.abs(off), 3.2 * dt);
  }
  /** what the light brings with it */
  world(): void {
    const { turns, game, fong } = this;
    if (!this.rang && turns.out >= END.bulb) { this.rang = true; game.sound('bulb', game.marks.lamp.at); fong.body.group.visible = true; }
    if (!this.shut && turns.lit >= 0) { this.shut = this.rang = true; fong.body.group.visible = true; this.market.four(this.hose.at, this.hose.facing); game.light.back(); game.sound('lamps-on'); game.show('grille', 'down'); game.sound('grille', game.marks.stair.at); }
  }
  tick(dt: number): void { this.fong.tick(dt); }
  draw(dt: number): void { if (this.fong.body.group.visible) this.fong.draw(dt); }
  stop(): void { this.fong.stop(); this.market.four(null); this.game.extras.delete(this); ends.delete(this.game); }

  /** his body: he stands with the sword down, takes one step, and is on one knee */
  body(): HeroState {
    const { hero } = this.game, { turns, way } = this, k = turns.knee, going = turns.steps >= 0 && k === null, pace = END.far / END.step;
    return { pos: { ...hero.pos }, facing: hero.facing, vel: { x: going ? way.x * pace : 0, y: 0, z: going ? way.z * pace : 0 }, grounded: true, armed: true, mode: k === null ? 'move' : 'down', down: k === null ? null : { t: k, knee: true }, lookAt: turns.steps < 0 ? { x: this.fong.pos.x, y: this.fong.pos.y + 1.55, z: this.fong.pos.z } : null };
  }
  /** Four pictures, cut hard: her, the stair behind its grille, him, and the two of them with him on his knee */
  lens(line: string | null): Lens | null {
    const { turns, game } = this, p = game.hero.pos, f = this.fong.pos; if (turns.out < END.bulb) return null;
    const to = flat(f, p), mid = { x: (p.x + f.x) / 2, y: p.y, z: (p.z + f.z) / 2 }, stair = game.marks.stair.at, s = flat(mid, stair), sign = Math.sign(s.x * to.z - s.z * to.x) || 1, side = { x: to.z * -sign, z: -to.x * -sign };
    if (turns.steps >= 0) return shot({ x: mid.x + side.x * 2.9, y: p.y + 0.85, z: mid.z + side.z * 2.9 }, { ...mid, y: p.y + 0.8 }, 48);
    if (line === 'eleven') return shot({ x: mid.x - s.x * 1.4 + side.x * 0.4, y: p.y + 1.75, z: mid.z - s.z * 1.4 + side.z * 0.4 }, { x: stair.x, y: stair.y + 1.35, z: stair.z }, 44);
    if (says('m1/wreck', line) === 'tao') return shot({ x: p.x - to.x * 1.7 + side.x * 0.55, y: p.y + 1.5, z: p.z - to.z * 1.7 + side.z * 0.55 }, { x: p.x, y: p.y + 1.42, z: p.z }, 36);
    return shot({ x: f.x + to.x * 2.1 + side.x * 0.6, y: f.y + 1.5, z: f.z + to.z * 2.1 + side.z * 0.6 }, { x: f.x, y: f.y + 1.36, z: f.z }, 38);
  }
}
const ends = new WeakMap<Game, End>();
const shot = (eye: Vec, at: Vec, fov: number): Lens => ({ eye, look: { yaw: Math.atan2(eye.x - at.x, eye.z - at.z), pitch: Math.atan2(at.y - eye.y, Math.hypot(at.x - eye.x, at.z - eye.z)) }, fov });

/** The boots stop, and the light goes. Done when the bulb has shown her */
export const dark: Beat = async ({ game, fresh }) => {
  const end = await End.of(game, fresh); let t = 0, left = false;
  return {
    hands: 'none',
    tick(dt) { t += dt; game.fight.fighter.parrying = 0.1; if (t >= END.stands || left) end.lightsOut(); end.turns.tick(dt, null); end.world(); return left || end.turns.seen ? 'done' : 'on'; },
    skip() { left = true; }, lens: () => end.lens(null), stop() {},
  };
};
/** Her talk, the lamps, the grille, his step and his knee */
export const fong: Beat = async ({ game, fresh }) => {
  const end = await End.of(game, fresh); end.lightsOut(); let talk: ReturnType<Game['talk']> | null = null, over = false;
  return {
    hands: 'none',
    tick(dt) {
      // (come here by a skip, one still waits for the bulb: her first line is not said into the dark)
      if (!over && !talk && end.turns.seen) talk = game.talk('wreck'); if (talk && !over && talk.tick(dt) !== 'on') over = true;
      end.goes(dt, over ? null : game.line, over); return over && end.turns.over ? 'done' : 'on';
    },
    skip() { if (talk) talk.skip?.(); else over = true; }, draw(dt, between) { if (!over) talk?.draw?.(dt, between); }, lens: () => end.lens(game.line), body: () => end.body(), stop() { talk?.stop(); },
  };
};
