import type { Vec } from '../core/hook';
import { angDiff } from '../core/rng';
import type { Way } from '../foes/nav';
import type { KindId } from '../foes/data';
import { VARIANTS, type VariantId } from '../foes/variants';
import type { Game } from '../game/game';
import { DISTRICTS, ORDER, world, type District } from '../ground/atlas';
import { vec } from '../ground/city';
import { M } from '../metrics';
import type { P3 } from '../places/build';
import type { Offer } from './chapter';
import type { ChapterLine } from './dialogue';
import { districtAt, districtOpen } from './connections';
import { placeWave } from './encounters';

interface Listing {
  id: string;
  district: District;
  title: string;
  description: string;
  route: string;
  minutes: number;
  coins: number;
  at: string | P3;
}

export type Contract = Listing & (
  { kind: 'clear' | 'hunt'; den: string; level: number; guards: KindId[]; variant?: VariantId } |
  { kind: 'recover'; item: string } |
  { kind: 'escort'; name: string; destination: string }
);

const role = (d: District, pin: string) => `${DISTRICTS[d].id}:${pin}`;
const boardRole = (d: District) => role(d, `${d}-board`);
const clear = (district: District, level: number, title: string, route: string, guards: KindId[]): Contract => {
  const den = `${district}-den-1`;
  return { id: `${district}-clear`, district, kind: 'clear', title, route, description: 'Clear every member of the camp and report back.',
    minutes: 3, coins: 18 + level * 4, at: role(district, den), den, level, guards };
};
const hunt = (district: District, level: number, variant: VariantId, route: string): Contract => {
  const den = `${district}-elite`, { name: title, kind } = VARIANTS[variant];
  return { id: `${district}-hunt`, district, kind: 'hunt', title, route, description: `Find ${title} at their post and report back.`,
    minutes: 4, coins: 22 + level * 4, at: role(district, den), den, level, guards: [kind], variant };
};
const recover = (district: District, level: number, item: string, at: string | P3, route: string): Contract => ({
  id: `${district}-recover`, district, kind: 'recover', title: `Recover the ${item}`, description: `Bring the ${item} back to the board.`,
  route, minutes: 3, coins: 12 + level * 4, at, item,
});
const escort = (district: District, level: number, name: string, at: string | P3, route: string): Contract => ({
  id: `${district}-escort`, district, kind: 'escort', title: `Walk with ${name}`, description: `Meet ${name} and walk back to the board together.`,
  route, minutes: 4, coins: 16 + level * 4, at: typeof at === 'string' ? role(district, at) : at, name, destination: boardRole(district),
});

