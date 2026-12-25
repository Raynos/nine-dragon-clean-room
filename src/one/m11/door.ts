// The iron door: nine metres to keep clear between the ropes and a door one person wide. They run past his back, and every one of them is a click: the number is the
// clock. Whoever fights him in their way stops them, so he has to draw the thieves aside. Then it says 811, and one is short.
import type { Beat, Game, Playing } from '../../../pages/one/types';
import type { Fight } from '../../combat/fight';
import { Rng } from '../../core/rng';
import type { Live } from '../../crowd/view';
import { closedOf } from '../../drains/closed';
import { BOTTOM, DOOR, SHAFT } from '../../drains/ground';
import { STAIR } from '../../drains/look';
import type { Foe } from '../../foes/foe';
import { send } from '../../foes/kinds';
import type { Nav } from '../../foes/nav';
import { flat, once, shot } from '../m2/talks';
import { Doorway } from '../m3/where';
import { Standing } from '../standing';
import { Runner } from './crowd';
import { carried } from './flame';
import { calm, drained } from './line';
import { KIT, MRS_AU } from './people';
import { among, voice } from './queue';
import { V } from './river';

export const COUNT = {
  /** what the counter says as he takes it out, what it says at one short, and what it has to say */ from: 612, short: 811, all: 812, /** through before the thieves come: those he saw climb */ first: 28,
  /** one every so often (s), how fast they run (m/s) */ every: 0.42, runs: 2.7, /** half the width of their way, and how near a thief stops whoever runs (m) */ lane: 0.95, stops: 1.5,
  /** thieves at him at once, and from one to the next (s) */ most: 3, comes: 4,
} as const;
// (no slingers: they looked at the water and left when the fourth rope held)
const X0 = SHAFT.x1 - 0.5, X1 = DOOR.x - 0.2, FROM = [V(49.5, BOTTOM, 46.4), V(49.5, BOTTOM, 54.6), V(50.8, BOTTOM, 46), V(50.8, BOTTOM, 55)], KINDS = ['dropper', 'lampbreaker', 'dropper'] as const;

/** The rules alone, for the page and for the tests */
export class DoorFight {
  /** the number */ n: number = COUNT.from + COUNT.first; readonly runs: Runner[] = []; readonly men: Foe[] = []; /** the thief they cannot get by; null: they run */ blocks: Foe | null = null; private sent = 0; private born = COUNT.from + COUNT.first; private next = 0; private wait = 1.5; private readonly rng = new Rng('the iron door'); over = false;
  constructor(readonly fight: Fight, private readonly o: { click?(n: number): void; /** whose metres the door is told in; the fight itself is the city's */ door?: Doorway; /** the ways on its floor, which the city doesn't know */ nav?: Nav } = {}) { this.door = o.door ?? new Doorway(); }
  private readonly door: Doorway;
  private get up(): Foe[] { return this.men.filter((f) => f.alive && !f.gone && !f.yielded); }
  /** a thief is in their way at this place of it */
  private shut(x: number): Foe | null { return this.up.find((f) => { const p = this.door.from(f.pos); return Math.abs(p.z - DOOR.z) < COUNT.lane + 0.35 && p.x > x - 0.3 && p.x < x + COUNT.stops && Math.abs(p.y - BOTTOM) < 1.2; }) ?? null; }
  tick(dt: number): void {
    if (this.over) return; const { runs } = this; this.blocks = null;
    if ((this.wait -= dt) <= 0 && this.up.length < COUNT.most) { this.wait = COUNT.comes; const i = this.sent++, { nav } = this.o, { x, y, z } = FROM[i % FROM.length], f = send(this.fight, KINDS[i % KINDS.length], this.fight.fighter.level, this.door.to(x, y, z), { facing: this.door.out + Math.PI / 2, ...(nav ? { nav } : {}) }); f.wake(); this.men.push(f); }
    if ((this.next -= dt) <= 0 && this.born < COUNT.short && runs.length < 24 && (!runs.length || runs[runs.length - 1].pos.x > X0 - 5.6)) { this.next = COUNT.every; this.born++; runs.push(new Runner(this.born, V(X0 - 6.5, BOTTOM, DOOR.z + this.rng.range(-0.5, 0.5)))); }
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i], ahead = runs[i - 1], thief = this.shut(r.pos.x), pace = thief || (ahead && ahead.pos.x - r.pos.x < 0.62) ? 0 : COUNT.runs; this.blocks ??= thief; r.vel.x = pace; r.pos.x += pace * dt; r.pos.z += (DOOR.z - r.pos.z) * Math.min(1, dt * (r.pos.x > X1 - 2.5 ? 3 : 0)); r.doing = pace ? 'walk' as Live['doing'] : 'stand';
    }
    while (runs.length && runs[0].pos.x >= X1) { runs.shift(); this.n++; this.o.click?.(this.n); } if (this.n >= COUNT.short) this.ends();
  }
  /** the thieves look at the water and go home */ ends(): void { this.over = true; this.blocks = null; this.n = COUNT.short; this.runs.length = 0; this.stop(); }
  stop(): void { for (const f of this.men) if (!f.gone) this.fight.remove(f); this.men.length = 0; }
}

/** Kit with the lamp beside the door, and what the counter says. Made as the place opens */
export const doored = once((game: Game) => {
  const kit = new Standing(game.scene, KIT, { x: DOOR.x - 0.7, y: BOTTOM, z: DOOR.z + 1.7, facing: -Math.PI / 2 }); game.extras.add(kit); game.light.edge?.on(kit.body.group); kit.looks = () => (game.hero.pos.y < BOTTOM + 3 ? game.hero.pos : null); return { kit, n: COUNT.from as number };
});
/** she holds the lamp: it is with her, high */
const hers = (game: Game): void => { calm(game, 0); drained(game).past(); carried(game).down = V(DOOR.x - 0.95, BOTTOM + 1.55, DOOR.z + 1.45); };

