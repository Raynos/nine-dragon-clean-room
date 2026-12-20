import type { Vec } from '../core/hook';
import type { Foe } from '../foes/foe';
import type { Game } from '../game/game';
import { world } from '../ground/atlas';
import { vec } from '../ground/city';
import { M } from '../metrics';
import type { P3 } from '../places/build';
import type { Passer } from '../town/game';
import type { Offer } from './chapter';

const FIRST = 100;
const REPEAT = 180;
const NOTICE = 38;
const WORK = 52;
const CREW_LEAD = 3;
const WORKER_LIMIT = 6;
const PAY = { cable: 8, crew: 12 } as const;
const REACH = 2;
const LOCAL = 40;
const STREET_HEIGHT = 3.4;
const DEN = 'square-feeder';

const at = (p: P3): Vec => vec(world(p));
const gap = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const blend = (a: Vec, b: Vec, t: number): Vec => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t });
const face = (a: Vec, b: Vec): number => Math.atan2(b.x - a.x, b.z - a.z);
const steps = (x: number): number => Math.max(0, Math.min(1, x));

type Phase = 'warning' | 'choose' | 'cable' | 'carry' | 'defend';
type Outcome = 'cable' | 'crew' | 'failed' | 'abandoned';
type Run = { phase: Phase; until: number };
export interface BlackoutSave {
  next: number;
  last?: Outcome;
  run?: Run;
}
export interface BlackoutState {
  phase: 'idle' | Phase;
  seconds: number;
  last: Outcome | null;
  paid: number;
  workers: number;
  /** Worker pressure, one value per work post, from 0 to 1. */
  danger: readonly number[];
  stallsOn: boolean;
  flatsOn: boolean;
  target: Vec | null;
  text: string | null;
}

const finite = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
export function readBlackout(value: unknown, seconds: number): BlackoutSave {
  const save: BlackoutSave = { next: FIRST };
  if (!value || typeof value !== 'object') return save;
  const raw = value as Partial<BlackoutSave>;
  if (finite(raw.next)) save.next = Math.max(0, Math.min(seconds + REPEAT, raw.next));
  const last = raw.last;
  if (last === 'cable' || last === 'crew' || last === 'failed' || last === 'abandoned') save.last = last;
  const run = raw.run;
  if (!run || !finite(run.until)) return save;
  const { phase } = run;
  if (phase !== 'warning' && phase !== 'choose' && phase !== 'cable' && phase !== 'carry' && phase !== 'defend') return save;
  // A save settles on calm ground. A defense depends on the exact position of both attackers.
  if (phase === 'defend' || run.until <= seconds) {
    save.last = run.until <= seconds ? 'failed' : 'abandoned';
    save.next = Math.min(seconds, run.until) + REPEAT;
  } else save.run = { phase, until: Math.min(run.until, seconds + (phase === 'warning' ? NOTICE : WORK)) };
  return save;
}

const RESULTS: Record<Outcome, string> = {
  cable: 'The food stalls are on the spare cable',
  crew: 'The crew restored power to the flats',
  failed: 'The feeder stayed dark',
  abandoned: 'Work stopped and the feeder stayed dark',
};

interface Worker {
  id: string;
  from: Vec;
  post: Vec;
  approach: Vec;
  pressure: number;
  foe?: Foe;
}

export class Blackout {
  readonly feeder = at([-56, 0, -30.5]);
  readonly spool = at([-65, 0, -31]);
  readonly socket = at([-46.5, 0, -39.5]);
  readonly crew = at([-47, 0, -29]);
  private readonly workers: Worker[];
  private readonly save: BlackoutSave;
  private repair = 0;
  private announced = false;
  private awaitingRaiders = false;
  private crewDeparture = 0;
  private readonly heard = new Map<string, string>();

  constructor(private readonly g: Game) {
    this.save = g.save.blackout = readBlackout(g.save.blackout, g.save.seconds);
    const grounded = (p: P3): Vec => { const q = at(p); return g.nav.nearest(q, 1) ?? q; };
    this.workers = [
      { id: 'feeder-worker-a', from: grounded([-51.5, 0, -30]), post: grounded([-47.5, 0, -33]), approach: grounded([-34, 0, -35.5]), pressure: 0 },
      { id: 'feeder-worker-b', from: grounded([-51.5, 0, -27]), post: grounded([-46, 0, -25.5]), approach: grounded([-32, 0, -24]), pressure: 0 },
    ];
  }

