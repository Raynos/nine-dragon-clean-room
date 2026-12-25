// Mission 1, its end (missions/m01-m05.md, "8. The wreck"): his back to the pillar and forty men on the stair, every light in the market goes
// out, two seconds of nothing, one bulb, and Mrs Fong. Her lines bring the lamps back and the grille down, and then his leg gives way.
//
// `dark` ends when the bulb is on; `fong` is her talk. What happens hangs on the lines she has said, and all of it stands when the
// talk is skipped. Places are the market's marks: `stair` (its foot, facing into the market), `pillar`, `lamp`.
import type { Beat, Extra, Game, Lens, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import { KNEE } from '../hero/anim/animator';
import type { HeroState } from '../hero/state';
import { limps } from '../kit/limp';
import { lay, stairPlaces } from '../kit/wreck-hall';
import { films } from '../game/talk-view';
import { Frame } from '../zone/stories/as';
import { NOTHING } from '../look/light/one';
import { says } from './cabin';
import { marketCrowd, type Market } from './crowds';
import { FONG } from './folk';
import { Standing, headed, shot } from './standing';
import { partsOf, type Parts } from '../yard/parts';

export const END = {
  /** the forty stand for so long before the light goes; from then to the bulb; and how long one looks at her before she speaks (s) */ stands: 1, bulb: NOTHING + 0.5, looks: 1.4,
  /** his step, and how long he stays on his knee before it is over (s); how far he comes (m) */ step: 0.75, stays: 2.2, far: 0.6,
} as const;
/** the lamps have done with fluttering (s after they are back): from here on a cut may take a new exposure */
const LIT = 1.2;
/** The one bulb hangs behind her, and so do the lamps of her stall: her face was black in her own talk. So much of the talk's lamp (zone/city/key-light.ts) hangs before whoever is seen, by the bulb and once the lamps are back */
const FACES = { bulb: 1.2, lamps: 0.8 } as const;
const flat = (a: Vec, b: Vec) => { const x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z) || 1; return { x: x / d, z: z / d, d }; };