export const door: Beat = ({ game, fresh, tries }) => {
  if (fresh || tries) game.put('foot'); const d = drained(game), k = doored(game), LINES = ['start', 'six', 'eight'], says: (() => void)[] = []; hers(game); let t = 0, said = 0, end = -1;
  const place = closedOf(game), f = new DoorFight(game.fight, { door: place.door, nav: place.ways(V(SHAFT.x0, BOTTOM - 0.6, SHAFT.z0), V(DOOR.x, BOTTOM + 2.4, SHAFT.z1)), click(n) { k.n = n; if (!tries || n > COUNT.from + COUNT.first) game.click('all'); game.sound('table_tap', DOOR); } }), more = (): Iterable<Live> => f.runs; d.others.add(more); k.n = f.n;
  const playing: Playing = {
    hands: 'all', get count() { return String(k.n); }, /** whoever stands in their way */ get to() { return f.blocks ? place.door.from(f.blocks.pos) : null; }, skip() { f.ends(); k.n = COUNT.short; end = 9; }, shot: { boom: 0.9 },
    tick(dt) {
      t += dt; d.irons.water = 0.06 + 0.5 * Math.min(1, (k.n - COUNT.from) / 200); if (said < 3 && t > 1 + said * 2.6) says.push(game.says(`m11/iron-door.${LINES[said++]}`)); if (end < 0) { if (game.fight.fighter.down || !game.fight.fighter.alive) return 'lost'; f.tick(dt); if (f.over) { end = 0; k.n = COUNT.short; says.push(game.says('m11/iron-door.short')); } return 'on'; }
      const was = end; end += dt; if (was < 2 && end >= 2 && end < 8) says.push(game.says('m11/iron-door.shut')); return end > 4.4 ? 'done' : 'on';
    }, stop() { f.stop(); d.others.delete(more); if (tries || end < 0) for (const s of says) s(); },
  } as Playing;
  return Object.defineProperty(playing, 'fight', { value: f });
};

const BELL = V(42.2, BOTTOM + 0.5, 47.2);
/** One short. The button has been there since he took the counter out: whoever has worked it out presses it. Whoever hasn't goes back into the dark for a very small bell, and Kit tells him */
export const click: Beat = ({ game, fresh }) => {
  if (fresh) game.put('foot'); const d = drained(game), k = doored(game); hers(game); k.n = COUNT.short; d.irons.water = 0.75; let has = false, told = false, t = 0, end = -1, rings = 0, line: (() => void) | null = null;
  const near = (): boolean => !has && flat(game.hero.pos, BELL) < 1.7 && game.hero.pos.y < BOTTOM + 2, press = (): void => { if (end >= 0) return; end = 0; k.n = COUNT.all; game.click('all'); game.sound('lever', game.hero.pos); };
  return {
    hands: 'walk', get count() { return String(k.n); }, get to() { return end >= 0 ? null : has ? V(DOOR.x - 1.4, BOTTOM, DOOR.z) : t > 12 ? BELL : null; }, use: () => (end >= 0 ? null : near() ? { at: BELL, word: 'Pick it up', press() { has = true; game.sound('bell', BELL); } } : { at: { ...game.hero.pos, y: game.hero.pos.y + 1.2 }, word: 'Click', press }), skip: press,
    tick(dt) { t += dt; if (!has && t > 5 && (rings -= dt) <= 0) { rings = 3.2; game.sound('bell', BELL); } if (has && !told && flat(game.hero.pos, DOOR) < 3.4) { told = true; line = game.says('m11/iron-door.you'); } if (end >= 0) end += dt; return end > 1.8 ? 'done' : 'on'; },
    stop() { line?.(); },
  } as Playing;
};

/** Dry. The flame stands straight up, taller than it has been since the gate; then the oil runs out, everybody stops, and the wall is warm */
export const warm: Beat = ({ game }) => {
  game.put('stair'); const c = carried(game), au = new Standing(game.scene, MRS_AU, { x: STAIR.wall.x + 0.9, y: STAIR.y, z: STAIR.z + 0.3, facing: -Math.PI / 2 }); game.extras.add(au); game.light.edge?.on(au.body.group); c.down = null; calm(game, 0); drained(game).past(); doored(game).n = COUNT.all; let t = 0, talk: Playing | null = null, done = false;
  return {
    get hands() { return talk ? 'none' as const : 'walk' as const; }, count: String(COUNT.all), get to() { return talk ? null : STAIR.wall; }, skip() { if (talk) talk.skip?.(); else t = 9; }, draw: (dt, k) => talk?.draw?.(dt, k), lens: (dt) => talk?.lens?.(dt) ?? null,
    tick(dt) {
      if (done) return 'done'; t += dt; if (!talk) { if (t > 4) { c.rules = false; c.lamp.out(); game.sound('lantern_pop', game.hero.pos); talk = among(game, 'warm-wall', { 'mrs-au': voice(au, 1.42) }, { first: 'mrs-au', lens: (l) => (l === 'no' ? shot(V(STAIR.wall.x - 1.6, STAIR.y + 1.5, STAIR.z + 1.1), V(game.hero.pos.x + 0.2, STAIR.y + 1.3, STAIR.wall.z + 0.5), 46) : null), /* (what is left of the day down the stair, low, so that it comes in under his hat) */ light: (_, who) => (who === 'tao' ? { much: 0.3, up: -0.15 } : null) }); } return 'on'; }
      const r = talk.tick(dt); if (r !== 'on') done = true; return r;
    }, stop() { talk?.stop(); game.extras.delete(au); au.stop(); },
  } as Playing;
};
