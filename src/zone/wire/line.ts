// One promise, never a quest acceptance. The owner of a public incident alone can change its
// outcome. The Wire supplies the other hand, and only for as long as that hand is actually there.
import type { Vec } from '../../core/hook';
import wire, { type Handle, type Request } from '../parts/wire';
import { leaveEnd, takeEnd, verifyArrival } from '../public/wire';
import type { Visit } from '../visit';
import { type Ask, directions, landmark, type Turn, validTurn } from './guide';
import type { Floors } from './path';
import { regulars } from './regulars';
import { gap, type Stop } from './routes';
import { changed, closed, districtName, duty, type Duty, leadFor, matches, meet, stake, timeLeft } from './shift';
import { belowRace, returnWay, sail } from './wind';
import type { Walker } from './walker';

export type Reply = Ask | 'take' | 'news' | 'bye';
export const replies = [
  ['where','Where are you?'], ['up','Which way up?'], ['help','Where can I help?'],
  ['take',"I'll take this end."], ['news','What changed?'], ['bye','See you later.'],
] as const;
export interface Answer { text: string; turn?: Turn }
export interface Hand { at: Vec; word: string; step: 0 | 1; id: Handle }
const atHand = (p: Vec, at: Vec) => gap(p,at) <= 1.95 && Math.abs(p.y-at.y) < 1.25;
const waiting = 'Wait for a clear moment. I’ll keep my end free.';

export class Line {
  readonly file;
  private joined = '';
  private braced = false;
  private pin?: Turn;
  constructor(readonly v: Visit, readonly floors: Floors, private readonly keep: () => void) {
    this.file = v.file.mine.get(wire);
  }
  get turn(): Turn | undefined { return this.pin; }
  get helping(): boolean { return this.braced; }
  get request(): Request | undefined { return this.file.end; }
  get caller(): Handle | undefined { return this.file.end?.id; }
  get alone(): boolean { return this.file.end?.kind === 'round' && !!this.file.end.alone; }

  set(on: boolean, quiet: boolean): void {
    this.file.on = on; this.file.quiet = quiet;
    if (!on) this.dismiss();
    if (quiet) this.pin = undefined;
    this.keep();
  }
  clearTurn(): void { this.pin = undefined; }
  choose(via: Turn, hero: Vec, d: Duty | null): boolean {
    if (!d || !validTurn(this.v,hero,d,via)) return false;
    const now = directions(this.v,this.floors,hero,0,d,via.ask).turn;
    if (!now || gap(now.corner,via.corner) > .6) return false;
    this.pin = now;
    return true;
  }
  checkTurn(hero: Vec, d: Duty | null, inspect = false): void {
    if (!this.pin) return;
    if (!d || !validTurn(this.v,hero,d,this.pin)) { this.pin = undefined; return; }
    if (!this.floors.nearest(this.pin.corner,.75) || (inspect && !directions(this.v,this.floors,hero,0,d,this.pin.ask).turn)) this.pin = undefined;
  }

  /** Releasing an unloaded worker mustn't end the safe checkpoint in this hero's file. */
  lift(): void {
    if (this.file.end?.kind === 'public') leaveEnd(this.v,this.file.end.id);
    this.joined = ''; this.braced = false;
  }
  dismiss(): void {
    this.lift(); this.pin = undefined;
    if (this.file.end) { delete this.file.end; this.keep(); }
  }

  private accept(d: Duty, alone: boolean): string {
    const before = this.file.end;
    if (before && before.id !== d.id) return 'Finish with ' + regulars[before.id].name + ' or say goodbye first.';
    const { id, event, meeting } = d;
    if (event) {
      if (alone) return 'Use the local handles. I’ll stand clear.';
      if (!takeEnd(this.v,event.id,event.occurrence,id)) return waiting;
      this.file.end = { kind:'public', id, cause:event.id, occurrence:event.occurrence };
      this.joined = d.key;
      this.keep();
      return this.braced ? 'I’m in place. ' + event.help!.task + '.' : 'I’ll walk to ' + landmark(meeting.name) + '. Wait for my signal.';
    }
    if (before && matches(d,before) && before.kind === 'round') {
      if (!!before.alone !== alone) { if (alone) before.alone = true; else delete before.alone; this.keep(); }
      return 'Next, ' + d.strip.stops[before.step+1]!.name + '. ' + (alone ? regulars[id].solo : 'I’ll meet you there.');
    }
    this.file.end = { kind:'round', id, place:d.place, step:0, elapsed:0, ...(alone && { alone:true }) };
    this.keep();
    return (alone ? 'Go by the ' : 'Meet me at the ') + meeting.name + '. ' + (alone ? regulars[id].solo : regulars[id].start) + '.';
  }
  solo(d: Duty): string { return this.accept(d,true); }