const markets = new WeakMap<Game, Promise<Market>>();
/** they live in the hall's own metres, wherever it lies */
async function crowd(game: Game): Promise<Market> {
  const at = lay(game.marks), frame = new Frame(game, () => at); frame.group.position.set(at.x, at.y, at.z); game.scene.add(frame.group); const all = await marketCrowd(frame.game), draw = all.draw.bind(all), stop = all.stop.bind(all), four = all.four.bind(all);
  const own = Object.assign(all, { draw: (dt: number) => { frame.follow(); draw(dt); }, four: (to: Vec | null, facing?: number) => { four(to && { x: to.x - at.x, y: to.y - at.y, z: to.z - at.z }, facing); }, stop: () => { stop(); frame.group.removeFromParent(); game.extras.delete(all); markets.delete(game); } }); game.extras.add(own); return own;
}
/** The market's people, and after them Mrs Fong, who waits under the floor: she takes a moment to make, and between the wreck and the dark there is none. Once for the place: whoever asks first brings them (the page as it opens it; the wreck, for the forty) */
export function marketOf(game: Game): Promise<Market> { let m = markets.get(game); if (!m) markets.set(game, (m = crowd(game).then((all) => { setTimeout(() => { void End.of(game, false); }); return all; }))); return m; }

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
  readonly turns = new Turns(); readonly fong: Standing; /** she has her own head on */ readonly faced: Promise<void>; private readonly hose: { at: Vec; facing: number }; private shut = false; private rang = false;
  private there = false; private readonly from: Vec; private readonly turned: number; private readonly way: { x: number; z: number };
  private constructor(private readonly game: Game, private readonly market: Market, parts?: Parts) {
    const { scene, marks } = game, lamp = marks.lamp.at, him = marks.pillar.at, foot = marks.stair, to = flat(lamp, him);
    this.fong = new Standing(scene, FONG, { ...lamp, facing: Math.atan2(to.x, to.z) }, { parts });
    this.faced = headed(this.fong.body, 'mrs-fong').then(() => { this.there = true; }); this.fong.looks = () => game.hero.pos; this.fong.speaks = () => says('m1/wreck', game.line) === 'fong'; this.fong.hide(true);
    // (the hose lies behind her, on the side of the stair, clear of all four pictures)
    const s = flat(lamp, foot.at); this.hose = { at: { x: lamp.x - to.x * 2.6 + s.x * 0.9, y: lamp.y, z: lamp.z - to.z * 2.6 + s.z * 0.9 }, facing: Math.atan2(to.x, to.z) };
    game.show('grille', 'up');
    // to leave: past her, on the side of the stair, where it is open
    this.from = { ...him }; const hers = flat(him, lamp), k = s.x * hers.x + s.z * hers.z, w = { x: hers.x + (s.x - hers.x * k) * 0.25, z: hers.z + (s.z - hers.z * k) * 0.25 }, l = Math.hypot(w.x, w.z) || 1;
    this.way = { x: w.x / l, z: w.z / l }; this.turned = Math.atan2(hers.x, hers.z); game.extras.add(this);
  }
  /** the one that is ready. Null: it is not */
  static now(game: Game): End | null { const e = ends.get(game); return e?.there ? e : null; }
  static async of(game: Game, fresh: boolean): Promise<End> {
    const market = await marketOf(game); limps(game.him); const parts = ends.has(game) ? undefined : await partsOf(FONG, 'npc', true); let e = ends.get(game); if (!e) ends.set(game, (e = new End(game, market, parts)));
    // (begun here, he has not seen them come down)
    await e.faced; if (fresh) { game.put('pillar'); if (!market.forty.there) market.forty.stands(stairPlaces()); } return e;
  }

  lightsOut(): void { if (this.turns.out >= 0) return; this.turns.out = 0; this.game.light.blackout(); this.market.still(true); this.game.sound('lights-out'); }
  /** one tick of the talk */
  goes(dt: number, line: string | null, over: boolean): void {
    const { turns, game, from, way } = this; turns.tick(dt, line, over); this.world();
    if (turns.steps >= 0) { const k = turns.step, s = k * k * (3 - 2 * k) * END.far; game.hero.carry({ x: from.x + way.x * s, y: game.hero.pos.y, z: from.z + way.z * s }, 0); }
    const want = turns.steps < 0 ? this.turned : Math.atan2(way.x, way.z), off = angDiff(game.hero.facing, want); game.hero.facing += Math.sign(off) * Math.min(Math.abs(off), 3.2 * dt);
  }
  /** what the light brings with it */
  world(): void {
    const { turns, game, fong } = this;
    if (!this.rang && turns.out >= END.bulb) { this.rang = true; game.sound('bulb', game.marks.lamp.at); fong.hide(false); }
    if (!this.shut && turns.lit >= 0) { this.shut = this.rang = true; fong.hide(false); this.market.four(this.hose.at, this.hose.facing); this.market.still(false); game.light.back(); game.sound('lamps-on'); game.show('grille', 'down'); game.sound('grille', game.marks.stair.at); }
  }
  tick(dt: number): void { this.fong.tick(dt); }
  draw(dt: number): void { this.fong.draw(dt); if (this.anew > 0) { this.anew--; (this.game.light as object as { dark?: { anew(): void } }).dark?.anew(); } }
  /** Pictures left to be exposed for themselves. After a cut the eye would go on from the picture before: the stall would burn out after the dark pillar */
  private anew = 0; private seen: string | null = null;
  private cut(to: string): void { if (to !== this.seen && this.seen !== null && this.turns.lit > LIT) this.anew = 3; this.seen = to; }
  stop(): void { this.fong.stop(); this.market.four(null); this.game.extras.delete(this); ends.delete(this.game); }

  /** the talk is over: his own lens goes on from the side of the last picture, and not from wherever it hung in the fight */
  hands(): void { const { cam } = this.game, { look } = this.lens(null); cam.yaw = look.yaw; cam.pitch = -0.12; cam.cut(); }

  /** his body: he stands with the sword down, takes one step, and is on one knee */
  body(): HeroState {
    const { hero } = this.game, { turns, way } = this, k = turns.knee, going = turns.steps >= 0 && k === null, pace = END.far / END.step;
    // (what is not named here stays as the fight had it: the block he stood in would never end)
    return { pos: { ...hero.pos }, facing: hero.facing, vel: { x: going ? way.x * pace : 0, y: 0, z: going ? way.z * pace : 0 }, grounded: true, armed: true, action: null, clip: null, blow: null, mode: k === null ? 'move' : 'down', down: k === null ? null : { t: k, knee: true }, lookAt: turns.steps < 0 ? { x: this.fong.pos.x, y: this.fong.pos.y + 1.55, z: this.fong.pos.z } : null };
  }
  /** Pictures cut hard: him with his back to the pillar, until the light is gone; her; the stair behind its grille; him; and the two of them, with him on his knee */
  lens(line: string | null): Lens {
    const l = this.picture(line), { turns, seen, game, fong } = this, up = ({ x, y, z }: Vec, eyes = 1.5): Vec => ({ x, y: y + eyes, z }), him = up(game.hero.pos, turns.knee === null ? 1.5 : 1.05);
    films(turns.out < END.bulb || seen === 'stair' ? null : { eye: l.eye, faces: seen === 'tao' ? [him] : seen === 'both' ? [him, up(fong.pos)] : [up(fong.pos)], much: turns.lit < 0 ? FACES.bulb : FACES.lamps }); return l;
  }
  private picture(line: string | null): Lens {
    const { turns, game } = this, a = game.camera.aspect, p = game.hero.pos, f = this.fong.pos, to = flat(f, p), mid = { x: (p.x + f.x) / 2, y: p.y, z: (p.z + f.z) / 2 }, { at: stair, facing } = game.marks.stair;
    // `side`: square to the line between them, where the hall is open: towards the stair
    const s = flat(mid, stair), k = s.x * to.x + s.z * to.z, l = Math.hypot(s.x - to.x * k, s.z - to.z * k) || 1, side = { x: (s.x - to.x * k) / l, z: (s.z - to.z * k) / l }, by = (o: Vec, on: number, off: number, y: number): Vec => ({ x: o.x + to.x * on + side.x * off, y: p.y + y, z: o.z + to.z * on + side.z * off });
    if (turns.out < END.bulb) return shot(by(p, -2.3, 1.1, 1.35), by(p, 0, 0, 1.3), 40, a);
    const tao = says('m1/wreck', line) === 'tao'; this.cut(turns.steps >= 0 ? 'both' : line === 'eleven' ? 'stair' : tao ? 'tao' : 'fong');
    // (upright on a phone the two would stand outside the picture: from farther off, out in the aisle)
    if (turns.steps >= 0 && a < 1) return shot(by(mid, 0.4, 5.2, 1.6), by(mid, 0.1, 0, 1), 36, a);
    if (turns.steps >= 0) return shot(by(mid, 0.7, 2.7, 1.5), by(mid, 0.12, 0, 0.88), 48, a);
    if (line === 'eleven') { const x = Math.sin(facing), z = Math.cos(facing); return shot({ x: stair.x + x * 5.4 + z * 0.5, y: stair.y + 1.65, z: stair.z + z * 5.4 - x * 0.5 }, { x: stair.x - x * 1.75, y: stair.y + 1.5, z: stair.z - z * 1.75 }, 42, a); }
    if (tao) return shot(by(p, -1.7, 0.55, 1.5), by(p, 0, 0, 1.42), 36, a);
    return shot(by(f, 2.1, 0.6, 1.5), by(f, 0, 0, 1.36), 38, a);
  }
}
const ends = new WeakMap<Game, End>();
/** The mission is over, and the place goes on without it: she of the scene goes. In the city nobody else ends her, and she stood beside the market's own Mrs Fong for good */
export const clears = (game: Game): void => { ends.get(game)?.stop(); };

