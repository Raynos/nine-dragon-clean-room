// A district's head as every one of them stands in the open city, whoever he is: he waits on his mark until he is spoken to, then it is about it, one against
// one. Who loses gets up at his way in and may go again at once, against somebody a little kinder. Beaten, his name goes into the save, the first time with a
// sure piece; half an hour of play later he stands there again (Visit.headBack). What is his own, a file in src/zone/open/ says (`Head`).
import type { Mark, Playing } from '../../pages/one/types';
import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { GridNav } from '../foes/nav';
import type { Boss } from '../foes/bosses/bodies';
import { partsOf, type Parts } from '../yard/parts';
import { FENCE } from './city/district';
import { floorRound, makesRoom } from './floor';
import { headTalk } from './head-talk';
import { headFight } from './heads';
import type { Offer, Part, Running, Zone } from './open';
import { foePay } from './pay';
import { deedOf, onMaps } from './wardens';

/** what his own file gets when he is to stand there */
export interface Asked { o: Zone; mark: Mark; /** how often he has lost to him since the last win */ tries: number; level: number; parts: Parts | undefined; nav: GridNav; /** for his rules to say: it is over, and he has won */ beaten(): void; /** what can be pressed while it is about it, and nothing else then: said anew whenever it changes */ presses(all: readonly Omit<Offer, 'always'>[]): void }
export interface Stood {
  foe: Foe; /** his body and what he carries */ wears: { group: import('three/webgpu').Object3D; draw(dt: number, him: Vec): void };
  /** the talk is over and it begins; the hero stands wherever he was */ begins?(): void; tick?(dt: number): void; draw?(dt: number): void;
  /** a number in the corner */ count?(): string | null; /** he is taken away, or stands there anew */ end?(): void;
}
export interface Head {
  /** his mark, his talks, his head and his name in the save; `<id>-in` is his way in */ id: string; name: string;
  level(o: Zone): number; body: Boss; /** the story lets him be there. Without it: always */ open?(o: Zone): boolean;
  /** His place is there and he is not yet: nobody has fought him on the page. No mark, no word. With the fences down (`&fence=0`, only at home) he is */ closed?: true;
  /** his word for a loser is right for a winner too: he says it before a rematch. Without it there is no talk then */ greets?: true;
  /** what else has to be there before he can be drawn */ load?(o: Zone): Promise<unknown>; /** he is made when somebody comes so near (m), and can be spoken to from so near (m) */ near?: number; reach?: number;
  /** how much floor of his own he needs: so far round him, and so far out it has to be there on all sides (m) */ floor?: readonly [round: number, out: number];
  /** or a floor of his own making, once its ground is in: null until then */ walks?(o: Zone, mark: Mark): GridNav | null;
  /** the lens of the fight a little otherwise (Playing.shot) */ shot?: Playing['shot'];
  /** further from his mark than so many metres for so many seconds, and one has left */ left?: { m: number; s: number };
  /** What answers each of his blows, by its id, in one short sentence. Who has lost three times reads the one for the blow that cost him most */ learns?: Readonly<Record<string, string>>;
  /** what belongs to his place and is there with or without him */ ground?(o: Zone, mark: Mark): Running;
  stands(a: Asked): Stood;
  /** so far round his mark lies the ground of his fight (m): a page that opens in it puts him outside, at the way in. Not for one whose ring reaches a district's edge: he who walks in there would be put back too */ ring?: number;
}
/** after so many defeats he is told what he missed */
const TOLD = 3;
/** he never comes into being before somebody's eyes (m) */
const UNSEEN = 55;