  private get local(): boolean {
    const h = this.g.hero.pos;
    return Math.abs(h.y - this.feeder.y) <= STREET_HEIGHT && gap(h, this.feeder) < LOCAL && h.z >= -44 && h.z <= -10;
  }
  private get quiet(): boolean {
    const { g } = this;
    const story = g.log.step('dead-drop')?.goal;
    return !g.framed && !g.shop && !g.box && !g.riding && !g.fight.fighter.down &&
      !g.fight.boss.holds && !(g.log.flag('shot') && !g.log.flag('bounty')) && story?.do !== 'scene' && story?.do !== 'fight';
  }
  private get eligible(): boolean { return this.local && this.quiet && !this.g.fight.fighting; }
  private get left(): number { return Math.max(0, (this.save.run?.until ?? this.g.save.seconds) - this.g.save.seconds); }
  private get mayVolunteer(): boolean { return this.save.last === undefined || this.g.save.seconds >= this.save.next; }
  private get mostThreatened(): Worker { return this.workers.reduce((a, b) => b.pressure > a.pressure ? b : a); }

  get state(): BlackoutState {
    const { last, run } = this.save, phase = run?.phase ?? 'idle';
    let target: Vec | null = null;
    let text: string | null = null;
    const workers = this.workers.length;
    if (this.eligible || (this.local && phase === 'defend')) {
      switch (phase) {
        case 'warning': target = this.feeder; text = 'Feeder blackout · Volunteer at the guard'; break;
        case 'choose': text = 'Choose the spare cable or defend both workers'; break;
        case 'cable': target = this.spool; text = 'Pick up the spare coil on Covered Road'; break;
        case 'carry': target = this.socket; text = 'Carry the spare coil to the food stalls'; break;
        case 'defend': {
          const threatened = this.mostThreatened;
          target = threatened.pressure ? threatened.post : this.crew;
          text = this.repair > 0 ? 'Both workers are reconnecting the flats' :
            this.left > WORK - CREW_LEAD ? 'Take position · Two workers moving to their posts' :
            threatened.pressure ? 'A worker is under attack · Drive off the Carp' : 'Protect both workers · Drive off the Carp';
          break;
        }
        case 'idle': if (last && gap(this.g.hero.pos, this.feeder) < 9) text = RESULTS[last];
      }
    }
    return {
      phase, seconds: this.left, last: last ?? null, paid: last === 'crew' || last === 'cable' ? PAY[last] : 0,
      workers, danger: this.workers.map((worker) => worker.pressure / WORKER_LIMIT),
      stallsOn: !run && (!last || last === 'cable'), flatsOn: !run && (!last || last === 'crew'), target, text,
    };
  }

  get people(): Passer[] {
    const { run, last, next } = this.save;
    const elapsed = this.g.save.seconds - (next - REPEAT);
    const phase = run?.phase;
    const guard: Passer = { person: { id: 'guard' }, pos: this.feeder, facing: face(this.feeder, this.crew), walking: false,
      sex: 0, age: 43, job: phase === 'warning' ? 'wave' : undefined };
    if (!run && (!last || elapsed > 3)) return [guard];
    return [guard, ...this.workers.map((worker, i): Passer => {
      const t = phase === 'defend' ? steps((WORK - this.left) / CREW_LEAD) : !run ? Math.max(0, this.crewDeparture - elapsed / 3) : 0;
      const walking = t > 0 && t < 1, facing = !run ? face(worker.post, worker.from) : face(worker.from, worker.post);
      return { person: { id: worker.id }, pos: blend(worker.from, worker.post, t), facing, walking, pace: walking ? gap(worker.from, worker.post) / CREW_LEAD : 0,
        sex: i, age: 30 + i * 14, job: walking ? 'carry' : worker.pressure > 0 ? 'duck' : phase === 'defend' ? 'point' : undefined };
    })];
  }

  offer(add: Offer): void {
    if (!this.eligible) return;
    switch (this.save.run?.phase) {
      case undefined:
        if (this.mayVolunteer) add(this.feeder, REACH, 'Volunteer for the feeder repair', () => this.volunteer());
        break;
      case 'warning':
        add(this.feeder, REACH, 'Volunteer for the feeder repair', () => this.volunteer());
        break;
      case 'choose':
        add(this.feeder, REACH, 'Run a spare cable to the stalls', () => this.work('cable'));
        add(this.crew, REACH + .5, 'Defend the two line workers', () => this.defend());
        break;
      case 'cable':
        add(this.spool, REACH, 'Pick up the spare cable', () => {
          this.save.run!.phase = 'carry';
          this.g.say('Carry the coil to the socket beside the cooking stalls', 5);
        });
        break;
      case 'carry':
        add(this.socket, REACH, 'Feed the cable into the stall socket', () => this.finish('cable'), { hold: .6 });
        break;
    }
  }