  answer(d: Duty, question: Reply, hero: Vec, yaw: number, actor?: Walker): Answer {
    const { id, event, side, district } = d, who = regulars[id];
    if (closed(this.v,district)) return { text: waiting };
    if (question === 'bye') {
      const working = id === this.caller && !this.alone;
      if (id === this.caller || this.pin?.id === id) {
        if (id === this.caller) this.dismiss();
        else this.clearTurn();
      }
      const met = this.file.met[id];
      if (met && !met.result) { met.apart = true; this.keep(); }
      if (event) return { text:'I’ll stand clear of ' + landmark(d.meeting.name) + '.' };
      const next = working ? d.strip.stops[0].name : actor?.heading ?? d.meeting.name;
      return { text: 'I’ll leave it safe. Next stop, ' + next + '.' };
    }
    const now = duty(this.v,id,side === 1 && id === 'reed');
    if (!now || ((event || now.event) && now.key !== d.key)) return { text: 'That shift has moved on. Ask at the next stop.' };
    if (question === 'take') {
      const text = this.accept(d,false);
      const turn = this.request && matches(d,this.request) ? directions(this.v,this.floors,hero,yaw,d,'where').turn : undefined;
      return { text, turn };
    }
    if (question === 'news') return { text: changed(this.v,d) };
    if (id === 'paper-bird' && !event && belowRace(hero) && (question === 'up' || question === 'help')) {
      return { text:returnWay(hero) };
    }
    const path = directions(this.v,this.floors,hero,yaw,d,question);
    const next = actor?.heading ?? d.meeting.name;
    const previous = !event && question === 'help' ? leadFor(this.v,id) : undefined;
    let text = path.text;
    if (question === 'where') {
      const work = event ? event.help!.task : who.shifts[side];
      text = districtName(district) + ' · ' + work + '. Next, ' + next + '. ' + text;
    } else if (question === 'help') {
      if (event) text = event.next!.action + timeLeft(this.v,event) + '. ' + stake(event) + ' ' + text;
      else if (previous?.next && (previous.state === 'recovery' || previous.state === 'aftermath')) text = previous.next.action + ' at ' + landmark(previous.next.landmark) + '. ' + text;
      else text = who.offer + ' I’m here now. ' + text;
    }
    return { text, turn:path.turn };
  }

  /** Called only for this hero's single requested end. A phase change releases the old grip
   *  before the next walk. Nothing grants help while apart, in a scene or on the wrong storey. */
  advance(dt: number, d: Duty | null, actor: Walker | undefined, hero: Vec, free: boolean, speed: number): void {
    const end = this.file.end;
    if (!end) return;
    if (!matches(d,end)) { this.dismiss(); return; }
    if (end.kind === 'round' && end.id === 'paper-bird' && end.step && belowRace(hero)) {
      // This attempt is over. Preserve the invitation without treating a fall as a time.
      end.step = 0; end.elapsed = 0;
      this.clearTurn(); this.keep();
      return;
    }
    if (!free || !actor || actor.work.key !== d.key || gap(hero,d.meeting.at) > 46) {
      if (this.joined) this.lift();
      return;
    }
    if (end.kind === 'public') {
      if (d.key !== this.joined) {
        this.lift();
        if (!takeEnd(this.v,end.cause,end.occurrence,end.id)) { this.dismiss(); return; }
        this.joined = d.key;
      }
      if (actor.ready && !this.braced) this.braced = verifyArrival(this.v,d.id,actor.live.pos);
      if (this.braced && (!actor.ready || gap(actor.live.pos,d.meeting.at)>2.25)) this.lift();
      return;
    }
    if (end.step === 1) {
      end.elapsed += dt;
      if (end.id === 'small-hours' && speed > 3.8 && !end.loud) { end.loud = true; this.keep(); }
    }
  }

  next(d: Duty): Stop | null {
    const end = this.file.end;
    return end && matches(d,end) && end.kind === 'round' ? d.strip.stops[end.step+1]! : null;
  }
  hand(d: Duty, actor: Walker | undefined): Hand | null {
    const end = this.file.end;
    if (!end || end.kind !== 'round' || !matches(d,end) || d.event) return null;
    const { id, step } = end, who = regulars[id];
    if (!end.alone) {
      if (!actor || actor.work.key !== d.key) return null;
      if (!actor.ready && !(step === 1 && id === 'paper-bird')) return null;
    }
    const at = d.strip.stops[step+1]!.at;
    return { id, step, at, word: step ? who.finish : end.alone ? who.solo : who.start };
  }
  /** A player press at the actual station. Time, a call or a passing companion cannot finish a run. */
  act(d: Duty, actor: Walker | undefined, hero: Vec, which: Hand): string | null {
    const end = this.file.end, offer = this.hand(d,actor);
    if (!end || end.kind !== 'round' || !offer || which.id !== offer.id || which.step !== offer.step || !atHand(hero,offer.at)) return null;
    const { id } = end, who = regulars[id];
    this.clearTurn();
    if (!end.step) {
      end.step = 1; end.elapsed = 0;
      this.keep();
      const tail = id === 'offcut' ? 'Step back from the pour. ' : id === 'small-hours' ? 'Walk softly. ' : '';
      if (id === 'last-leaf') {
        const swatch = sail(this.v);
        if (swatch.words) return swatch.words+' Meet at the '+d.strip.stops[2].name+'.';
      }
      return tail + who.finish + ' · ' + d.strip.stops[2].name;
    }
    const late = id === 'tin-cup' ? end.elapsed > 18 : id === 'small-hours' ? end.loud
      : id === 'paper-bird' && !end.alone && !!actor?.ready;
    if (!end.alone) {
      const m = meet(this.v,id);
      delete m.apart; m.result = late ? 'late' : 'together';
      if (id === 'paper-bird' && end.elapsed > 0) m.best = Math.min(m.best ?? Infinity,end.elapsed);
    }
    const race = id === 'paper-bird' ? end.elapsed.toFixed(1) + ' s. ' : '';
    const line = end.alone ? 'Safe at the ' + d.strip.stops[2].name + '.' : late && who.late ? who.late : who.done;
    this.dismiss();
    return race + line;
  }
}
export const atWork = atHand;
