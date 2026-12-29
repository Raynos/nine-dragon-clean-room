// Luk in his yard (story-v2/bosses-and-zone.md): he stands by his scale until somebody speaks to him, and then it is about the bill. Beaten, he sets
// the pole down, his name goes into the save and with it the Yoke (story/forms.json). A place without his mark has no Luk.
import crews from '../../../story/crews.json';
import { layLuggage } from '../../look/catalogue/luggage';
import { lukIn, Rice, type Luk } from '../../foes/bosses/luk';
import { LUK } from '../../foes/bosses/bodies';
import { RiceView } from '../../foes/bosses/luk-rice';
import { LukView } from '../../foes/bosses/luk-view';
import type { Foe } from '../../foes/foe';
import { partsOf, type Parts } from '../../yard/parts';
import type { Mark, Playing } from '../../../pages/one/types';
import { headed } from '../../one/standing';
import { floorRound, makesRoom } from '../floor';
import { headTalk } from '../head-talk';
import { headFight } from '../heads';
import { trading } from '../neighbourhood/west-market/yard';
import type { Part, Zone } from '../open';
import { foePay } from '../pay';
import { deedOf, onMaps } from '../wardens';

const ID = 'luk', NEAR = 40, GONE = 55;
/** a level above whoever comes, as long as that is one of these */
const LEVELS = [2, 4] as const;
/** further from the middle than this (m) for so long (s) he has left, and Luk is whole again */
const LEFT = { m: 14, s: 3 } as const;
/** The camps that have something of his (the story's Camps, story/crews.json): who has beaten one once has made Luk weaker. `rope`: they stole his good rope. `water`: they hold it back, and his cans are half full */
const CREWS = crews.luk;
/** his mark, by its own name: he belongs to the district he stands in, and the city round it, which has the mark by its long name, begins no second one */
const markOf = (o: Zone): Mark | undefined => o.game.marks[ID];