const CONTRACTS: readonly Contract[] = [
  clear('square', 1, 'Clear the Underdeck', 'Take the Rim stair down from the edge of the Square.', ['cleaver_boy', 'cleaver_boy', 'toll_shooter']),
  hunt('square', 2, 'toll_collector', 'Follow Temple Court to the Lift Hall.'),
  recover('square', 1, 'tool bag', [-107, 7, -44.5], 'Climb the counterweight stairs and look at the turn in the Laundry Landing.'),
  escort('square', 1, 'Mrs. Lam', 'clock', 'Find her by the clock. Use the street through Temple Court to walk back through the Square.'),
  clear('station', 2, 'Clear the Freight Hall', 'Follow the parcel route through Tower Yard.', ['cleaver_boy', 'toll_shooter', 'rope_dart']),
  hunt('station', 2, 'rail_captain', 'Take the east service walk from Tower Yard to Signal Works.'),
  recover('station', 2, 'dispatch key', [74.1, 5, 43.8], 'Cross Tower Yard to the east side of the dispatch switch.'),
  escort('station', 2, 'Mrs. Lam', [69.8, 5, 44.25], 'Meet by dispatch and take the street to the ticket window.'),
  clear('market', 3, 'Clear the Car Deck', 'Take the lower way past the fish tanks to the Car Deck.', ['cleaver_boy', 'cleaver_boy', 'rope_dart']),
  hunt('market', 3, 'brass_butcher', 'Find the Cold Store along the west service lane.'),
  recover('market', 3, 'scale weights', role('market', 'scales'), 'Look by the hanging scales above the food deck.'),
  escort('market', 3, 'Mrs. Lam', 'scales', 'Meet by the kite scales and walk around the market to the gate hall.'),
  clear('steps', 4, 'Clear the Bridge House', 'Take the freight turn down to the Bridge House.', ['red_pole', 'cleaver_boy', 'toll_shooter']),
  hunt('steps', 4, 'stair_marshal', 'Follow the bottom bridge toward Tank Works.'),
  recover('steps', 4, 'freight tag', role('steps', 'chase-5'), 'Descend to the goods brake and check the landing.'),
  escort('steps', 4, 'Mrs. Lam', 'fei', 'Meet at the freight turn and use the stairs back to the head of the district.'),
  clear('ward', 5, 'Clear the Cut Flats', 'Take the Laundry Deck toward the Cut Flats.', ['visor_blade', 'visor_gunner', 'rope_dart']),
  hunt('ward', 5, 'masked_orderly', 'From the Water Gate follow the upper row to Coffin Homes.'),
  recover('ward', 5, 'pump handle', role('ward', 'battery'), 'Check the battery relay beside the theatre route.'),
  escort('ward', 5, 'Mrs. Lam', 'battery', 'Meet near the relay and walk back to the Water Gate.'),
  clear('vein', 6, 'Clear the Condensers', 'Follow the return line to the condenser floor.', ['visor_blade', 'visor_gunner', 'red_pole']),
  hunt('vein', 6, 'pressure_chief', 'Follow the low steam trunks to the Boiler Room.'),
  recover('vein', 6, 'valve wrench', role('vein', 'return-line'), 'Check the warm return line on the residential floor.'),
  escort('vein', 6, 'Mrs. Lam', 'return-line', 'Meet on the return line and walk past the gauges to the first wheel.'),
];
const BY_ID = new Map(CONTRACTS.map((c) => [c.id, c]));
const WAIT = 120;
const BOARD_REACH = 2.35;
const PACE = 3.6;
const LEASH = 17;
const distance = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const BOARD_VOICE = { station: 'pang', market: 'ho', steps: 'fei', ward: 'fong', vein: 'chow' } as const;
const boardLine = (district: District, action: Contract['kind'] | 'paid'): ChapterLine => district === 'square'
  ? `guard.${action}` : `${BOARD_VOICE[district]}.work-${action}`;

interface Active {
  id: string;
  phase: 'active' | 'return';
  escort?: Vec;
  tracked?: true;
}
export interface ContractSave { active?: Active; claimed: Record<string, number> }
export interface ContractTarget { contract: Contract; phase: Active['phase']; at: Vec; text: string }

const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' ? v as Record<string, unknown> : {};
const valid = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
export function readContracts(value: unknown, seconds: number): ContractSave {
  const raw = record(value), s: ContractSave = { claimed: {} };
  const claimed = record(raw.claimed);
  for (const { id } of CONTRACTS) {
    const when = claimed[id];
    if (valid(when) && when >= 0) s.claimed[id] = Math.min(seconds, when);
  }
  const a = record(raw.active), c = typeof a.id === 'string' ? BY_ID.get(a.id) : undefined;
  if (!c || (a.phase !== 'active' && a.phase !== 'return')) return s;
  s.active = { id: c.id, phase: a.phase };
  if (a.tracked === true) s.active.tracked = true;
  const { x, y, z } = record(a.escort);
  if (c.kind === 'escort' && valid(x) && valid(y) && valid(z) && Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 1000) {
    s.active.escort = { x, y, z };
  }
  return s;
}

export class Contracts {
  board: District | null = null;
  private readonly save: ContractSave;
  private readonly points = new Map<P3, Vec>();
  private path: Way[] = [];
  private replan = 0;
  private waiting = false;
  private toldWait = false;
  private armed = false;
  private facing = 0;
  private pace = 0;

