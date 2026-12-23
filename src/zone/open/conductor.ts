// The Conductor (story-v2/bosses-and-zone.md, "Fourteen rares"): the company put in cards and he lost his job, and he still comes round. He asks
// whoever stops before him for a ticket. Pay, and he goes. Walk on, and nothing happens. Whoever hasn't got the fare may get off here: then he asks no
// more until it is there. Stay without an answer, or strike him, and it is a fight until his train comes, which is heard three times, each time nearer.
// Then he goes to it, with the fare. A place without his mark has no Conductor.
import type { Mark } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Conductor, FARE } from '../../foes/rares';
import type { Foe } from '../../foes/foe';
import { partsOf, type Parts } from '../../yard/parts';
import { FoeBody } from '../../yard/bodies';
import type { GangRole } from '../../hero/gang';
import { VARIANTS } from '../../foes/variants';
import { CONDUCTOR } from '../../foes/conductor-body';
import { floorRound } from '../floor';
import type { Part, Zone } from '../open';

const ID = 'conductor', NAME = VARIANTS.conductor.name, BODY: GangRole = CONDUCTOR;
/** his levels; how near his head is made (m); from where he asks (m), how long he waits for the money (s), and from where on he has let one go (m) */
const LEVELS = [2, 4] as const, NEAR = 35, ASKS = 3.6, WAITS = 10, LETS = 5.5;
/** m he walks away once he goes, if his place has no way out for him (the mark `conductor-out`); s until he is taken off the street even if somebody still watches him; nobody comes to his post nearer than this (m) before the hero's eyes */
/** the train is heard when it is still so many seconds off, from so far away (m) */
const HEARD = [[24, 90], [13, 48], [5, 16]] as const;
/** a post by the edge of a yard will do for him: so much floor round it (m) */
const FLOOR = 2;
const OFF = 9, GOES = 14, AWAY = 14, ROUND = { id: ID, from: 0, to: 24, at: [ID] } as const;

