// Tsang in his ring (story-v2/bosses-and-zone.md): the sword goes on the rope, and then it is fists. Beaten, he laughs, his name goes into the save and
// with it the Rise (story/forms.json). A place without his mark has no Tsang.
import crews from '../../../story/crews.json';
import type { Vec } from '../../core/hook';
import type { FightControls } from '../../combat/fighter';
import { TSANG as BODY } from '../../foes/bosses/bodies';
import { Ropes, tsangIn, type Tsang } from '../../foes/bosses/tsang';
import type { Foe } from '../../foes/foe';
import { Less } from '../../kit/less';
import { LessBody } from '../../kit/less-body';
import { FoeBody, type HeroBody } from '../../yard/bodies';
import { partsOf, type Parts } from '../../yard/parts';
import type { Mark, Playing } from '../../../pages/one/types';
import { SWORD } from '../../hero/garments';
import { headed } from '../../one/standing';
import { floorRound, makesRoom } from '../floor';
import { headTalk } from '../head-talk';
import { headFight } from '../heads';
import type { Part, Zone } from '../open';
import { foePay } from '../pay';
import { deedOf, onMaps } from '../wardens';

const ID = 'tsang', LEVEL = 3, NEAR = 30;
/** his marks, by their own names: he belongs to the district he stands in, and the city round it begins no second one */
const markOf = (o: Zone, name: string): Mark | undefined => o.game.marks[name];

/** His own hands. Unlike whoever has lost his sword in the ash he has them up: he can block with them */
class Fists extends Less {
  override hands(c: FightControls, look: Parameters<Less['hands']>[1]): FightControls {
    const m = super.hands(c, look); if (this.armed) return m;
    return { move: m.move, isHeld: (a) => (a === 'parry' ? c : m).isHeld(a), heldFor: (a) => (a === 'parry' ? c : m).heldFor(a), consume: (a, b) => (a === 'parry' ? c : m).consume(a, b) };
  }
}

