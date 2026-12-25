// The climb: Yun is the legs, he throws the hook and cuts the washing lines (kit/rooms/climb.ts has the rules). Here are the beats that cut it
// into pieces for the words, and the bodies: him on her back, her on the ledge, the torches and the sheets.
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Place } from '../../core/place';
import type { Hero } from '../../hero/hero';
import { GANG } from '../../hero/gang';
import type { HeroState } from '../../hero/state';
import { TAO } from '../../kit/carry';
import { bodyOf, lendHat, seat, setDown } from '../../kit/people';
import { Pair } from '../../kit/rooms/climb';
import type { Line } from '../../kit/torches';
import { bodyState } from '../../move/body';
import type { Doorway } from '../m3/where';
import { Standing } from '../standing';
import { ClimbWords } from './climb-words';
import { once } from './talks';
import { TOWER } from './valley';
import { beam, washing } from './wall-look';

/** where each piece begins again, and how high he has to stand for the next (m) */
const FROM = { carried: 'foot', burnt: 'first', fair: 'second', alone: 'ledge' } as const, UP = { carried: 19.5, burnt: 30.5 } as const, /** and where it leads */ TO = { carried: 'first', burnt: 'second', fair: 'ledge', alone: 'top' } as const;

/** She talks as she climbs: at the kit's 3.5 m/s they would be up before she has said a third of it. Still faster than he is (2.2) */
const PACE = { up: 2.5, side: 2.2 };

/** The wall hangs in the city (cliff.ts): the rules and the beats think in its metres, but the two bodies stand in the city's own scene. Said before the climb is made */
export const HANGS = new WeakMap<Game, { door: Doorway; city: Game; /** what she waves at, and the streets with no light: where they are in the city */ tower?: Vec; dark?: Vec; /** where the two stand for the view, and where the lens is, first and then: on the road, with nothing before the tower */ view?: Readonly<Record<'tao' | 'yun' | 'first' | 'then', Vec>> }>();