  tick(): void {
    const { run } = this.save, { g } = this;
    if (!run) {
      if (this.eligible && g.hero.grounded && g.save.seconds >= this.save.next) this.warn();
      else this.remark();
      return;
    }
    // A public warning can expire in the background. A volunteer who leaves the job closes it immediately.
    const defenseInterrupted = run.phase === 'defend' && (!this.quiet || g.fight.foes.some((f) => f.alive && f.awake && f.den !== DEN));
    if (run.phase !== 'warning' && (!this.local || g.riding || defenseInterrupted)) {
      this.finish(g.fight.fighter.down ? 'failed' : 'abandoned');
      return;
    }
    if (this.left <= 0 || (run.phase !== 'warning' && g.fight.fighter.down)) {
      this.finish('failed');
      return;
    }
    if (run.phase === 'defend') this.guardCrew();
    else if (run.phase === 'warning' && this.eligible && !g.speaking && !this.announced && gap(g.hero.pos, this.feeder) < 24) this.announce();
    else this.remark();
  }

  private warn(): void {
    this.save.run = { phase: 'warning', until: this.g.save.seconds + NOTICE };
    this.announced = false;
    this.g.startle(this.feeder, 3.2);
  }

  private announce(): void {
    this.announced = true;
    this.g.bark('guard.event', true);
  }

  private volunteer(): void {
    if (!this.save.run) this.warn();
    if (!this.announced) this.announce();
    this.work('choose');
  }

  private work(phase: 'choose' | 'cable' | 'defend'): void {
    this.save.run = { phase, until: this.g.save.seconds + WORK };
    const line = phase === 'choose' ? 'Run a spare cable from Covered Road, or join the line crew inside the gate' :
      phase === 'cable' ? 'Collect the spare coil on Covered Road' : 'Carp coming · Stay between them and the two workers';
    this.g.say(line, 5);
  }

  private defend(): void {
    this.repair = 0;
    this.awaitingRaiders = true;
    for (const worker of this.workers) worker.pressure = 0;
    this.work('defend');
  }

  private guardCrew(): void {
    const { fight, hero } = this.g;
    if (WORK - this.left < CREW_LEAD || fight.frozen) return;
    if (this.awaitingRaiders) {
      if (!this.workers.every(({ approach, post }) => fight.ready(approach) && fight.ready(post))) return;
      this.awaitingRaiders = false;
      for (const worker of this.workers) {
        const { approach, post } = worker;
        const f = worker.foe = fight.spawn('cleaver_boy', 1, approach, { facing: face(approach, post), den: DEN });
        f.race = { to: post, lead: 4 };
      }
      this.g.startle(this.crew, 3);
    }
    for (const worker of this.workers) {
      const f = worker.foe!;
      if (f.alive && !f.gone && gap(hero.pos, f.pos) < 2.7 && fight.nav.lineClear(f.pos, hero.pos)) f.wake();
      if (f.alive && !f.gone && !f.awake && gap(f.pos, worker.post) < 1.6) {
        worker.pressure += M.tick;
        if (worker.pressure >= WORKER_LIMIT) { this.finish('failed'); return; }
      } else worker.pressure = Math.max(0, worker.pressure - 2 * M.tick);
    }
    if (this.workers.every((w) => !w.foe?.alive) && (this.repair += M.tick) >= 2) this.finish('crew');
  }

  private remark(): void {
    const { g } = this, { last, run } = this.save;
    if (!this.eligible || g.speaking || (!run && !last)) return;
    for (const who of ['mei', 'seven'] as const) {
      const d = gap(g.hero.pos, g.folk.of(who).pos);
      const topic = run ? 'dark' : last === 'crew' ? 'crew' : last === 'cable' ? 'cable' : 'dark';
      if (d > 12) this.heard.delete(who);
      if (d > 4 || this.heard.get(who) === topic) continue;
      this.heard.set(who, topic);
      if (who === 'mei') g.bark(topic === 'crew' ? 'mei.light' : topic === 'cable' ? 'mei.rice' : 'mei.quiet');
      else g.bark(topic === 'crew' ? 'seven.light' : topic === 'cable' ? 'seven.alt' : 'seven.quiet');
      break;
    }
  }

  private finish(last: Outcome): void {
    const { g } = this;
    const volunteered = this.save.run && this.save.run.phase !== 'warning';
    this.crewDeparture = this.save.run?.phase === 'defend' ? steps((WORK - this.left) / CREW_LEAD) : 0;
    for (const worker of this.workers) {
      if (worker.foe?.alive) g.fight.remove(worker.foe);
      worker.foe = undefined;
      worker.pressure = 0;
    }
    this.repair = 0;
    this.save.run = undefined;
    this.save.last = last;
    this.save.next = g.save.seconds + REPEAT;
    this.heard.clear();
    if (last === 'cable' || last === 'crew') g.earn(PAY[last]);
    if ((this.local || (volunteered && last === 'abandoned')) && !g.framed && !g.shop && !g.box && !g.fight.fighter.down) {
      if (this.local && !g.fight.fighting) g.bark(last === 'cable' ? 'guard.cable' : last === 'crew' ? 'guard.crew' : 'guard.dark');
      g.say(RESULTS[last] + (last === 'cable' || last === 'crew' ? ' · ' + PAY[last] + ' coins' : ''), 6);
    }
  }
}
