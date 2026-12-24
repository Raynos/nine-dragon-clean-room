// The 6:10 of mission 2 as the city has it (m2/line.ts): he drops on to it through the gap in the footbridge, and it takes him into the dark. In car nine two of
// three thieves come at him, a fourth man bolts, and the Rail King stands in the door; on the roof they fight while the train goes to and fro over the city; then it stands
// at the platform under the clock, and in the car there is the bag. Who stands there are people of the story's own cast, in the city's metres: here no beat has a lamp of its own.
import type { Extra, Lens, Playing } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { BRIDGE, GAP } from '../../districts/station-road/bridge';
import { opens } from '../../districts/station-road/gate';
import type { Foe } from '../../foes/foe';
import { OWN } from '../../foes/kinds';
import type { CityKing } from '../../rides/city-king';
import { AHEAD, TRACK } from '../../rides/city-train';
import type { NineMark } from '../../rides/car-nine';
import { NINE } from '../../rides/train';
import { comesTo } from '../../zone/city/now';
import type { BeatPart } from '../../zone/stories/beats';
import type { Act, Role, Tools } from '../../zone/stories/story';
import { FEI } from '../fei';
import { FONG } from '../folk';
import { comesIn, EAST, FAST, paceAt, under as lies, WEST } from './drop-time';
import { RAIL_KING, SOUP, THIEVES } from './folk';
import { SixTen } from './line';
import { shot } from './talks';
import { lost, within } from './words';

export const ROLES: Readonly<Record<string, Role>> = {
  fong: { ...FONG, face: 'mrs-fong' }, fei: { ...FEI, face: 'fei' }, soup: SOUP,
  'rail-king': { ...RAIL_KING, face: 'rail-king' }, runner: { ...THIEVES[1]!, face: 'runner' }, third: { ...THIEVES[0]!, face: 'porter' },
};
/** m/s: with a fight in car nine */
const ROLLS = 3; /** how loud it rolls at its fastest */ const LOUD = .5;
/** the middle of the train (x): where car nine is when it gets light in it, close to where he jumped; and with car nine at the platform */
const BEGINS = 165 + AHEAD, HOME = 192 + AHEAD;
/** nobody has to beat them: after so long (s) the King comes in anyway. And the first has so much more health */
const FIGHT = { most: 80, hp: 1.7 };
/** the clock on the platform, and where he stands when all is over */
const CLOCK: Vec = { x: 194.9, y: 281.9, z: 3.4 }, OFF = { at: { x: 192.5, y: 279.16, z: 8 }, facing: 0 };
const flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);

export class Aboard {
  six: SixTen | null = null; private made: Promise<void> | null = null; private king: CityKing | null = null; private extra: Extra | null = null; /** it could not be made: then nothing begins by itself again, and he has his hands */ broke = false;
  constructor(private readonly t: Tools) {}
  private get game() { return this.t.o.game; }
  /** It takes the place of the one at the platform, on the same spot */
  makes(): Promise<void> {
    return (this.made ??= (async () => { const six = (this.six = new SixTen(this.game)); this.game.extras.add((this.extra = { draw: (dt) => { six.draw(dt); this.rolls(six); }, stop() {} })); await six.readies(); })());
  }
  /** what is heard of its wheels: the faster the louder and the higher, and from the bridge or the platform the less the further off it is */
  private rolls({ train, roofs }: SixTen): void {
    const { pos } = this.game.hero, to = roofs.nearest(pos), far = train.aboard || !to ? 0 : Math.hypot(pos.x - to.x, pos.y - to.y, pos.z - to.z), fast = Math.min(1, train.v / FAST);
    this.t.o.audio?.loop('monorail', LOUD * Math.min(1, train.v / 2.5) * (.55 + .45 * fast) / (1 + (far / 14) ** 2), .62 + .4 * fast);
  }
  /** it goes, and the one at the platform stands there as before */
  ends(): void { const { six, extra } = this; if (six) this.t.o.audio?.loop('monorail', 0, 1); this.king = null; if (extra) this.game.extras.delete(extra); six?.stop(); this.six = this.made = this.extra = null; }

