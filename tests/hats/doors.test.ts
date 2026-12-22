// Row K17: in a street fight a door with a cut hat opens for him, nobody comes after him, and he is let out somewhere useful.
import { beforeAll, describe, expect, it } from 'vitest';
import { Mover } from '../../src/actors/mover';
import { Fight } from '../../src/combat/fight';
import { Physics } from '../../src/core/physics';
import { Place } from '../../src/core/place';
import { send } from '../../src/foes/kinds';
import { GridNav } from '../../src/foes/nav';
import { HatDoors, N, SAYS, type DoorOptions, type DoorTold } from '../../src/hats/doors';
import { M } from '../../src/metrics';
import { BLOCKS, BOX, DOORS, FOES, LEAVES, ROOF, START } from '../../pages/hats/street';
import { Hand } from '../../src/combat/bot';

const [BARBER, STAIR] = DOORS;
class Brawl {
  readonly told: (DoorTold & { t: number })[] = []; readonly hand = new Hand(); readonly doors: HatDoors; hurt = 0; t = 0;
  constructor(readonly fight: Fight, o: DoorOptions = {}) { this.doors = new HatDoors(fight, DOORS, o).on((e) => this.told.push({ ...e, t: this.t })); fight.on((e) => { if (e.type === 'hurt') this.hurt += e.amount; }); }
  static async open(o: DoorOptions = {}, foes = FOES): Promise<Brawl> {
    const phys = await Physics.create(), place = new Place(phys, { solids: BLOCKS.map((b) => ({ ...b, tone: 'wall' as const })), anchors: [], updrafts: [], labels: [], spawn: START }), hero = new Mover(place, START);
    const b = new Brawl(new Fight({ place, hero, level: 6, seed: 3, nav: new GridNav(phys, BOX) }), o); for (const f of foes) send(b.fight, f.kind, 6, f.at, { facing: f.facing }).wake(); b.run(0.1); return b;
  }
  get hero() { return this.fight.hero; }
  /** he walks that way (world), the look stays north */
  run(secs: number, to: { x: number; z: number } | null = null, stop?: () => boolean): boolean {
    for (let i = Math.round(secs / M.tick); i > 0; i--) { this.t += M.tick; this.hand.now += M.tick; const go = this.doors.holds ? null : to; this.hand.move = go ? { x: go.x, y: -go.z } : { x: 0, y: 0 }; this.doors.tick(M.tick, go); this.fight.tick(this.hand, { yaw: 0, pitch: 0 }); if (stop?.()) return true; }
    return false;
  }
  /** he stands before that door, and goes in by it */
  into(d: typeof BARBER): void { this.hero.teleport({ x: d.at.x, y: d.at.y, z: d.at.z + Math.cos(d.out) * 0.8 }); this.run(1, { x: 0, z: -Math.cos(d.out) }, () => this.doors.holds); }
  has(type: DoorTold['type']) { return this.told.find((e) => e.type === type); }
}