class Climb implements Extra {
  /** she waves at somebody across the gap: for so long already (s), or not */ waves = -1; /** the guards' torches are drawn: not while one looks at the city */ torch = true; pair!: Pair; readonly yun: Hero = bodyOf('yun'); private reach = 0; private state: HeroState | null = null; private readonly rider: Hero;
  private readonly beams: ReturnType<typeof beam>[] = []; private readonly sheets: { l: Line; w: ReturnType<typeof washing>; /** which torch shines on them */ by: number; /** 1, or less while they hang between the lens and him */ thick: number }[] = []; private readonly guards: Standing[] = []; private readonly group = new THREE.Group();
  /** the game whose scene the bodies stand in, and a point and a turn of the wall there */ private readonly out: Game; private readonly door: Doorway | null; private readonly tower: Vec;
  constructor(private readonly game: Game) {
    const { him } = game, { group } = this, hangs = HANGS.get(game); this.out = hangs?.city ?? game; this.door = hangs?.door ?? null; this.tower = hangs?.tower ?? { x: TOWER.x, y: 40, z: TOWER.z }; this.words = new ClimbWords(game); game.scene.add(group); this.out.scene.add(this.yun.group); this.begins();
    // (the page draws him; so what the seat says about him is kept, and handed to it)
    this.rider = { rig: him.rig, carried: him.carried.bind(him), update: (_dt: number, st: HeroState) => { this.state = st; } } as unknown as Hero;
    const { torches } = this.pair;
    for (const t of torches.torches) {
      const b = beam(t.half); group.add(b.group); this.beams.push(b);
      this.guards.push(new Standing(group, GANG.cleaver_boy[0], { x: t.from.x, y: t.from.y - 1.6, z: t.from.z, facing: Math.PI }));
    }
    for (const l of torches.lines) { const w = washing(l); group.add(w.group); this.sheets.push({ l, w, thick: 1, by: Math.max(0, torches.torches.findIndex((t) => t.id === (l.id === 'one' ? 'low' : 'high'))) }); }
    game.extras.add(this);
  }
  /** what they say on the way up */ readonly words: ClimbWords;
  /** the highest floor he has stood on with her: there he begins again */ private top = 0;
  /** she has let him down on the ledge: whoever is caught after that begins there, without her */ parted = false;
  /** where a piece begins (again) */
  from(id: keyof typeof FROM): string { return id === 'alone' || this.parted ? FROM.alone : this.top > UP.burnt ? FROM.fair : this.top > UP.carried ? FROM.burnt : FROM[id]; }
  stands(): void { const { hero } = this.game; if (hero.grounded && !this.pair.yun) this.top = Math.max(this.top, hero.pos.y); }
  /** from the very foot, with all its words */
  anew(): void { this.top = 0; this.parted = false; this.words.anew(); this.begins(); }
  /** on her back again, wherever he stands */
  begins(): void { const { hero } = this.game; hero.empty(); hero.onCarry = null; hero.limp = 0; hero.rooted = false; this.pair = new Pair((this.game as Game & { place: Place }).place, hero); hero.trade = { ...hero.trade, ...PACE }; }
  private to(p: Vec): Vec { return this.door ? this.door.to(p.x, p.y, p.z) : p; }
  private get turn(): number { return this.door?.out ?? 0; }
  /** he stands on his own feet, where he is */ down(): void { const { hero } = this.out; setDown(this.rider, hero.pos, hero.facing); }
  /** she has let him down already, on the ledge */
  apart(): void { const { hero, marks } = this.game; this.begins(); hero.empty(); hero.trade = TAO; hero.limp = 1; this.pair.yun = { at: { ...marks.ledge.at, x: marks.ledge.at.x + 1.3 }, facing: Math.PI + 0.6 }; }
  draw(dt: number): void {
    const { torches: T, yun } = this.pair, { hero } = this.game;
    for (const b of this.beams) b.group.visible = this.torch;
    T.torches.forEach((t, i) => { const a = T.aim[i]; this.beams[i].draw(t.from, a); const g = this.guards[i]; g.facing = Math.atan2(a.x - t.from.x, a.z - t.from.z); if (Math.abs(g.pos.y - hero.pos.y) < 16) g.draw(dt); });
    for (const s of this.sheets) { const { l, by } = s, left = T.down.get(l.id), open = left === undefined ? 0.28 : left > 0 ? 1 : 0, { from, half } = T.torches[by]; s.thick += ((this.hides(l, l.drop * open) ? 0.2 : 1) - s.thick) * (1 - Math.exp(-8 * dt)); s.w.draw(dt, open, T.t, { from, to: T.aim[by], half }, s.thick); }
    if (yun) { lendHat(this.game.him, null); const at = this.to(yun.at), facing = yun.facing + this.turn, p = this.out.hero.pos; setDown(this.yun, at, facing); this.yun.update(dt, { pos: at, facing, vel: { x: 0, y: 0, z: 0 }, grounded: true, mode: 'move', load: null, action: this.waves >= 0 && this.waves < 1.6 ? { name: 'beckon', t: this.waves } : null, lookAt: this.waves > -1 ? this.tower : { x: p.x, y: p.y + 1.5, z: p.z } } as HeroState); }
  }
  /** Does this line's washing hang between the lens and him? It hides him from the torches, not from the player */
  private hides(l: Line, long: number): boolean {
    const { cam: { eye }, hero: { pos: p } } = this.game, e = this.door ? this.door.from(eye) : eye, z = l.a.z, k = (z - e.z) / (p.z - e.z); if (!(k > 0 && k < 1)) return false;
    return [0.2, 1, 1.8].some((up) => { const x = e.x + (p.x - e.x) * k, y = e.y + (p.y + up - e.y) * k; return x > Math.min(l.a.x, l.b.x) - 0.5 && x < Math.max(l.a.x, l.b.x) + 0.5 && y < l.a.y + 0.2 && y > l.a.y - long - 0.3; });
  }
  /** her body under him, and how he sits on it */
  carried(dt: number): HeroState | null {
    const { out: { hero, him }, yun, pair } = this; if (pair.yun) return null; const feet = (this.out as Game & { feet: Vec }).feet, wind = { x: 0.6, y: hero.grounded ? 0 : -hero.vel.y * 0.4, z: 0.3 };
    yun.update(dt, { ...bodyState(hero, feet, { wind }), load: hero.pose }); lendHat(him, yun); this.reach += ((hero.zip || (hero.hook && hero.st === 'climb') ? 1 : 0) - this.reach) * (1 - Math.exp(-10 * dt));
    this.state = null; seat(this.rider, yun, 'onBack', hero.facing, dt, this.reach, wind); const is = this.state as HeroState | null;
    // (in the city whoever plays the beat there turns all it says out of the wall's metres into the city's (m3/where.ts), and he sits on her in the city's already: else he hung at twice his own place, unseen)
    return is && Object.assign(is, { action: null, clip: null, blow: null }, this.door ? { pos: this.door.from(is.pos), facing: is.facing - this.door.out, /* (and so do his hands on her shoulders: else they reached up for a place far over her) */ contact: is.contact && { ...is.contact, ...(is.contact.left ? { left: { ...is.contact.left, ...this.door.from(is.contact.left) } } : {}), ...(is.contact.right ? { right: { ...is.contact.right, ...this.door.from(is.contact.right) } } : {}) } } : {});
  }
  /** he gets up from her back where he stands */
  stop(): void { lendHat(this.game.him, null); this.out.scene.remove(this.yun.group); this.game.scene.remove(this.group); }
}
export const climbOf = once((game: Game) => new Climb(game));