/** Begins in this very picture if she is ready: while a beat is awaited nobody holds the lens, and the picture jumps */
const withEnd = (play: (end: End, game: Game) => Playing): Beat => ({ game, fresh }) => { const e = fresh ? null : End.now(game); return e ? play(e, game) : End.of(game, fresh).then((x) => play(x, game)); };
/** The boots stop, and the light goes. Done when the bulb has shown her */
export const dark: Beat = withEnd((end, game) => {
  let t = 0, left = false;
  return {
    hands: 'none',
    tick(dt) { t += dt; game.fight.fighter.parrying = 0.1; if (t >= END.stands || left) end.lightsOut(); end.turns.tick(dt, null); end.world(); return left || end.turns.seen ? 'done' : 'on'; },
    skip() { left = true; }, lens: () => end.lens(null), stop() { films(null); },
  };
});
/** Her talk, the lamps, the grille, his step and his knee */
export const fong: Beat = withEnd((end, game) => {
  end.lightsOut(); let talk: ReturnType<Game['talk']> | null = null, over = false;
  return {
    hands: 'none',
    tick(dt) {
      // (come here by a skip, one still waits for the bulb: her first line is not said into the dark)
      if (!over && !talk && end.turns.seen) talk = game.talk('wreck'); if (talk && !over && talk.tick(dt) !== 'on') over = true;
      end.goes(dt, over ? null : game.line, over); return over && end.turns.over ? 'done' : 'on';
    },
    skip() { if (talk) talk.skip?.(); else over = true; }, draw(dt, between) { if (!over) talk?.draw?.(dt, between); }, lens: () => end.lens(game.line), body: () => end.body(), stop() { talk?.stop(); if (over) end.hands(); films(null); },
  };
});