  constructor(private readonly g: Game) {
    this.save = readContracts(g.save.contracts, g.save.seconds);
    g.save.contracts = this.save;
    const c = this.job, a = this.save.active;
    if (!c || !a) return;
    if (!this.open(c.district)) { this.abandon(); return; }
    if (c.kind === 'escort' && a.escort) {
      const origin = this.at(c.at);
      a.escort = distance(origin, a.escort) < 145 ? g.nav.nearest(a.escort, 1) ?? undefined : undefined;
    }
    if (a.phase === 'active' && this.combat(c)) this.prepare(c);
  }

  private get job(): Contract | undefined { return this.save.active && BY_ID.get(this.save.active.id); }
  get tracked(): boolean { return this.save.active?.tracked === true; }
  track(on: boolean): boolean {
    const active = this.save.active;
    if (!active) return false;
    if (on) active.tracked = true;
    else delete active.tracked;
    return true;
  }
  get current(): ContractTarget | null {
    const c = this.job, a = this.save.active;
    if (!c || !a) return null;
    if (a.phase === 'return') return { contract: c, phase: a.phase, at: this.boardAt(c.district), text: 'Return to the work board for payment' };
    let at = this.at(c.at), text = c.title;
    if (c.kind === 'hunt') at = this.g.fight.dens.of(c.den).find((f) => f.alive)?.pos ?? at;
    if (c.kind === 'escort') {
      at = a.escort && !this.waiting ? this.at(c.destination) : a.escort ?? at;
      text = this.waiting ? `Return to ${c.name} on the last safe street` : a.escort ? `Walk with ${c.name} to the board` : `Meet ${c.name}`;
    }
    return { contract: c, phase: a.phase, at, text };
  }

  get escort(): { person: { id: 'tenant' }; pos: Vec; facing: number; walking: boolean; pace: number } | null {
    const c = this.job, a = this.save.active;
    if (c?.kind !== 'escort' || !a || this.g.framed || (a.phase === 'return' && !a.escort)) return null;
    return { person: { id: 'tenant' }, pos: a.escort ?? this.at(c.at), facing: this.facing, walking: this.pace > 0, pace: this.pace };
  }

  boardAt(d: District): Vec { return this.g.at(boardRole(d)); }
  list(d: District): readonly Contract[] { return this.open(d) ? CONTRACTS.filter((c) => c.district === d) : []; }
  cooldown(id: string): number { return Math.max(0, (this.save.claimed[id] ?? -WAIT) + WAIT - this.g.save.seconds); }

  accept(id: string): boolean {
    const c = BY_ID.get(id);
    if (!c || this.save.active || !this.atBoard(c.district) || this.cooldown(id) > 0) return false;
    this.save.active = { id, phase: 'active' };
    this.resetEscort();
    if (this.combat(c)) this.prepare(c);
    this.leave();
    this.g.say(`${c.title} · ${c.route}`, 6);
    this.g.bark(boardLine(c.district, c.kind));
    return true;
  }

  claim(): boolean {
    const c = this.job;
    if (!c || this.save.active?.phase !== 'return' || !this.atBoard(c.district)) return false;
    this.save.claimed[c.id] = this.g.save.seconds;
    this.save.active = undefined;
    this.g.earn(c.coins);
    this.g.bark(boardLine(c.district, 'paid'));
    this.g.say(`Contract paid · ${c.coins} coins`);
    return true;
  }

  leave(): void { this.board = null; }
  abandon(): boolean {
    if (!this.save.active) return false;
    this.save.active = undefined;
    this.resetEscort();
    return true;
  }

  offer(add: Offer): void {
    const { g } = this, c = this.job, a = this.save.active;
    for (const d of ORDER) if (this.open(d)) add(this.boardAt(d), BOARD_REACH, 'Read the work board', () => { this.board = d; });
    if (!c || a?.phase !== 'active') return;
    switch (c.kind) {
      case 'recover': add(this.at(c.at), 1.55, `Pick up the ${c.item}`, () => this.finish()); break;
      case 'escort':
        if (!a.escort) add(this.at(c.at), 2.1, `Walk with ${c.name}`, () => {
          a.escort = { ...this.at(c.at) };
          g.bark('tenant.begin');
          g.say('Stay on the street so she can follow.');
        });
        break;
    }
  }