/** On a floor: the pipes he goes up by, 1.6 m over their foot, or the iron over him that his hook takes. (To the floor above, the arrow took the street round the whole cliff, 80 m on foot) */
const PIPES = { carried: { x: 0, y: 1.6, z: .3, high: 6 }, burnt: { x: 2, y: 31.2, z: -2.9, high: 26 }, fair: { x: 0, y: 32.6, z: -5.7, high: 33 }, alone: { x: 0, y: 42.2, z: -8.7, high: 42 } } as const;
/** where to: hanging on the wall, the next floor over him, and the roof last */
const next = (id: keyof typeof FROM, hero: { readonly pos: Vec; readonly grounded: boolean }, up: Vec): Vec => { const { high, ...at } = PIPES[id]; return hero.grounded && hero.pos.y < high ? at : id === 'alone' ? /* (the top lies on the road: there it counted the street) */ { ...at, y: 45.4 } : up; };

/** a piece of the wall on her back, or the last one without her */
export const climbs = (id: keyof typeof FROM): Beat => ({ game, fresh }) => {
  const climb = climbOf(game), { hero } = game; if (fresh) { game.put(climb.from(id)); if (id === 'alone' || climb.parted) climb.apart(); else climb.begins(); }
  let far = false, hangs = 0, below = 0, off = 0, lit = 0, foot = 0;
  return {
    // (a deadly fall: from the highest ledge again, with Yun and her load, and not where he lies)
    hands: 'walk', fallLoses: true, get to() { return next(id, hero, game.marks[TO[id]].at); }, get offer() { return climb.pair.offer ? { press: 'attack' as const, text: 'Cut the washing line' } : null; },
    // (the first holds end where the next are to the right of them: whoever only pushes up hangs there)
    // (and from the burnt ledge no hold goes on, only his hook: whoever did not think of it by himself stood there for good)
    // (and in a torch's light he is shot at and slips down again: nobody knew why)
    get prompt() { return lit > 0 && !climb.pair.offer ? { press: 'walk' as const, text: 'Get out of the torchlight' } : hangs > 1.5 ? { press: 'walk' as const, text: 'Climb right' } : below > 2.5 ? hero.hook ? { press: 'grapple' as const, text: 'Hook up to the next ledge' } : below > 5 && !hero.zip ? { press: 'walk' as const, text: 'Look up for a place to hook' } : null : /* (before the pipes the arrow is gone, and forward alone only pushes him against the wall) */ foot > 2 ? { press: 'jump' as const, text: 'Jump at the pipes, then forward' } : null; }, body: (dt) => climb.carried(dt),
    tick(dt) {
      const { pair } = climb; pair.tick(game.hand, game.cam); if (pair.yun) climb.parted = true; if (pair.ended === 'failed') return 'lost';
      // (down from the ledges he may live, on some roof beside the wall or by his hands at its edge, with the arrow round the whole ledge: that is lost as well)
      off = id !== 'carried' && hero.st !== 'climb' && hero.pos.y < (id === 'alone' ? game.marks.ledge.at.y : UP.carried) - 5 ? off + dt : 0; if (off > 1.6) return 'lost';
      lit = pair.torches.lit && !pair.yun ? 1.2 : lit - dt; climb.stands(); hangs = !pair.yun && hero.st === 'climb' && hero.hold?.id === 'b' && hero.pos.y > hero.hold.y1 - 2.2 ? hangs + dt : 0;
      const aside = Math.hypot(hero.pos.x - PIPES[id].x, hero.pos.z - PIPES[id].z); foot = id === 'burnt' || !hero.grounded || hero.pos.y >= PIPES[id].high || aside > 4 ? 0 : aside < 1.8 ? foot + dt : /* (the arrow hangs over him there: he ran past under it, to and fro, for 100 s, and each time the count began again) */ foot; below = !pair.yun && hero.grounded && hero.pos.y > UP.carried && /* (or he has come down from the next ledge on to this one again: there no hint stood) */ (id === 'burnt' || hero.pos.y < PIPES[id].y - 5) ? below + dt : 0; climb.words.tick(dt, id);
      if (id === 'fair') { if (pair.yun) { if (!far) climb.down(); far = climb.parted = true; } return far ? 'done' : 'on'; }
      if (id === 'alone') return pair.ended === 'done' && climb.words.ready(dt) ? 'done' : 'on';
      return pair.yun || (hero.grounded && hero.pos.y > UP[id]) ? 'done' : 'on';
    }, stop() {},
  };
};
