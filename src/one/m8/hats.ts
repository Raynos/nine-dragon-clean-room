// Mission 8, step 4, "hats" (missions/m06-m10.md): one minute in a street full of people who loved Kang. Two shields lock edges and fill the
// street, a marksman lies on a roof and holds all of it under his line, two men with batons come round the shields. Two doors have a cut hat
// on them, and each undoes one of the two: through the barber's to behind the shields, up a stair to the marksman. Somebody waits behind each
// and shuts it after him. Rules and places only; how street, doors and people look is the mission's.
import type { Beat, Mark } from '../../../pages/one/types';
import type { Fight } from '../../combat/fight';
import type { Vec } from '../../core/hook';
import { fieldOf, type Perch } from '../../foes/field';
import type { Foe } from '../../foes/foe';
import { Party } from '../m4/fights';
import { GridNav, type Nav, type Way } from '../../foes/nav';
import { nearestOf, stillMen, type Waits } from '../../zone/stories/beats';

export type Guard = 'shield' | 'baton' | 'marksman';
export interface Door { id: 'barber' | 'stair'; word: string; /** before it, in the street */ at: Vec; /** where it lets him out */ out: Mark; /** and back the same way, from there. Left out: it is shut for good */ back?: Mark }
export interface Ground { start: Mark; shields: readonly [Mark, Mark]; batons: readonly [Mark, Mark]; rifle: Mark; /** the street below his roof's edge */ foot: Vec; doors: readonly Door[]; /** where one who has had enough walks to */ exits: readonly Vec[] }
const at = (x: number, y: number, z: number, facing: number): Mark => ({ at: { x, y, z }, facing });
/** A plain street to play it in: z 0 to -30, 9 m from wall to wall, the roof on the right side from z -20 on, 6 m up. `y`: the street */
export const plain = (y = 0): Ground => ({
  start: at(0, y, 0, Math.PI), shields: [at(-0.55, y, -13, 0), at(0.55, y, -13, 0)], batons: [at(-2.8, y, -18, 0), at(2.8, y, -18, 0)], rifle: at(5.2, y + 6, -27, -0.2), foot: { x: 3.7, y, z: -27 },
  doors: [{ id: 'barber', word: 'Go through the barber’s', at: { x: -3.9, y, z: -5 }, out: at(-3.6, y, -19, Math.PI / 4) }, { id: 'stair', word: 'Go up the stair', at: { x: 3.9, y, z: -7 }, out: at(6.6, y + 6, -22.4, -2.8), back: at(3.6, y, -7, -Math.PI / 2) }],
  exits: [{ x: 0, y, z: -29 }],
});
/** the same from a place's own marks: `hats`, `hats-shield-1`, `-2`, `hats-baton-1`, `-2`, `hats-rifle`, `hats-foot`, `hats-barber`, `-barber-out`, `hats-stair`, `-stair-out`, `hats-exit`. Null: one of them is missing */
export function groundOf(marks: Readonly<Record<string, Mark>>): Ground | null {
  const names = ['hats', 'hats-shield-1', 'hats-shield-2', 'hats-baton-1', 'hats-baton-2', 'hats-rifle', 'hats-foot', 'hats-barber', 'hats-barber-out', 'hats-stair', 'hats-stair-out', 'hats-exit'], m = names.map((n) => marks[n]); if (m.some((x) => !x)) return null;
  const [start, s1, s2, b1, b2, rifle, foot, barber, barberOut, stair, stairOut, exit] = m, [d1, d2] = plain().doors;
  return { start, shields: [s1, s2], batons: [b1, b2], rifle, foot: foot.at, doors: [{ ...d1, at: barber.at, out: barberOut }, { ...d2, at: stair.at, out: stairOut, back: { at: stair.at, facing: stair.facing } }], exits: [exit.at] };
}

/** s after the start when each of them comes. The batons leave him time for the shields, the roof and the two doors: they come so long after the
 *  start, or `soon` after both shields are out. How near he has to be to a door (m) */
export const COMES = { shields: 0, rifle: 2.5, batons: [18, 27], soon: 1.5 } as const, NEAR = 1.7;
export const LEVEL = 8, ALL = 5;