describe('a door with a cut hat', () => {
  it('opens for him in a fight, shuts after him, gives him something hot and lets him out behind the shields', async () => {
    const b = await Brawl.open(); b.fight.fighter.hp = b.fight.fighter.maxHp * 0.5; b.into(BARBER); expect(b.doors.holds).toBe(true); const at = b.told.at(-1)!.t, hp = b.fight.fighter.hp;
    b.run(6, null, () => !b.doors.holds); expect(b.has('out')).toMatchObject({ door: 'barber', by: 'barber back' }); expect(b.t - at).toBeLessThan(N.rests + N.waits + 0.1);
    expect(b.fight.fighter.hp).toBeCloseTo(hp + b.fight.fighter.maxHp * N.heals, 3); expect(b.hero.pos.x).toBeCloseTo(11, 1);
    // both shields have their backs to him, and he is the first to strike
    const shields = b.fight.foes.filter((f) => (f.kind.id as string) === 'shield'); expect(shields).toHaveLength(2); for (const f of shields) expect(Math.sin(f.facing), `looks at ${f.facing}`).toBeLessThan(0); expect((b.has('out') as { behind: number }).behind).toBeGreaterThanOrEqual(2);
  });
  it('or a floor up, on the marksman\'s roof', async () => {
    const b = await Brawl.open(); b.into(STAIR); b.run(6, null, () => !b.doors.holds); expect(b.hero.pos.y).toBeCloseTo(ROOF, 1); b.run(0.5); expect(b.hero.grounded).toBe(true); expect(b.hero.pos.y).toBeCloseTo(ROOF, 1);
    const far = b.fight.foes.find((f) => (f.kind.id as string) === 'marksman')!; expect(Math.hypot(far.pos.x - b.hero.pos.x, far.pos.z - b.hero.pos.z)).toBeLessThan(12);
  });
  it('nobody comes in after him and nothing hits him in there, however many of them stand at it', async () => {
    const b = await Brawl.open({}, [...FOES, ...[-1, 0, 1].map((i) => ({ kind: 'baton' as const, at: { x: -6 + i, y: 0, z: 2.6 }, facing: Math.PI }))]); b.into(BARBER); expect(b.doors.holds).toBe(true); b.hurt = 0;
    b.run(8, null, () => { if (b.doors.holds) for (const f of b.fight.foes) expect(f.pos.z, f.kind.id).toBeGreaterThan(0); return !b.doors.holds; }); expect(b.hurt).toBe(0); expect(b.has('out')).toBeTruthy();
    // without what holds them off he is hit: the same crowd, and he stands before the door
    const c = await Brawl.open({ cut: () => false }, [...FOES, ...[-1, 0, 1].map((i) => ({ kind: 'baton' as const, at: { x: -6 + i, y: 0, z: 2.6 }, facing: Math.PI }))]); c.into(BARBER); expect(c.doors.holds).toBe(false); c.run(6); expect(c.hurt).toBeGreaterThan(0);
  });
  it('gives him a moment when he is out, and it is over when he strikes', async () => {
    const b = await Brawl.open(); b.into(BARBER); b.run(6, null, () => !b.doors.holds); expect(b.fight.shield).toBe(true); b.run(N.safe + 0.05); expect(b.fight.shield).toBe(false);
    const c = await Brawl.open(); c.into(BARBER); c.run(6, null, () => !c.doors.holds); c.hand.press('attack'); c.run(0.1); c.hand.release('attack'); expect(c.fight.shield).toBe(false);
    // and a scene that holds the shield itself keeps it
    const d = await Brawl.open(); d.fight.shield = true; d.into(BARBER); d.run(6, null, () => !d.doors.holds); d.run(2); expect(d.fight.shield).toBe(true);
  });
  it('is no good twice in one fight, says so, and is good again after it', async () => {
    const b = await Brawl.open(); b.into(BARBER); b.run(6, null, () => !b.doors.holds); b.run(1.5); b.into(BARBER); expect(b.doors.holds).toBe(false); expect(b.has('spent')).toBeTruthy(); expect(b.doors.line?.text).toBe(SAYS.find((s) => s.on === 'spent')!.text);
    for (const f of [...b.fight.foes]) b.fight.remove(f); b.run(N.again + 0.2); send(b.fight, 'baton', 6, { x: 0, y: 0, z: 5 }).wake(); b.into(BARBER); expect(b.doors.holds).toBe(true);
  });
  it('stays shut without a fight, without a hat, and for one who only runs along the wall', async () => {
    const b = await Brawl.open({}, []); b.into(BARBER); expect(b.doors.holds).toBe(false); expect(b.doors.open('barber')).toBe(0);
    const c = await Brawl.open({ cut: (id) => id !== 'barber' }); c.into(BARBER); expect(c.doors.holds).toBe(false); c.into(STAIR); expect(c.doors.holds).toBe(true);
    const d = await Brawl.open(); d.hero.teleport({ x: -9, y: 0, z: 0.6 }); d.run(1.2, { x: 1, z: 0 }); expect(d.hero.pos.x).toBeGreaterThan(-5); expect(d.has('in')).toBeUndefined();
    // guards who are after him are reason enough
    const e = await Brawl.open({ danger: () => true }, []); e.into(BARBER); expect(e.doors.holds).toBe(true);
  });
  it('shows itself before he needs it: a hand wide open and a call, once', async () => {
    const b = await Brawl.open(); b.hero.teleport({ x: -6, y: 0, z: 5 }); b.run(0.4); expect(b.doors.open('barber')).toBeCloseTo(0.22, 2); expect(b.told.filter((e) => e.type === 'call')).toHaveLength(1); expect(SAYS.filter((s) => s.on === 'call').map((s) => s.text)).toContain(b.doors.line?.text); b.run(2); expect(b.told.filter((e) => e.type === 'call' && e.door === 'barber')).toHaveLength(1);
  });
  it('lets nobody out into a foe: it waits, takes the other way if there is one, and never keeps him for ever', async () => {
    const two = { ...BARBER, to: [BARBER.to[0], STAIR.to[0]] }, on = { x: 11, y: 0, z: 1.6 }, foe = (pos: typeof on, facing: number) => ({ pos, facing, alive: true, awake: true, gape: () => {} });
    const hero = { pos: { ...BARBER.at }, facing: 0, grounded: true, teleport(p: typeof on) { Object.assign(hero.pos, p); } }, fray = { hero, fighter: { hp: 1, maxHp: 1, alive: true, act: null }, foes: [foe(on, 0)], fighting: true, shield: false };
    expect(new HatDoors(fray, [two]).outlet(two).to.id).toBe('roof'); expect(new HatDoors({ ...fray, foes: [] }, [two]).outlet(two).to.id).toBe('barber back');
    const only = new HatDoors(fray, [BARBER]); for (let t = 0; t < 0.3; t += M.tick) only.tick(M.tick, { x: 0, z: -1 }); expect(only.holds).toBe(true); let held = 0; while (only.holds && held < 20) { only.tick(M.tick, null); held += M.tick; } expect(held).toBeGreaterThan(N.rests + N.waits - 0.4); expect(held).toBeLessThan(N.rests + N.waits + 0.1);
  });
});

describe('the street they are tried on', () => {
  let b: Brawl; beforeAll(async () => { b = await Brawl.open(); });
  it('has ground before every door, room behind those with a hat, and a leaf for each', () => {
    for (const d of DOORS) for (const o of [d, ...d.to]) { b.hero.teleport(o.at); b.run(0.3); expect(Math.hypot(b.hero.pos.x - o.at.x, b.hero.pos.y - o.at.y, b.hero.pos.z - o.at.z), o.id).toBeLessThan(0.6); expect(LEAVES.some((l) => l.id === o.id)).toBe(true); }
    for (const d of DOORS) { b.hero.teleport(d.room); b.run(0.3); expect(Math.hypot(b.hero.pos.x - d.room.x, b.hero.pos.z - d.room.z), d.id).toBeLessThan(0.1); expect(b.hero.grounded).toBe(true); }
  });
});
