// A detour is a walking instruction. The quest log, encounters and the train
// continue to use their own destination while the player follows a map pin.
import type { Vec } from '../core/hook';
import type { Game, Target } from '../game/game';
import { Ways } from '../game/way';
import { DISTRICTS, ORDER, SQUARE_Y, floorNear, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import { PLATFORMS } from '../ground/stack-rail';
import { CHALLENGES } from './challenges';
import { districtAt, lockReason, type ConnectionDoor } from './connections';
import { RECEIVERS } from './receiver';
import { VENDORS, districtShops } from './vendors';
import type { ContractTarget } from './contracts';

export type SiteKind = 'street' | 'shop' | 'board' | 'radio' | 'trial' | 'rail' | 'crossing' | 'locked' | 'work';
export type Site = { kind: SiteKind; name: string; at: Vec; district: District; detail?: string };
export interface Detour { site: Site; at: Vec; ways: Ways; target: Target; time: number }
export type Preview = { path: Detour; reason?: never } | { reason: string; path?: never };
type WorkRoute = { target: Target; walk: readonly Vec[]; reason?: never } | { target: null; reason: string };
type WorkPlan = { key: string; at: Vec; from: Vec; time: number; ways: Ways; route: WorkRoute };
const distance = (a: Vec, b: Vec) => Math.hypot(a.x-b.x, a.y-b.y, a.z-b.z);

// Numbers on street signs are heights relative to the Square, never the physics origin.
export const SECTIONS = [
  { name: 'Kite scaffold', low: 18, top: 80 },
  { name: 'Roofs', low: 9, top: 16 },
  { name: 'Galleries', low: 3, top: 7 },
  { name: 'Street', low: -3, top: 0 },
  { name: 'Service decks', low: -16, top: -4 },
  { name: 'Water Gate', low: -25, top: -20 },
  { name: 'Ward', low: -34, top: -29 },
  { name: 'Pipe galleries', low: -48, top: -35 },
  { name: 'Dry channel', low: -Infinity, top: -54 },
];
export const section = (y: number) => SECTIONS.findIndex(s => y >= SQUARE_Y + s.low - .1);
export const elevation = (y: number) => {
  const m = Math.round(y - SQUARE_Y);
  return (m > 0 ? '+' : '') + m + ' m';
};
export function changes(walk: readonly Vec[]) {
  const out: { at: Vec; from: number; to: number; name: string }[] = [];
  let from = walk.length ? section(walk[0].y) : -1;
  for (let i = 1; i < walk.length; i++) {
    const to = section(walk[i].y);
    if (from === to) continue;
    const at = walk[i-1];
    out.push({ at, from, to, name: floorNear(at)?.name ?? SECTIONS[to].name });
    from = to;
  }
  return out;
}

// The baked mesh includes the passage behind a shut gate. A straight segment
// can straddle it without placing a single corner inside the closed district.
function crosses(a: Vec, b: Vec, gate: ConnectionDoor): boolean {
  const { axis, bounds } = gate, side = axis === 'x' ? 'z' : 'x';
  const d = b[axis] - a[axis];
  if (Math.abs(d) < 1e-5) return false;
  const f = (bounds[axis] - a[axis]) / d;
  if (f < 0 || f > 1) return false;
  const height = a.y + f*(b.y-a.y);
  return Math.abs(height-bounds.y) < bounds.hy+.1 &&
    Math.abs(a[side]+f*(b[side]-a[side])-bounds[side]) <= (side === 'x' ? bounds.hx : bounds.hz);
}
export function blocked(path: readonly Vec[], doors: readonly ConnectionDoor[]) {
  return doors.find(gate => path.some((b,i) => i && crosses(path[i-1], b, gate)));
}

export class Directions {
  private pin: Detour | null = null;
  private workPlan: WorkPlan | null = null;
  constructor(private g: Game) {}
  get active(): Detour | null { return this.pin; }
  private get aboard(): boolean { return this.g.riding || !!this.g.chapter?.trolley.riding; }
  private get exclusive(): boolean { return !!this.g.log.tracked()?.quest.alone; }
  get pinReason(): string | null {
    if (!this.pin) return null;
    if (this.exclusive) return 'Pinned walk resumes after the evacuation.';
    return this.aboard ? 'Pinned walk resumes when you step off.' : null;
  }
  get guiding(): Detour | null { return this.pinReason ? null : this.pin; }
  follow(path: Detour | null) { this.pin = path; }
  get work(): ContractTarget | null {
    const contracts = this.g.chapter?.contracts;
    return contracts?.tracked && !this.exclusive ? contracts.current : null;
  }
  get workReason(): string | null {
    const job = this.work;
    return job ? this.walkToWork(job).reason ?? null : null;
  }
  // State is sampled only when the chart opens. A seller who has left the
  // counter and a race that hasn't opened yet must be absent on the chart.
  sites(): Site[] {
    const {chapter: c, connections: links} = this.g;
    if (!c || !links) return [];
    const out: Site[] = [];
    for (const district of ORDER) {
      if (!links.isOpen(district)) continue;
      out.push({ kind:'board', name:'Work board', district, at:c.contracts.boardAt(district) });
      const start = c.challenges.start(district);
      if (start) out.push({kind:'trial', name:CHALLENGES[district].name, district, at:start.timed});
      const rail = PLATFORMS.find(p => p.district === district);
      if (rail) out.push({kind:'rail', name:'Train platform', district, at:vec(rail.wait),
        detail:links.isOpen('station') ? 'Wait by the stripe.' : 'Service suspended.'});
    }
    for (const r of RECEIVERS) if (links.isOpen(r.district) && !c.signals.has(r))
      out.push({kind:'radio', name:r.place+' radio', at:r.at, district:r.district});
    for (const {id,name,at} of districtShops(this.g)) out.push({kind:'shop',name,at,district:VENDORS[id].district});
    const job = c.contracts.current;
    if (job) out.push({kind:'work', name:job.text, at:job.at, district:districtAt(job.at) ?? job.contract.district});
    for (const gate of links.doors) {
      if (gate.id === 'square:platform') continue;
      for (const district of [gate.from, gate.to]) {
        if (!links.isOpen(district)) continue;
        const other = district === gate.from ? gate.to : gate.from;
        const isOpen = links.isOpen(other);
        // Adjacent strips of one bridge can span several baked floors.
        if (out.some(s => s.district === district && s.name === DISTRICTS[other].name && distance(s.at,gate.at)<8)) continue;
        out.push({kind:isOpen?'crossing':'locked', district, name:DISTRICTS[other].name, at:gate.at,
          detail:isOpen ? floorNear(gate.at)?.name : gate.reason});
      }
    }
    return out;
  }

  preview(site: Site): Preview {
    const {hero, nav, connections} = this.g;
    if (site.kind === 'locked') return {reason:site.detail!};
    if (site.district !== 'square' && !connections?.isOpen(site.district)) return {reason:lockReason(site.district)};
    if (this.exclusive) return {reason:'Finish the evacuation to plot a detour.'};
    if (this.aboard || !hero.grounded) return {reason:'Step onto solid ground to plot a walk.'};
    const at = nav.nearest(site.at, 2.5);
    if (!at || !connections?.allows(at)) return {reason:'Choose a spot on an open street.'};
    if (distance(at, hero.pos) < 2.3) return {reason:'You’re here.'};
    const ways = new Ways();
    const target = this.aim(at, ways);
    const line = ways.line(hero.pos,nav);
    if (!line?.length) return {reason:'No walking route from here.'};
    const door = blocked(line,connections.closed);
    if (door) return {reason:door.reason};
    return {path:{site, at, ways, target, time:this.g.time}};
  }
  private aim(at: Vec, ways: Ways): Target {
    const {hero,nav} = this.g, h = hero.pos, step = ways.to(h,at,nav);
    return {at, go:this.g.inSight(h,step.at), left:step.left, dist:distance(h,at), up:step.stairs ? at.y-h.y : 0};
  }
  private walkToWork(job: ContractTarget): WorkRoute {
    const {hero, nav, connections, rides, time} = this.g;
    const h = hero.pos;
    if (rides.carrying?.spec.kind === 'rail') return {target: null, reason: 'Step off the train to continue the contract.'};
    if (!connections || this.aboard || !hero.grounded) return {target: null, reason: 'Step onto solid ground to continue the contract.'};
    const district = districtAt(job.at) ?? job.contract.district;
    if (district !== 'square' && !connections.isOpen(district)) return {target: null, reason: lockReason(district)};
    const gates = connections.closed;
    const key = [job.contract.id, job.phase, job.text, ...gates.map(gate => gate.id)].join('/');
    const old = this.workPlan?.key === key ? this.workPlan : null;
    if (old && time - old.time < .25 && distance(h, old.from) < 2 && distance(job.at, old.at) < 1) return old.route;

    const ways = old?.ways ?? new Ways(), at = nav.nearest(job.at, 2.5);
    let route: WorkRoute = {target: null, reason: 'No walking route to this contract objective.'};
    if (at && connections.allows(at)) {
      const target = this.aim(at, ways), walk = ways.line(h, nav);
      if (walk?.length) {
        const gate = blocked(walk, gates), shut = walk.find(p => !connections.allows(p));
        const beyond = shut && districtAt(shut);
        const reason = gate?.reason ?? (beyond && beyond !== 'square' ? lockReason(beyond) : null);
        route = reason ? {target: null, reason} : {target, walk};
      }
    }
    this.workPlan = {key, at: {...job.at}, from: {...h}, time, ways, route};
    return route;
  }
  tick() {
    const p = this.guiding, {hero} = this.g;
    if (!p || !hero.grounded) return;
    if (distance(hero.pos, p.at) < 2.3) {
      this.pin = null;
      this.g.say('Arrived · '+p.site.name, 2.3);
    } else if (this.g.time - p.time >= .25) {
      p.time = this.g.time;
      p.target = this.aim(p.at,p.ways);
    }
  }
  get words() {
    if (this.pinReason) return this.g.words;
    return this.pin?.site.name ?? this.work?.text ?? this.g.words;
  }
  target() {
    const p = this.guiding;
    if (p) return p.target;
    if (this.pinReason) return this.g.target();
    const job = this.work;
    return job ? this.walkToWork(job).target : this.g.target();
  }
  route(): ReturnType<Game['route']> {
    const p = this.guiding;
    if (p) return { at:p.at, walk:p.ways.line(this.g.hero.pos,this.g.nav) ?? [], ride:null };
    if (this.pinReason) return this.g.route();
    const job = this.work;
    if (!job) return this.g.route();
    const route = this.walkToWork(job);
    return route.target ? {at: route.target.at, walk: route.walk, ride: null} : null;
  }
}