export interface Sends { fight: Fight; sends(kind: Guard, at: Mark): Foe; puts(to: Mark): void; /** he went through that door: the mission's to show, and to shut */ through?(door: Door, back: boolean): void }
export class Street {
  readonly men: Foe[] = []; private t = 0; private n = 0; /** s since the last shield is out */ private free = 0; private readonly used = new Set<Door>(); private readonly perch: Perch;
  constructor(private readonly o: Sends, readonly ground: Ground) {
    const field = fieldOf(o.fight); this.perch = { at: { ...ground.rifle.at }, foot: { ...ground.foot } }; field.perches.push(this.perch); field.exits.push(...ground.exits);
  }
  private static out(f: Foe): boolean { return !f.alive || f.gone || f.yielded; }
  /** all have come, and none is left */
  get over(): boolean { return this.n === 4 && this.men.every((f) => Street.out(f)); }
  /** how many of them are still to be beaten, those who have not come yet as well */
  get left(): number { return ALL - this.men.filter((f) => Street.out(f)).length; }
  /** the door he stands at, from the street or from its other side */
  door(): { door: Door; back: boolean } | null {
    const h = this.o.fight.hero.pos, by = (p: Vec): boolean => Math.hypot(p.x - h.x, p.z - h.z) < NEAR && Math.abs(p.y - h.y) < 1.5;
    for (const door of this.ground.doors) { if (!this.used.has(door) && by(door.at)) return { door, back: false }; if (door.back && this.used.has(door) && by(door.out.at)) return { door, back: true }; }
    return null;
  }
  /** Through it. Whoever was about to strike at him strikes at a shut door */
  goes({ door, back }: { door: Door; back: boolean }): void {
    if (back) this.used.delete(door); else this.used.add(door);
    for (const f of this.men) if (f.act && !f.act.tell.struck && f.kind.id !== ('marksman' as string)) f.hold(0.6);
    this.o.puts(back ? door.back! : door.out); this.o.through?.(door, back);
  }
  tick(dt: number): void {
    const { o, ground: g } = this; this.t += dt; const sends = (kind: Guard, m: Mark): void => { this.men.push(o.sends(kind, m)); };
    if (this.n === 0 && this.t >= COMES.shields) { this.n = 1; for (const m of g.shields) sends('shield', m); }
    if (this.n === 1 && this.t >= COMES.rifle) { this.n = 2; sends('marksman', g.rifle); }
    this.free = this.n >= 2 && this.men.every((f) => f.kind.id !== ('shield' as string) || Street.out(f)) ? this.free + dt : 0;
    if (this.n === 2 && (this.t >= COMES.batons[0] || this.free > COMES.soon)) { this.n = 3; sends('baton', g.batons[0]); }
    if (this.n === 3 && (this.t >= COMES.batons[1] || this.free > COMES.soon * 2)) { this.n = 4; sends('baton', g.batons[1]); }
  }
  end(): void { const field = fieldOf(this.o.fight), i = field.perches.indexOf(this.perch); if (i >= 0) field.perches.splice(i, 1); for (const e of this.ground.exits) { const k = field.exits.indexOf(e); if (k >= 0) field.exits.splice(k, 1); } }
}

/** The marksman's ways: his loft, where no way on foot leads, and so the city's floors know nothing of it; and down in the street the city's own. (Without the loft he had no floor under him, and was
 *  taken for lost in the moment he came: nobody ever met him) */
export class Lofty implements Nav {
  private readonly loft: GridNav; private readonly split: number;
  constructor(fight: Fight, private readonly street: Nav, { x, y, z }: Vec) { this.split = y - 1.5; this.loft = new GridNav(fight.phys, { min: { x: x - 3, y: y - 1, z: z - 3 }, max: { x: x + 3, y: y + 2.4, z: z + 3 } }); }
  private of(p: Vec): Nav { return p.y > this.split ? this.loft : this.street; }
  nearest(p: Vec, r?: number): Vec | null { return this.of(p).nearest(p, r); }
  path(from: Vec, to: Vec, most?: number): Way[] | null { const nav = this.of(from); return nav === this.of(to) ? nav.path(from, to, most) : null; }
  lineClear(from: Vec, to: Vec): boolean { const nav = this.of(from); return nav === this.of(to) && nav.lineClear(from, to); }
}

/** The fight as a beat. The officer shouts, the noodle man answers him, and when the last guard has gone the place shows the helmet: show('hats helmet', 'lies') */
export const hats: Beat = ({ game }) => {
  const ground = groundOf(game.marks) ?? plain(game.marks.hats?.at.y ?? 0), party = new Party(game); let t = 0, /** s since the last of them has had enough: one sees him with his hands up before it goes on */ after = 0, hush: (() => void) | null = null, said = 0; game.put(ground.start);
  const street = new Street({ fight: game.fight, sends: (kind, m) => party.comes(kind, m.at, m.facing, undefined, kind === 'marksman' && !game.fight.nav.nearest(m.at, 1) ? new Lofty(game.fight, game.fight.nav, m.at) : undefined), puts: (m) => { game.put(m); }, through: () => { game.sound('door'); } }, ground);
  /* (up to the marksman leads the stair behind the second door, and no other way) */ const next = nearestOf(() => party.up, () => game.hero.pos), high = (): boolean => street.left === 1 && party.up.some((f) => f.pos.y > game.hero.pos.y + 3);
  return {
    hands: 'all', get still() { return stillMen(street.left, ALL, 'Beat the guards in the street', high() ? 'Beat the marksman up in the loft' : 'Beat the last guard in the street'); }, get to() { return high() ? ground.doors[1]!.at : next(); },
    use: () => { const d = street.door(); return d && { at: d.back ? d.door.out.at : d.door.at, word: d.back ? 'Go down again' : d.door.word, press: () => { street.goes(d); } }; },
    tick(dt) {
      t += dt; if (said === 0 && t > 0.6) { said = 1; hush = game.says('m8/hats.offence'); } if (said === 1 && t > 4.2) { said = 2; hush?.(); hush = game.says('m8/hats.funeral'); }
      street.tick(dt); party.tick(dt); if (game.fight.fighter.down) return 'lost'; if (!street.over || (after += dt) < 1.5) return 'on'; game.show('hats helmet', 'lies'); return 'done';
    },
    stop() { hush?.(); street.end(); party.clear(); },
  } as Waits;
};