class Post {
  private foe: Foe | null = null; private mind: Conductor | null = null; private parts: Parts | undefined; private asked = false; private over = false; private late = 0; /** so many times there was no floor for him */ private none = 0; private came = false; private level = 0;
  /** `stands`: at his post. `asks`: so long is still left to pay (s). `fights`; `goes`: he is on his way out, and so long until nobody draws him */
  private how: 'none' | 'stands' | 'asks' | 'fights' | 'goes' = 'none'; private left = 0; private shown = ''; /** he has let him go without a ticket */ private off = false; /** so many times the train has been heard */ private heard = 0;
  constructor(private readonly o: Zone, private readonly mark: Mark) {
    this.deaf.push(o.fight.on((e) => { if (this.over || e.type !== 'kill' || e.foe !== this.foe) return; const { won } = o.visit; if (!won.rares.includes(ID)) won.rares.push(ID); this.taken(); this.foe = null; this.is('none'); }));
    // (a blow is an answer too)
    this.deaf.push(o.fight.on((e) => { if (!this.over && e.type === 'hit' && e.hit.foe === this.foe && (this.how === 'stands' || this.how === 'asks')) this.begins(); }));
  }
  /** he has been had, or has had his money: he comes round again when a rare does */
  private taken(): void { this.o.visit.city.takeRare(ID); this.o.soon(); }
  private is(how: typeof this.how, left = 0): void { this.how = how; this.left = left; this.shown = ''; }
  private stands(): void {
    const { o, mark: { at, facing } } = this, { fight, game } = o; this.late = 0.5; if (o.visit.city.rare(ROUND) === null || (o.near(at, AWAY) && fight.seesAt(at))) return;
    const nav = floorRound(fight.phys, at, 8, FLOOR); if (!nav) { if (++this.none === 20) console.warn('the Conductor does not come: no floor round his mark', at); return; } this.level = Math.min(LEVELS[1], Math.max(LEVELS[0], o.haul.level));
    const foe = this.foe = fight.spawn('cleaver_boy', this.level, { ...at }, { variant: ID, facing, nav }); this.mind = foe.mind as Conductor; foe.hold(1e9);
    const body = new FoeBody(foe, 'npc', { ...BODY, holds: true }, this.parts); game.wears(foe, { group: body.body.group, draw: (dt, him) => { body.draw(dt, him, ''); } }); game.light.edge?.on(body.body.group); this.is('stands');
  }
  private pays(): void { const { o } = this; if (this.how !== 'asks' && this.how !== 'stands') return; if (!o.visit.earner.spend(FARE.coins)) return; o.game.sound('coin', this.mark.at); this.leaves(); }
  /** no ticket, no ride: he may go on foot */
  private lets(): void { this.off = true; this.o.game.sound('bell', this.mark.at); this.is('stands'); }
  private get rich(): boolean { return this.o.visit.earner.person.coins >= FARE.coins; }
  private begins(): void { const { foe, mind } = this; if (!foe || !mind || foe.gone) return; this.is('fights'); foe.hold(0); foe.wake(); mind.runs = true; this.heard = 0; this.o.game.sound('bell', foe.pos); }
  /** the train, each time nearer. A hole in the ticket may jump over one */
  private hears(): void {
    const { mind, foe, o } = this, n = HEARD.filter(([secs]) => mind!.train <= secs).length; if (n <= this.heard) return; this.heard = n; const far = HEARD[n - 1][1];
    o.game.sound('monorail_pass', { x: foe!.pos.x - far, y: foe!.pos.y + 6, z: foe!.pos.z }); if (n === HEARD.length) o.game.show('train', 'comes');
  }
  /** off he goes, and nobody fights somebody who is leaving */
  private leaves(): void { const { foe } = this; this.taken(); this.is('goes', GOES); if (!foe) return; foe.hold(0); foe.leave(this.out(foe)); }
  /** the mark his place has for it, or the ground furthest from the hero that he can walk to */
  private out(foe: Foe): Vec {
    const own = this.o.game.marks['conductor-out']?.at; if (own) return own; const h = this.o.game.hero.pos; let best = this.mark.at, most = -1;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, p = foe.nav.nearest({ x: foe.pos.x + Math.sin(a) * OFF, y: foe.pos.y, z: foe.pos.z + Math.cos(a) * OFF }, 2); if (!p) continue; const d = Math.hypot(p.x - h.x, p.z - h.z); if (d > most) { most = d; best = p; } }
    return best;
  }
  private tells(): void {
    const { o, foe, how } = this, secs = Math.ceil(how === 'fights' ? this.mind!.train : this.left), key = `${how}|${how === 'asks' || how === 'fights' ? secs : 0}|${this.rich}|${this.off}|${this.mind?.holes ?? 0}`; if (key === this.shown) return; this.shown = key;
    if (!foe || how === 'none' || how === 'goes') { o.marks([]); o.tasks([]); o.offers([]); return; }
    o.marks([{ id: ID, kind: 'rare', at: foe.pos, name: NAME, level: this.level, rim: how === 'fights' }]);
    const word = this.rich ? `A ticket, ${FARE.coins} coins` : 'Get off here';
    o.offers(how === 'fights' || (this.off && !this.rich) ? [] : [{ id: ID, at: foe.pos, reach: LETS, word, press: () => { if (this.rich) this.pays(); else this.lets(); } }]);
    o.tasks(how === 'stands' ? [] : [{ id: ID, kind: 'event', name: NAME, at: foe.pos, lines: [{ text: how === 'asks' ? `${this.rich ? `Pay ${FARE.coins} coins or walk on` : `A ticket is ${FARE.coins} coins: get off or walk on`}: ${secs}` : `Beat him before his train: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}` }, ...(how === 'fights' && this.mind!.holes ? [{ text: 'Holes in your ticket', have: this.mind!.holes }] : [])] }]);
  }
  tick(dt: number): void {
    const { o, mark: { at }, foe, mind } = this;
    if (!this.asked && o.near(at, NEAR)) { this.asked = true; void partsOf(BODY, 'npc').then((p) => { if (!this.over) { this.parts = p; this.came = true; } }).catch((e: unknown) => { console.warn('the Conductor does not come:', e); }); }
    if (!foe) { if (this.came && (this.late -= dt) <= 0) this.stands(); this.tells(); return; }
    if (this.how === 'goes') { if ((this.left -= dt) <= 0 || (this.left < GOES - 1.5 && !o.fight.seesAt(foe.pos))) { o.fight.remove(foe); this.foe = null; this.is('none'); } this.tells(); return; }
    // (beaten by him: everybody was taken off the floor. He stands there again, and the fare is still his to ask for)
    if (!o.fight.foes.includes(foe)) { this.foe = null; this.late = 1; this.is('none'); this.tells(); return; }
    if (this.off && this.rich) this.off = false;
    if (this.how === 'stands' && !this.off && o.calm && o.near(foe.pos, ASKS)) { this.is('asks', WAITS); foe.facing = Math.atan2(o.game.hero.pos.x - foe.pos.x, o.game.hero.pos.z - foe.pos.z); }
    if (this.how === 'asks') { if (!o.near(foe.pos, LETS)) this.is('stands'); else if ((this.left -= dt) <= 0) this.begins(); }
    if (this.how === 'fights') this.hears();
    if (this.how === 'fights' && mind!.called) {
      const { earner } = o.visit, fare = Math.min(FARE.coins, earner.person.coins); earner.spend(fare); o.game.sound('bell', foe.pos); o.mmo.note({ type: 'say', text: fare ? `He has his train, and ${fare} of your coins` : 'He has his train' }); this.leaves();
    }
    this.tells();
  }
  private readonly deaf: (() => void)[] = [];
  end(): void { this.over = true; for (const f of this.deaf.splice(0)) f(); if (this.foe) this.o.fight.remove(this.foe); }
}

export default {
  id: ID,
  begin(o) { const mark = o.game.marks[ID]; if (!mark) return; const p = new Post(o, mark); return { tick: (dt) => { p.tick(dt); }, end: () => { p.end(); } }; },
} satisfies Part;