class There implements Running {
  private is: Stood | null = null; private parts: Parts | undefined; private readonly ground: Running | undefined;
  private asked = false; private came = false; private over = false; private late = 0; private tries = 0; private lvl = 1; private spoke = false; private fights = false; private done = false; private won = false; private away = 0; private says = 0; private own: readonly Offer[] = [];
  /** what each of his blows has cost him so far, since the last win */ private readonly cost = new Map<string, number>();
  constructor(private readonly h: Head, private readonly o: Zone, private readonly mark: Mark) {
    // (a save closed in the fight can open where he stands: out of there at once, and not only when his body is loaded)
    makesRoom(o.game, mark.at, o.game.marks[`${h.id}-in`], h.ring);
    this.ground = h.ground?.(o, mark); this.deaf = o.fight.on((e) => { if (e.type === 'hurt' && this.fights && e.tell.foe === this.is?.foe) this.cost.set(e.tell.attack.id, (this.cost.get(e.tell.attack.id) ?? 0) + e.amount); });
  }
  private missed(): void { const [id] = [...this.cost].sort((a, b) => b[1] - a[1])[0] ?? [], text = id && this.h.learns?.[id]; if (text && this.tries >= TOLD) this.o.mmo.note({ type: 'say', text }); }
  private stands(): void {
    const { h, o, mark } = this, { game, fight, visit } = o; this.late = 0.25; this.clears(); makesRoom(game, mark.at, game.marks[`${h.id}-in`]);
    const nav = h.walks ? h.walks(o, mark) : floorRound(fight.phys, mark.at, ...(h.floor ?? [])); if (!nav) return;
    this.own = []; this.won = visit.won.heads.includes(h.id); this.lvl = h.level(o); this.fights = false; this.away = 0;
    const is = this.is = h.stands({ o, mark, tries: this.tries, level: this.lvl, parts: this.parts, nav, beaten: () => { this.beaten(); }, presses: (all) => { this.own = all.map((q) => ({ ...q, always: true })); if (this.fights) this.offers(); } });
    if (this.won) o.haul.again.add(is.foe); is.foe.hold(1e9); headFight(fight, visit, is.foe, h.id); game.wears(is.foe, is.wears); game.light.edge?.on(is.wears.group); this.offers();
  }
  private clears(): void { const { is } = this; this.is = null; if (!is) return; is.end?.(); this.o.fight.remove(is.foe); }
  private offers(): void {
    const { h: { id, name, reach = 3.4 }, o, mark: { at }, won, tries, spoke } = this;
    o.marks(this.done || onMaps(id) ? [] : [{ id, kind: 'elite', at, name, level: this.lvl }]);
    // (who has beaten him before is not greeted as a stranger; and his word for a loser is only for one who has just lost)
    o.offers(this.fights ? this.own : this.done || !this.is ? [] : [{ id, at, reach, word: `${spoke || won ? 'Fight' : 'Talk to'} ${name}`, press: () => { if (won && !tries && !this.h.greets) this.begins(); else o.plays(this.talk(spoke || won ? 'again' : 'before'), () => { this.begins(); }); } }]);
  }
  private talk(which: 'before' | 'again' | 'after'): Playing { const { is, o: { game }, h: { id } } = this, name = `${id}/${which}`; return is ? headTalk(game, name, is.foe, is.wears.group, which !== 'after') : game.talk(name); }
  private begins(): void {
    const { is, o } = this; if (!is || is.foe.gone || this.fights) return; this.spoke = this.fights = true; is.begins?.(); this.offers(); is.foe.hold(0); is.foe.wake();
    o.plays({ hands: 'all', duel: true, ...(this.h.shot ? { shot: this.h.shot } : {}), tick: () => (this.fights && this.is === is ? 'on' : 'done'), stop() {}, get count() { return is.count?.() ?? null; } }, undefined, 'offers');
  }
  private beaten(): void {
    const { o, h: { name }, lvl } = this, { earner } = o.visit; this.done = true; this.fights = false; this.offers();
    // (a strong one's pay comes by itself; what a district's head gives on top of it)
    const all = foePay('boss', lvl, earner.person.level), had = foePay('elite', lvl, earner.person.level), more = { xp: all.xp - had.xp, coins: all.coins - had.coins }; earner.take(more); o.haul.gives(more, name, deedOf(this.h.id));
    if (!this.won) { o.haul.prize(); this.says = 1.8; }
  }
  tick(dt: number): void {
    const { h, o, mark: { at } } = this; this.ground?.tick?.(dt); this.is?.tick?.(dt);
    if (!this.asked && o.near(at, h.near ?? 40)) { this.asked = true; void Promise.all([partsOf(h.body, 'npc'), h.load?.(o)]).then(([p]) => { this.parts = p; this.came = !this.over; }).catch((e: unknown) => { console.warn(`${h.name} does not come:`, e); }); }
    if (this.done) {
      if (this.says > 0 && (this.says -= dt) <= 0 && !o.plays(this.talk('after'))) this.says = 0.5;
      if (this.says <= 0 && !o.near(at, UNSEEN) && o.visit.headBack(h.id) <= 0) { this.done = this.spoke = false; this.tries = 0; this.cost.clear(); this.clears(); } return;
    }
    if (!this.is) { if (this.came && (this.late -= dt) <= 0) this.stands(); return; }
    // beaten by him: everybody was taken off the floor, and he stands there again
    if (!o.fight.foes.includes(this.is.foe)) { this.tries++; const way = o.game.marks[`${h.id}-in`]; if (this.fights && way) o.game.put(way); this.missed(); this.stands(); return; }
    this.away = h.left && this.fights && !o.near(at, h.left.m) ? this.away + dt : 0; if (h.left && this.away > h.left.s) this.stands();
  }
  draw(dt: number): void { this.ground?.draw?.(dt); this.is?.draw?.(dt); }
  private deaf: (() => void) | null = null;
  end(): void { this.over = true; this.deaf?.(); this.clears(); this.ground?.end?.(); }
}
export const worldBoss = (h: Head): Part => ({
  id: h.id,
  begin(o) { const mark = o.game.marks[h.id]; if (!mark || h.open?.(o) === false) return; if ((h.closed && FENCE) || o.visit.headBack(h.id) > 0) return h.ground?.(o, mark); return new There(h, o, mark); },
});
