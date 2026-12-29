import type { Vec } from '../../core/hook';
import { storyHolds, type Been, type BigEvent, type How, type Staged } from '../big';
import { street } from '../people';
import type { Offer, Zone } from '../open';
import { streetLife, type StreetEntry, type StreetStep } from '../street-life';
import { awaitingHub, missed, newSignal, report, unlit } from './away';
import { follow, followKey, later } from './returns';
import { deadline, eventKey, freightReport, incidents, onFreight, over, type NewCause } from './sites';
import { Work, distance, handReach, type Hand } from './work';
import { atEnd } from './wire';
import { Waves } from './waves';
import { PublicScene } from './scene';

const calls: Record<NewCause, string> = {
  'last-boat-up': 'lever', 'lamp-line': 'cup', 'the-knot': 'block', payday: 'hit_metal', runaway: 'steel_snap', blackout: 'blackout_down',
};
const forever = { won: Infinity, lost: Infinity, left: Infinity };
const first: Record<NewCause, number> = { 'last-boat-up': 22, 'lamp-line': 27, 'the-knot': 33, payday: 32, runaway: 12, blackout: 36 };
export const buildEvent = (id: NewCause): BigEvent => {
  const { name, level, after } = incidents[id];
  const again = id === 'blackout' ? { won: 5760, lost: 5760, left: 5760 }
    : id === 'payday' ? { won: 20160, lost: 20160, left: 20160 } : forever;
  return { id, name, level, after, first: first[id], again,
    makes: (o, mend) => Stage.of(o, id, mend), witnessed: (o, how) => report(o.visit, id, how) };
};
export class Stage implements Staged {
  readonly work: Work;
  private readonly waves: Waves;
  private readonly set: PublicScene;
  private crossing = false;
  private shown = '';
  private route = '';
  private generation = 0;
  private last: number;
  private clears = 0;
  private readonly life;
  private constructor(private o: Zone, readonly id: NewCause, private mend: () => void) {
    const porters = id === 'blackout' && o.ground.id !== 'west-market';
    this.work = new Work(id, porters); this.waves = new Waves(o, id, porters);
    this.life = streetLife(o.visit); this.last = this.played;
    this.set = new PublicScene(o, id, porters);
  }
  static async of(o: Zone, id: NewCause, mend: () => void): Promise<Stage> {
    const stage = new Stage(o, id, mend);
    try { await stage.set.prepare(); } catch (e) { stage.end(); throw e; }
    return stage;
  }
  private get played(): number { return this.o.visit.earner.person.played; }
  private get hero(): Vec { return this.o.game.hero.pos; }
  private get paused(): boolean { return storyHolds(this.o); }
  can(): boolean {
    const { id, o } = this;
    if (o.beside || !this.set.ready || !newSignal(o.visit, id) || o.step < 45 || this.clears > 0) return false;
    for (const from of ['mend/', 'visit/']) {
      const job = this.life.read(from + id); if (job && (!job.result || job.pending)) return false;
    }
    if (id === 'blackout' && this.life.read('event/on-the-cart')?.result === undefined && this.life.read('event/on-the-cart')) return false;
    return distance(this.hero, this.work.route[0]!.at) < (id === 'runaway' ? 150 : 110);
  }
  begins(): void {
    this.work.begin(this.played, this.o.clock.seed);
    this.enter(); this.o.game.sound(calls[this.id], this.work.stop.at);
  }
  private enter(): void {
    this.crossing = false; this.last = this.played; this.route = this.shown = '';
    this.set.activate(this.work); this.refresh();
  }
  save(): StreetStep {
    const s = this.work.save();
    s.threats = this.waves.unresolved();
    if (this.crossing) {
      s.where = 'crossing';
      // The six-minute cut and the whole tower are timed independently of which side of their boundaries he stands on.
      if (this.id !== 'blackout' && this.id !== 'runaway') s.grace = this.played + (this.work.joined ? 75 : 55);
    }
    return s;
  }
  resume(saved: Readonly<StreetEntry>): How | void {
    this.work.restore(saved);
    if (this.work.result) return this.work.result;
    if (deadline(saved) <= this.played || over(this.o.visit, this.id)) return missed(saved);
    this.waves.send(saved.threats ?? [], this.work.stop.at);
    this.enter();
  }
  away(): How | null { this.crossing = true; return this.work.result ?? null; }
  leaves(): How { return this.work.result ?? (this.work.joined ? 'lost' : 'left'); }
  private clear(): void { ++this.generation; this.o.offers([]); this.o.tasks([]); this.o.marks([]); this.shown = ''; }
  private checkpoint(): void {
    const key = eventKey(this.id), saved = this.life.read(key);
    if (saved && this.life.advance(key, saved.occurrence, this.save())) this.o.soon();
  }
  private act(h: Hand): void {
    const { work, o } = this;
    if (street.event !== this.id || this.paused || work.result || o.fight.fighter.down || this.played >= work.due) return;
    if (work.mode === 'guard' && this.waves.unresolved().length) return;
    const index = work.index, mode = work.mode;
    const ok = work.act(h.id, this.hero);
    if (ok && (work.index !== index || work.mode !== mode)) this.waves.send(work.waves(), work.stop.at);
    if (!ok && h.id.startsWith('feed-')) o.mmo.note({ type: 'say', text: 'The spare fuse blew. Feel the mark on the cover.' });
    if (!ok && work.porters && work.index === 2) o.mmo.note({ type: 'say', text: 'One brake pin snapped. Wait for the white loop.' });
    o.game.sound(ok ? h.id === 'relight' ? 'cup' : 'lever' : 'hit_metal', h.at);
    this.refresh(); this.checkpoint();
  }
  private refresh(): void {
    const { work, o, id } = this;
    if (work.result) { this.clear(); return; }
    const seconds = Math.ceil(Math.max(0, work.due - this.played)), key = [work.mode, work.index, work.dark, work.line, seconds].join('|');
    if (key === this.shown) return;
    const name = incidents[id].name, hands = work.actions(), at = hands.length === 1 ? hands[0]!.at : work.stop.at;
    // The actual offer object must survive the whole hold, including changes to a clock or a live cue.
    const timed = id === 'payday' || id === 'runaway' || work.porters;
    const route = [work.mode, work.index, work.dark, timed && work.catchable, work.faults].join('|');
    if (route !== this.route) {
      this.route = route;
      const own = ++this.generation;
      o.offers(hands.map((h): Offer => ({ ...h, id: id + '-' + h.id, first: true, waits: 3, reach: handReach(h.id),
        press: () => { if (own === this.generation) this.act(h); } })));
      o.marks([{ id, name: work.stop.landmark, at, kind: 'goal', rim: true }]);
    }
    const lines = [{ text: work.line }, { text: Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') + ' · ' + work.stop.landmark, have: work.index, of: work.route.length }];
    o.tasks([{ id, kind: 'event', name, at, lines }]);
    this.shown = key;
  }
  tick(dt: number): How | null {
    const { id, work, o, waves, set } = this, now = this.played;
    if (this.paused) { work.due += Math.max(0, now - this.last); this.last = now; set.pause(); return null; }
    this.last = now;
    const index = work.index, dark = work.dark;
    work.tick(dt, now, this.hero, waves.here || (work.mode === 'guard' && waves.unresolved().length > 0), atEnd(o.visit, id));
    if (index !== work.index) { waves.send(work.waves(), work.stop.at); o.game.sound('lever', work.stop.at); this.checkpoint(); }
    if (dark !== work.dark) o.game.sound('hit_metal', work.stop.at);
    const how = work.result ?? (over(o.visit, id) || (work.joined && o.fight.fighter.down) ? this.leaves() : null);
    if (how) {
      this.clear(); waves.disperse(); this.clears = 9; this.route = '';
      set.finish(how, work); o.mmo.note({ type: 'say', text: (work.porters ? freightReport : incidents[id].result)[how] }); return how;
    }
    set.update(dt, work); this.refresh();
    return null;
  }
  /** After the historical window a new player can still help without inventing an old loss. */
  private returns(s: Readonly<StreetEntry> | undefined, how: How | undefined, late: boolean): void {
    const { id, life, o } = this, key = followKey(id,how), job = life.read(key);
    const free = (!s || !!s.result) && o.calm && !o.mmo.shop && !this.paused && !street.event &&
      !o.fight.fighter.down && !awaitingHub(o.visit,id,how);
    const code = [free, how, s?.occurrence, s?.repaired, job?.occurrence, job?.result, late].join(':');
    if (this.route === code) return;
    this.clear(); this.route = code;
    const action = free && follow(id,s,how,late,job);
    if (!action) return;
    const own = this.generation;
    const { second, next, last, occurrence, hold, thanks } = action, { at, action:word } = next;
    o.offers([{ id: id + '-return', at, word, hold, waits:3, press: () => {
      const current = life.read(eventKey(id));
      if (this.generation !== own || this.route !== code || street.event || !o.calm || o.mmo.shop || this.paused
        || current !== s || current?.repaired || (current && current.result !== how)
        || o.fight.fighter.down || distance(this.hero, at) > 2.3) return;
      if (!second) {
        if (!life.start(key, { occurrence, step: 'carry', where: last.landmark })) return;
        const target = follow(id,s,how,late,life.read(key))!.next;
        o.mmo.note({ type: 'say', text: target.action + ' · ' + target.landmark });
      } else {
        const repair = how && how !== 'won';
        if (!life.finish(key, occurrence, { result:'won', choice:late ? 'late' : 'service', pending:repair ? undefined : 'job' })) return;
        if (repair) this.mend();
        else life.pay(key, occurrence, 'job', () => o.haul.gives(o.visit.earner.errand('job'), word, key));
        o.mmo.note({ type:'say', text:thanks });
      }
      o.game.sound('lever', at); this.route = ''; o.soon();
    } }]);
    if (second) o.marks([{ id:key, at, name:next.landmark, kind:'goal', rim:true }]);
  }
  rests(dt: number, been: Been | null): void {
    // A disconnected visit may have finished its last action and failed in
    // the award callback. The saved claim owns its single retry, even after
    // the story window has closed. A repair is settled by Big instead.
    const key = 'visit/' + this.id, claim = this.life.read(key);
    if (claim?.result === 'won' && claim.pending === 'job' &&
      this.life.pay(key, claim.occurrence, 'job', () =>
        this.o.haul.gives(this.o.visit.earner.errand('job'), incidents[this.id].name, key))) this.o.soon();
    if (this.clears > 0 && (this.clears -= dt) <= 0) this.waves.end();
    const s = this.life.read(eventKey(this.id));
    if (this.id === 'blackout' && onFreight(s) !== this.work.porters) {
      if (this.route) { this.route = ''; this.clear(); }
      this.set.rest(dt, undefined, false, false, true); return;
    }
    const how = s?.result ?? been?.how, late = later(this.o.visit,this.id,!!s || !!been);
    this.set.rest(dt, how, !!s?.repaired, this.id === 'blackout' && unlit(this.o.visit), this.paused, late);
    this.returns(s,how,late);
  }
  draw(): void { this.set.draw(); }
  end(): void { this.clear(); this.set.stop(); this.waves.end(); }
}