class Hall {
  private foe: Foe | null = null; private tsang: Tsang | null = null; private parts: Parts | undefined; private ropes: Ropes | null = null; private fists: Fists | null = null; private drawn: (() => void) | null = null;
  private asked = false; private over = false; private tries = 0; private spoke = false; /** he has beaten him before this */ private won = false; private fights = false; private done = false; private says = 0; /** he is on the floor, and so far they have counted */ private counted = 0; /** he can be drawn; and s until his ground is asked for again */ private came = false; private late = 0;
  constructor(private readonly o: Zone, private readonly mark: Mark, private readonly rope: Vec) {}
  /** Beaten by him one gets up at his way in, to go again at once: nearer than the district's own place for it, which is for everything else */
  private fetches(): void { const { game } = this.o, way = game.marks['tsang-in']; if (this.fights && way) game.put(way); }
  private stands(): void {
    const { o, mark: { at, facing } } = this, { game, fight } = o; this.late = 0.25;
    makesRoom(o.game, at, o.game.marks['tsang-in']);
    const nav = floorRound(fight.phys, at, 4); this.foe = null; if (!nav) return; this.ropes = new Ropes(fight.phys, at, facing); this.ropes.end();
    const { foe, tsang } = tsangIn(fight, LEVEL, { ...at }, facing, { ropes: this.ropes, tries: this.tries, clean: o.visit.won.camps.includes(crews.tsang.clean), on: (e) => { if (e.type === 'beaten') this.beaten(); else if (e.type === 'bell') game.sound('bell', at); else if (e.type === 'count') this.counted = e.n; else if (e.type === 'up') this.counted = 0; } }, { nav });
    this.won = o.visit.won.heads.includes(ID); if (this.won) { this.spoke = true; o.haul.again.add(foe); }
    this.foe = foe; this.tsang = tsang; this.fights = false; foe.hold(1e9); headFight(fight, o.visit, foe, ID);
    const body = this.body = new FoeBody(foe, 'npc', { ...BODY, holds: true }, this.parts); void headed(body.body, ID); game.wears(foe, { group: body.body.group, draw: (dt, him) => { body.draw(dt, him, ''); } }); game.light.edge?.on(body.body.group); this.offers();
  }
  private offers(): void {
    const { o, mark } = this;
    o.marks(this.done || onMaps(ID) ? [] : [{ id: ID, kind: 'elite', at: mark.at, name: 'Tsang', level: LEVEL }]);
    o.offers(this.done || this.fights || !this.foe ? [] : [{ id: ID, at: mark.at, reach: 4.4, word: this.spoke ? 'Fight Tsang' : 'Talk to Tsang', press: () => { o.plays(this.talk(this.spoke ? 'again' : 'before'), () => { this.begins(); }); } }]);
  }
  private body: FoeBody | null = null;
  /** he talks with his gloves down, so that one sees his face: his mind stands still until the fight begins, and then puts them up */
  private talk(which: 'before' | 'again' | 'after'): Playing { this.tsang!.look.stance = 'done'; return headTalk(this.o.game, `tsang/${which}`, this.foe!, this.body!.body.group, which !== 'after'); }
  /** he before him in the middle of the ring, where the lens has room behind him: round the ring hang bags, and it would stand in one */
  private faces(): void { const { o, mark: { at, facing } } = this, c = Math.cos(facing), s = Math.sin(facing); o.game.put({ at: { x: at.x + s * 1.9, y: at.y + 0.05, z: at.z + c * 1.9 }, facing: facing + Math.PI }); }
  /** into the ring with him, and the sword on the rope */
  private begins(): void {
    const { o, foe, mark, rope } = this, { game, fight } = o; if (!foe || foe.gone || this.fights) return; this.spoke = true; this.fights = true; this.offers();
    if (!this.won) o.mmo.note({ type: 'say', text: 'A block costs him nothing. Three punches into the air tire him: then strike.' });
    this.faces();
    this.ropes = new Ropes(fight.phys, mark.at, mark.facing); (this.tsang!.o as { ropes: Ropes }).ropes = this.ropes;
    const fists = this.fists = new Fists(fight); fists.throws(rope); game.armed = false; this.shows(fists);
    foe.hold(0); foe.wake();
    // (one against one: the lens close to them and off the line between them, until it is over)
    // The count stands in the corner while he lies there: without it nobody knows what is being waited for
    const count = (): string | null => (this.counted > 0 ? `Count: ${this.counted}` : null);
    const rises = this.o.game.marks['tsang-in']; this.o.plays({ hands: 'all', duel: true, ...(rises && { rises }), tick: () => (this.fights && this.foe === foe ? 'on' : 'done'), stop() {}, get count() { return count(); } });
  }
  /** The body that shows empty hands takes over his own `update`: it is given back when the sword is. What it lays on a floor hangs here on the rope, point down */
  private shows(fists: Fists): void {
    const { him, scene } = this.o.game, own = him.update, before = new Set(scene.children); new LessBody({ body: him, edge: () => null } as unknown as HeroBody, fists, scene as never);
    const [loose, , ring] = scene.children.filter((c) => !before.has(c)), all = scene.children.filter((c) => !before.has(c)), bare = him.update;
    him.update = (dt, st) => { bare(dt, st); ring.visible = false; if (fists.lies) { loose.position.set(this.rope.x, this.rope.y + SWORD.guard, this.rope.z); loose.rotation.set(Math.PI - 0.12, this.mark.facing, 0.1); } };
    this.drawn = () => { him.update = own; for (const c of all) c.removeFromParent(); if (him.sword) him.sword.visible = true; };
  }
  private back(): void { this.ropes?.end(); this.fists?.end(); this.fists = null; this.drawn?.(); this.drawn = null; this.o.game.armed = true; }
  private beaten(): void {
    const { o } = this; this.done = true; this.fights = false; this.offers();
    const all = foePay('boss', LEVEL, o.visit.earner.person.level), had = foePay('elite', LEVEL, o.visit.earner.person.level); const more = { xp: all.xp - had.xp, coins: all.coins - had.coins };
    // (into his purse, and then told: `gives` only tells it)
    o.visit.earner.take(more); o.haul.gives(more, 'Tsang', deedOf(ID)); if (!this.won) o.haul.prize(); this.says = 1.8;
  }
  tick(dt: number): void {
    const { o, mark: { at }, foe } = this;
    if (!this.asked && o.near(at, NEAR)) { this.asked = true; void partsOf(BODY, 'npc').then((p) => { if (this.over) return; this.parts = p; this.came = true; }).catch((e: unknown) => { console.warn('Tsang does not come:', e); }); }
    if (!foe) { if (this.came && (this.late -= dt) <= 0) this.stands(); return; }
    if (this.says > 0 && (this.says -= dt) <= 0) { if (this.won) { this.back(); return; } if (o.plays(this.talk('after'), () => { this.back(); })) { foe.carry(() => ({ ...at }), 0); this.faces(); return; } this.says = 0.5; }
    // (half an hour later he is there again, also for somebody who never left the district; but nobody sees him come)
    if (this.done && this.says <= 0 && !this.fists && !o.near(at, NEAR) && o.visit.headBack(ID) <= 0) { this.done = false; this.tries = 0; o.fight.remove(foe); this.stands(); return; }
    if (!this.done && !o.fight.foes.includes(foe)) { this.back(); this.tries++; this.fetches(); this.stands(); }
  }
  end(): void { this.over = true; this.back(); if (this.foe) this.o.fight.remove(this.foe); }
}

export default {
  id: ID,
  begin(o) {
    const mark = markOf(o, ID); if (!mark || o.visit.headBack(ID) > 0) return;
    // (as high as the top rope: out of reach of who only walks by, kit/less.ts)
    const by = markOf(o, 'tsang-rope')?.at ?? mark.at, rope = { x: by.x, y: mark.at.y + 1.25, z: by.z }, h = new Hall(o, mark, rope); return { tick: (dt) => { h.tick(dt); }, end: () => { h.end(); } };
  },
} satisfies Part;