class Yard {
  private stall?: ReturnType<typeof trading>;
  private foe: Foe | null = null; private luk: Luk | null = null; private view: LukView | null = null; private rice: Rice | null = null; private sacks: RiceView | null = null;
  private asked = false; private over = false; private parts: Parts | undefined; private tries = 0; private level: number = LEVELS[0]; private spoke = false; /** he has beaten him before this */ private won = false; private fights = false; private away = 0; private done = false;
  constructor(private readonly o: Zone, private readonly mark: Mark) {}
  /** Beaten by him one gets up at his way in, to go again at once: nearer than the district's own place for it, which is for everything else */
  private fetches(): void { const { game } = this.o, way = game.marks['luk-in']; if (this.fights && way) game.put(way); }
  /** he, and his rice, as they are before anything has happened */
  private stands(): void {
    const { o, mark: { at, facing } } = this, { game, fight } = o; this.sacks?.end(); this.rice?.end(); this.sacks = this.rice = null; this.late = 0.25;
    makesRoom(o.game, at, o.game.marks['luk-in']);
    // (his floor is felt before the rice stands on it: he walks through his own sacks)
    const nav = floorRound(fight.phys, at); this.foe = null; if (!nav) return;
    // (the yard's long side lies across the way he looks, and nothing stands right before him)
    const beaten = (id: string): boolean => o.visit.won.camps.includes(id), rice = this.rice = new Rice(fight.phys, at, facing - Math.PI / 2);
    const { foe, luk } = lukIn(fight, this.level = Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level + 1)), { ...at }, facing, { rice, tries: this.tries, ...(beaten(CREWS.rope) ? { rope: 1 } : {}), half: beaten(CREWS.water), on: (e) => { if (e.type === 'can') this.view?.cut(e.side); if (e.type === 'beaten') this.beaten(); } }, { nav });
    this.won = o.visit.won.heads.includes(ID); if (this.won) o.haul.again.add(foe);
    this.foe = foe; this.luk = luk; this.fights = false; this.away = 0; foe.hold(1e9); headFight(fight, o.visit, foe, ID);
    const view = this.view = new LukView(foe, luk, this.parts); void headed(view.body.body, ID); game.wears(foe, view); game.light.edge?.on(view.group);
    void RiceView.of(rice).then((v) => { if (this.over || this.rice !== rice) { v.end(); return; } this.sacks = v; game.scene.add(v.mesh); }).catch((e: unknown) => { console.warn('no rice in the yard:', e); });
    this.stall ??= trading(o,this.mark);
    this.offers();
  }
  private offers(): void {
    const { o, mark } = this;
    o.marks(this.done || onMaps(ID) ? [] : [{ id: ID, kind: 'elite', at: mark.at, name: 'Luk', level: this.level }]);
    o.offers(this.done || this.fights || !this.foe ? [] : [{ id: ID, at: mark.at, reach: 3.4, word: this.spoke || this.won ? 'Fight Luk' : 'Talk to Luk', press: () => { if (this.won && !this.tries) this.begins(); else o.plays(this.talk(this.spoke ? 'again' : 'before'), () => { this.begins(); }); } }]);
  }
  private talk(which: 'before' | 'again' | 'after'): Playing { return headTalk(this.o.game, `luk/${which}`, this.foe!, this.view!.group, which !== 'after'); }
  private begins(): void {
    const { foe } = this; if (!foe || foe.gone || this.fights) return; this.spoke = true; this.fights = true; if (!this.won) this.o.mmo.note({ type: 'say', text: 'He dips once, and dips again. The blow comes on the second.' }); foe.hold(0); foe.wake(); this.offers();
    // (one against one: close to them and off the line between them, until he is beaten, or gone too far)
    const rises = this.o.game.marks['luk-in']; this.o.plays({ hands: 'all', duel: true, ...(rises && { rises }), tick: () => (this.fights && this.foe === foe ? 'on' : 'done'), stop() {} });
  }
  private beaten(): void {
    const { o } = this; this.done = true; this.fights = false; this.offers();
    // (a strong one's pay comes by itself; what a district's head gives on top of it)
    const all = foePay('boss', this.level, o.visit.earner.person.level), had = foePay('elite', this.level, o.visit.earner.person.level); const more = { xp: all.xp - had.xp, coins: all.coins - had.coins };
    // (into his purse, and then told: `gives` only tells it)
    o.visit.earner.take(more); o.haul.gives(more, 'Luk', deedOf(ID));
    if (!this.won) { o.haul.prize(); this.says = 1.6; }
  }
  /** he can be drawn; and s until his ground is asked for again */ private came = false; private late = 0;
  /** s until he says the last of it */ private says = 0;
  tick(dt: number): void {
    const { o, mark: { at }, foe } = this;
    this.stall?.update(this.view,!!foe?.waits && !this.fights && !this.done);
    if (!this.asked && o.near(at, NEAR)) { this.asked = true; void Promise.all([partsOf(LUK, 'npc'), layLuggage([{ name: 'sack', at: [0, 0, 0] }])]).then(([p]) => { if (this.over) return; this.parts = p; this.came = true; }).catch((e: unknown) => { console.warn('Luk does not come:', e); }); }
    if (!foe) { if (this.came && (this.late -= dt) <= 0) this.stands(); return; }
    if (this.says > 0 && (this.says -= dt) <= 0 && !o.plays(this.talk('after'))) this.says = 0.5;
    // (half an hour later he is there again, also for somebody who never left the district; but nobody sees him come)
    if (this.done) { if (this.says <= 0 && !o.near(at, GONE) && o.visit.headBack(ID) <= 0) { this.done = this.spoke = false; this.tries = 0; o.fight.remove(foe); this.stands(); } return; }
    // beaten by him: everybody was taken off the floor, and he stands there again, a little kinder
    if (!o.fight.foes.includes(foe)) { this.tries++; this.fetches(); this.stands(); return; }
    this.away = this.fights && !o.near(at, LEFT.m) ? this.away + dt : 0; if (this.away > LEFT.s) { o.fight.remove(foe); this.stands(); }
  }
  draw(dt: number): void { this.sacks?.draw(dt); if (this.sacks) this.sacks.mesh.visible = this.o.near(this.mark.at, GONE); }
  end(): void { this.over = true; this.stall?.stop(); if (this.foe) this.o.fight.remove(this.foe); this.sacks?.end(); this.rice?.end(); }
}

export default {
  id: ID,
  begin(o) { const mark = markOf(o); if (!mark || o.visit.headBack(ID) > 0) return; const y = new Yard(o, mark); return { tick: (dt) => { y.tick(dt); }, draw: (dt) => { y.draw(dt); }, end: () => { y.end(); } }; },
} satisfies Part;