  // ---------------------------------------------------------------- the drop
  /** He stands over it and it pulls out under him; if he lets it go, it comes again out of the western rock. `lands`: he is on it */
  drop(lands: () => void): Act {
    const { t } = this, { o } = t, { game } = o, { hero } = game, over: Vec = { x: GAP.x, y: BRIDGE.deck + 1, z: GAP.z }, /** where he waits for it: on the bridge, and not in its railing. (There the arrow pointed over the track, 'Drop on to the train' stood there before any train came, and he climbed over and fell) */ waits: Vec = { x: BRIDGE.x + .2, y: BRIDGE.deck, z: GAP.z }; let ready = false, off = -1, /** s that he stands on it */ stood = 0, shuts: (() => void) | null = null; const shut = (): void => { shuts?.(); shuts = null; };
    const under = (): boolean => ready && !!this.six && lies(this.six.train.x, GAP.x - .7), wait = (): string => { const { six } = this; if (!six || !ready) return 'Wait on the bridge for the train'; const s = Math.ceil(comesIn(six.train.x, six.train.v, GAP.x - .7)); return `Wait on the bridge. The train comes in ${s} s`; };
    const jump = { id: 'on to the 6:10', at: over, reach: 2.6, word: 'Jump', press: () => { off = 0; shut(); shuts = opens(game.fight.phys); hero.walk = { to: { x: GAP.x - 1.3, y: hero.pos.y, z: GAP.z }, pace: 1, facing: -Math.PI / 2 }; } };
    void this.makes().then(() => { ready = true; }, (e: unknown) => { console.warn('the 6:10 does not come:', e); });
    return {
      to: () => (under() || off >= 0 ? over : waits), offers: () => (off < 0 && hero.pos.y > BRIDGE.deck - .4 && under() ? [jump] : []), says: () => (under() || off >= 0 ? null : wait()),
      tick: (dt) => {
        const { six } = this; if (!six || !ready) return; if (off >= 0 && (off += dt) > 2.5) { off = -1; hero.walk = null; shut(); } six.on(true);
        const { train } = six; if (train.x > EAST) train.stands(WEST); if (train.ride.aboard === null) six.goes('east', paceAt(train.x));
        /* (whoever only brushed its edge slid on past it into the gorge, and no umbrella opened: from the ride's first tick on he is no more in the free city) */ stood = six.aboard && hero.grounded ? stood + dt : 0; if (stood > .25 && o.calm) { hero.walk = null; lands(); }
      },
      end() { hero.walk = null; shut(); },
    };
  }

  // ---------------------------------------------------------------- on it
  private at(name: NineMark): { x: number; y: number; z: number; facing: number } { const { at, facing } = this.six!.nine.mark(name); return { ...at, facing }; }
  private puts(who: string, name: NineMark): void { this.t.cast.put(who, this.at(name)); }
  private alone(...who: string[]): void { const { cast } = this.t; cast.hide(...Object.keys(ROLES).filter((w) => !who.includes(w))); }
  /** a talk, seen from beside the two, as the runner has it */
  private talk(id: string, who: string, lens?: (line: string | null, dt: number) => Lens | null | undefined): Playing {
    const { game, cast } = { game: this.game, cast: this.t.cast }, said = game.talk(`m2/${id}`), was = game.armed; game.armed = false; cast.talks(`m2/${id}`);
    return { hands: 'none', tick: (dt) => said.tick(dt), ...(said.skip ? { skip: () => said.skip!() } : {}), lens: (dt) => lens?.(game.line, dt) ?? cast.lens(dt, who), stop() { cast.talks(null); game.armed = was; said.stop(); } };
  }
  /** The train stands there, whoever comes in here straight from a save, too. The city is waited for only where it isn't round him already: that took ten seconds of darkness */
  private async stands(x: number): Promise<SixTen> { const to = { x: x - AHEAD, y: TRACK.y, z: TRACK.z }; await within((async () => { if (flat(this.game.hero.pos, to) > 60) await comesTo(to); await this.makes(); })()); const six = this.six!; six.on(true); six.train.stands(x); return six; }