  tick(): void {
    const { g } = this, c = this.job, a = this.save.active;
    if (this.board && (g.fight.fighting || g.fight.fighter.down || g.framed || !this.atBoard(this.board))) this.leave();
    if (!c || a?.phase !== 'active') return;
    if (this.combat(c)) {
      const cleared = g.fight.dens.cleared(c.den);
      if (!cleared) this.armed = true;
      else if (this.armed) this.finish();
    }
    if (c.kind === 'escort' && a.escort) this.walk(c, a.escort);
  }

  private open(d: District): boolean { return districtOpen(d, this.g.log.save.flags); }
  private atBoard(d: District): boolean { return this.board === d && this.open(d) &&
    this.g.hero.grounded && !this.g.fight.fighting && !this.g.fight.fighter.down && !this.g.framed && distance(this.g.hero.pos, this.boardAt(d)) < BOARD_REACH + .2; }
  private at(p: Contract['at']): Vec {
    if (typeof p === 'string') return this.g.at(p);
    let q = this.points.get(p);
    if (!q) {
      const target = vec(world(p));
      q = this.g.nav.nearest(target, 1.45) ?? target;
      this.points.set(p, q);
    }
    return q;
  }

  private combat(c: Contract): c is Extract<Contract, { kind: 'clear' | 'hunt' }> { return c.kind === 'clear' || c.kind === 'hunt'; }
  private prepare(c: Extract<Contract, { kind: 'clear' | 'hunt' }>): void {
    const { g } = this, { dens } = g.fight;
    if (!dens.has(c.den)) dens.add({ ...placeWave(g, c.den, this.at(c.at), {
      name: c.title, level: c.level, variant: c.variant, guards: c.guards, width: 5, depth: 4,
    }), respawn: c.kind === 'hunt' ? 90 : 70 });
    dens.prepare(c.den);
    this.armed = !dens.cleared(c.den);
  }

  private walk(c: Extract<Contract, { kind: 'escort' }>, p: Vec): void {
    const { g } = this, h = g.hero.pos, dest = this.at(c.destination), off = distance(p, h);
    this.pace = 0;
    if (!g.fight.fighting && !g.fight.fighter.down && distance(p, dest) < 2.5 && distance(h, dest) < 4) {
      g.bark('tenant.near');
      this.finish();
      return;
    }
    const district = districtAt(h);
    if (g.framed || g.box || g.shop || g.riding || g.fight.fighting || g.fight.fighter.down ||
      off > LEASH || (district && district !== c.district)) {
      this.path = [];
      this.replan = 0;
      this.waiting = true;
      if (!this.toldWait && !g.framed && !g.fight.fighter.down) { this.toldWait = true; g.bark('tenant.dark'); }
      return;
    }
    if (off < 2.9 && distance(h, dest) >= 4) { this.path = []; this.waiting = false; this.replan = 0; return; }
    if (g.hero.grounded && g.time >= this.replan) {
      this.replan = g.time + .55;
      const target = distance(h, dest) < 4 ? dest : h;
      const path = g.nav.path(p, target, 3600);
      this.path = path && !path.some((w) => w.drop) ? path : [];
      this.waiting = !this.path.length;
    }
    const q = this.path[0];
    if (!q) return;
    const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
    if (d < .14) { this.path.shift(); return; }
    const step = Math.min(d, (PACE + Math.min(2.6, Math.max(0, off - 5) * .25)) * M.tick);
    const x = p.x + dx / d * step, z = p.z + dz / d * step;
    const floor = g.nav.nearest({ x, y: p.y + (q.y - p.y) * step / d, z }, .8);
    if (!floor || Math.abs(floor.y - p.y) > .53) { this.path = []; return; }
    this.facing += angDiff(this.facing, Math.atan2(dx, dz)) * .28;
    this.pace = step / M.tick;
    Object.assign(p, { x, y: floor.y, z });
  }

  private finish(): void {
    const a = this.save.active;
    if (!a || a.phase === 'return') return;
    a.phase = 'return';
    this.resetEscort();
    this.g.say('Contract complete · Return to the work board for payment.', 5);
  }

  private resetEscort(): void {
    this.path = [];
    this.replan = this.pace = 0;
    this.toldWait = this.waiting = false;
  }
}
