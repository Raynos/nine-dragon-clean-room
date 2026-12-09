// False rescues (break-it round three): the real Courier, driven by the real Unstuck, pushing into a wall while
// a jump is pressed during a dodge or a swing, or making one real jump under a rock that leans over the wall.
// None is a trap: 0 rescues in 6 s, and the Courier still walks away.
import { describe, expect, it } from 'vitest';
import { Physics } from '../src/core/physics';
import { Unstuck } from '../src/core/unstuck';
import { Player } from '../src/actors/player';
import type { BoxCol } from '../src/world/ctx';

const DT = 1 / 60;
const noop: any = new Proxy(function () {}, { get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : noop), apply: () => noop });
/** the Input the Player reads: presses buffered, as in the game */
class In {
  move = { x: 0, y: 0 }; blocked = false; now = 0;
  held = new Map<string, boolean>(); pressedAt = new Map<string, number>(); downAt = new Map<string, number>();
  press(a: string) { this.pressedAt.set(a, this.now); }
  isHeld(a: string) { return !this.blocked && (this.held.get(a) ?? false); }
  heldFor(a: string) { return this.isHeld(a) ? this.now - (this.downAt.get(a) ?? this.now) : 0; }
  consume(a: string, buffer = 0.16) { if (this.blocked) return false; const t = this.pressedAt.get(a); if (t === undefined || this.now - t > buffer) return false; this.pressedAt.delete(a); return true; }
}

/** a 60 m floor at y 50, a wall face at x = 1, and whatever else is given; the real Player and Unstuck in a stub Game */
async function rig(extra: BoxCol[]) {
  const phys = await Physics.create();
  phys.addStatic([{ x: 0, y: 49.5, z: 0, hx: 30, hy: 0.5, hz: 30, rotY: 0 }, { x: 1.5, y: 53, z: 0, hx: 0.5, hy: 3, hz: 10, rotY: 0 }, ...extra]);
  phys.refreshQueries();
  const home = { x: -10, y: 50, z: -10 };
  const base: any = {
    phys, ready: true, warping: false, respawningNow: false, world: { cineOn: false }, systems: [], time: 0, level: 5,
    input: new In(), cam: { yaw: 0, pitch: 0, shake() {} }, targets: [] as any[], extraTargets: [],
    rpg: { state: { melee: 'jian', ranged: 'crossbow', abilities: { grapple: false } }, stats: () => ({ maxStamina: 100 }), dispatch() {}, damagePlayer: () => ({ dead: false }) },
    hud: { toast() {}, damageFlash() {} }, fx: noop, sfx() {}, pipe: { scene: { add() {} } }, playerStrike() {}, slowmo() {}, dispatch() {},
    checkpointSpot: () => ({ level: 5, ...home }), onPlayerDied() {},
  };
  const g = new Proxy(base, { get: (t, k) => (k in t ? t[k] : noop) });
  base.fellOut = () => { g.player.teleport(home.x, home.y + 0.05, home.z); };
  base.player = new Player(g);
  base.unstuck = new Unstuck(g);
  const pl = base.player as Player, u = base.unstuck as Unstuck;
  let rescues = 0;
  /** run `secs` with the world stick (x, z), `at(t)` pressing buttons */
  const run = (secs: number, stick: [number, number], at: (t: number) => void = () => {}) => {
    for (let i = 0; i < Math.round(secs / DT); i++) {
      g.input.move.x = stick[0]; g.input.move.y = -stick[1];
      at(i * DT);
      g.input.now += DT; g.time += DT;
      const last = u.last;
      pl.update(DT);
      u.update(DT);
      phys.step();
      if (u.last && u.last !== last) rescues++;
    }
  };
  pl.teleport(0, 50.02, 0);
  run(0.5, [0, 0]);
  return { pl, g, run, rescues: () => rescues };
}
type Rig = Awaited<ReturnType<typeof rig>>;
/** press `a` once at `t0` s */
const at = (t0: number, f: () => void) => { let done = false; return (t: number) => { if (!done && t >= t0) { done = true; f(); } }; };

describe('a Courier pushing into a wall is never rescued (false rescues)', () => {
  const cases: [string, BoxCol[], (r: Rig) => (t: number) => void][] = [
    ['dodge, then jump pressed during the dodge', [], (r) => { const a = at(0.3, () => r.g.input.press('dodge')), b = at(0.37, () => r.g.input.press('jump')); return (t) => { a(t); b(t); }; }],
    ['a swing, then jump pressed during the swing', [], (r) => { const a = at(0.17, () => r.g.input.press('attack')), b = at(0.25, () => r.g.input.press('jump')); return (t) => { a(t); b(t); }; }],
    // a rock leaning over the wall face, its underside 1.77 m over the feet: the jump rises under 5 cm
    ['one real jump under a rock leaning over the wall', [{ x: 0.5, y: 52.02, z: 0, hx: 0.6, hy: 0.25, hz: 10, rotY: 0 }], (r) => at(0.3, () => r.g.input.press('jump'))],
  ];
  for (const [name, extra, press] of cases) {
    it(`${name}: 0 rescues in 6 s, and the Courier walks away`, async () => {
      const r = await rig(extra);
      const from = { x: r.pl.pos.x, z: r.pl.pos.z };
      r.run(6, [1, 0], press(r));
      expect(Math.hypot(r.pl.pos.x - from.x, r.pl.pos.z - from.z)).toBeLessThan(1.5); // it stayed pressed on the wall
      expect(r.rescues()).toBe(0);
      const there = { x: r.pl.pos.x, z: r.pl.pos.z };
      r.run(1, [-1, 0]);
      expect(Math.hypot(r.pl.pos.x - there.x, r.pl.pos.z - there.z)).toBeGreaterThan(3);
    });
  }
});