  parts(): BeatPart[] {
    this.broke = false;
    const dark = (id: string, start: (fresh: boolean) => Promise<Playing>, o: Partial<BeatPart> = {}): BeatPart => ({ id, dark: true, ...o, start: async (fresh) => { try { return await start(fresh); } catch (e) { this.broke = true; return lost(e); } } });
    return [
      dark('thieves', () => this.thieves()), { id: 'one-minute', back: 'thieves', start: () => this.oneMinute() }, dark('king', () => this.fights(), { step: 'king' }),
      dark('six-forty', () => this.sixForty()), dark('bag', () => this.bag(), { step: 'bag' }), dark('envelope', () => this.envelope()), dark('off', () => this.leaves()),
    ];
  }
  /** Two who chop in a corridor. When the first is down the runner bolts, into somebody who stands in the door */
  private async thieves(): Promise<Playing> {
    const { t, game } = this, { cast } = t, { fight } = game, six = await this.stands(BEGINS), foes: Foe[] = []; six.nine.hatch(false); six.nine.door(false); six.van.bag = 'locked'; six.puts('start'); six.goes('west', ROLLS); t.scene('car-nine');
    for (const [i, name] of (['first', 'second'] as const).entries()) { const m = six.nine.mark(name), f = fight.spawn('cleaver_boy', fight.fighter.level, m.at, { nav: six.nine, facing: m.facing, own: i ? OWN.cleaver : { ...OWN.cleaver, hp: OWN.cleaver.hp * FIGHT.hp } }); f.wake(); foes.push(f); }
    this.alone('runner', 'third'); this.puts('runner', 'runner'); this.puts('third', 'third'); const goes = (): void => { for (const who of ['runner', 'third'] as const) Object.assign(cast.get(who).pos, six.nine.mark(who).at); }; let secs = 0, since = -1, own = false;
    const ends = (): void => {
      since = 0; fight.shield = true; six.halts(); six.train.stands(six.train.x); goes(); six.nine.door(true); this.puts('rail-king', 'king'); const king = cast.get('rail-king'), runner = cast.get('runner'); king.looks = () => runner.pos; runner.looks = null;
      /* (at the shelves, out of the lens's way) */ cast.put('third', { ...six.nine.point(.78, 3.3), facing: six.nine.mark('gone').facing }).looks = () => king.pos; const to = six.nine.point(.2, 6.1); runner.goes(to.x, to.z, six.nine.mark('runner').facing + Math.PI, 4.2); for (const f of foes) if (f.alive) fight.remove(f);
    };
    return {
      get hands() { return since < 0 ? 'all' as const : 'none' as const; }, skip() { if (since >= 0) own = true; },
      tick: (dt) => {
        secs += dt; if (since < 0) { goes(); if (secs > .5 && (foes.some((f) => !f.alive) || secs > FIGHT.most)) ends(); return 'on'; } const was = since; since += dt;
        if (was < 2.6 && since >= 2.6) { const king = cast.get('rail-king'), runner = cast.get('runner'), a = six.nine.point(.7, 6.9), b = six.nine.point(-.35, 8.4); king.looks = () => game.hero.pos; king.goes(a.x, a.z, six.nine.mark('king').facing); runner.goes(b.x, b.z, six.nine.mark('gone').facing, 3.2); } return since > 4.6 || own ? 'done' : 'on';
      },
      lens: () => (since < .35 ? null : shot(six.nine.point(-.5, .6, 1.75), six.nine.point(.1, 7, 1.25), 40)), stop() { fight.shield = false; for (const f of foes) if (fight.foes.includes(f)) fight.remove(f); t.scene(null); },
    };
  }
  private async oneMinute(): Promise<Playing> {
    const six = this.six!; this.alone('rail-king'); const p = six.nine.point(0, 6.6); this.t.cast.put('rail-king', { ...p, facing: six.nine.mark('king').facing }).looks = () => this.game.hero.pos; six.puts('talk'); return this.talk('one-minute', 'rail-king');
  }
  /** On the last roof. Beaten, he stands before him again, and the King has kept his wounds */
  private async fights(): Promise<Playing> {
    const { t, game } = this, comes = !this.king; /* (it begins where the train has come to: he drives it from there) */ const six = this.six?.train.ride.aboard === NINE ? this.six : await this.stands(BEGINS); this.alone(); six.nine.hatch(false); six.nine.door(false);
    if (comes) this.king = six.king(game.fight.fighter.level, (e) => { if (e.type === 'again') { t.scene(null); t.scene('again'); } }); else { six.again(); t.scene('again'); } const king = this.king!; let begun = false, won = 0;
    return {
      get prompt() { return king.asks; }, tick(dt) { if (!begun) { begun = true; king.begins(); } /* (whoever has beaten him goes home and rests 3 s, deaf to whoever wakes him: woken once he slept on, and rode away with the fight for ever) */ if (!king.yielded && !king.foe.awake && !game.hero.dead && !game.fight.fighter.down) king.foe.wake(); if (!king.yielded) return 'on'; won += dt; return won > 1.8 ? 'done' : 'on'; }, stop() { t.scene(null); },
    };
  }
  /** The train has come to the platform while it was dark: his first word is about the station's clock, so one sees that */
  private async sixForty(): Promise<Playing> {
    const { game } = this, { cast } = this.t; this.six?.kingless(); this.king = null; const six = await this.stands(HOME); this.alone('rail-king'); const his = six.point(NINE, 0, 1.2);
    cast.put('rail-king', { ...his, facing: -Math.PI / 2 }).looks = () => game.hero.pos; six.put(NINE, 0, -.9, Math.PI / 2); let clock = true; /* (from between the two, past them both: his hat stood before it) */ const eye = { x: his.x - 1, y: his.y + 1.65, z: TRACK.z + 1.5 };
    return this.talk('six-forty', 'rail-king', (line) => { if (line) clock = line === 'on-time'; return clock ? shot(eye, CLOCK, 42) : null; });
  }
  /** in the car again, before the rack; the King by the door */
  private async inside(): Promise<SixTen> { this.six?.kingless(); this.king = null; const six = await this.stands(HOME); six.nine.hatch(false); six.nine.door(true); this.alone('rail-king'); this.puts('rail-king', 'by'); this.t.cast.get('rail-king').looks = () => this.game.hero.pos; six.puts('bag'); return six; }
  private async bag(): Promise<Playing> {
    const six = await this.inside(), { hero } = this.game, at = six.nine.point(-1.4, 6.2, 1); six.van.bag = 'locked'; let secs = -1;
    return { get hands() { return secs < 0 ? 'walk' as const : 'none' as const; }, get to() { return secs < 0 ? at : null; }, use: () => (secs < 0 && flat(hero.pos, at) < 1.9 ? { at, word: 'Open', press() { secs = 0; six.van.bag = 'open'; } } : null), tick: (dt) => (secs >= 0 && (secs += dt) > 4.2 ? 'done' : 'on'), skip() { if (secs >= 0) secs = 9; }, lens: () => (secs < 0 ? null : /* (from the King's side, over the rack: from his own there was only his hat) */ shot(six.nine.point(-.92, 7.02, 1.6), six.nine.point(-1.38, 6.15, .98), 46)), stop() {} } as Playing;
  }
  private async envelope(): Promise<Playing> {
    const six = await this.inside(), { at } = six.nine.mark('bag'), king = this.t.cast.get('rail-king').pos; six.van.bag = 'open'; /* (from the bag he turns round to the King: he said his line to the shelf, and one saw his back) */ this.game.put({ at, facing: Math.atan2(king.x - at.x, king.z - at.z) }); six.train.ride.aboard = NINE; return this.talk('envelope', 'rail-king');
  }
  /** He is on the platform when it is light again, and the train stands there as it always does */
  private async leaves(): Promise<Playing> { this.alone(); this.game.put(OFF); this.ends(); let secs = 0; return { hands: 'none', get black() { return secs < .5 ? true as const : undefined; }, tick: (dt) => ((secs += dt) > .5 ? 'done' : 'on'), stop() {} }; }
}
