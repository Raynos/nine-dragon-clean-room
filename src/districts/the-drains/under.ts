// What moves in the Drains: three waters (the main drain's, the overflow's, and the one the Sluice Master lets into his own hall), the lamps at the thieves' belts, and the two gates of bars behind his
// hall, which go up when he is beaten and stay up. Nothing of it is drawn or worked out while nobody is down here.
import type { Matrix4, Object3D, PointLight } from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import { FRONT, CHIEF, MIDDLE, POOL } from '../../dungeons/drains';
import { air } from '../../dungeons/drains/air';
import { GATES } from '../../dungeons/drains/deep';
import { Flood, PACE } from '../../dungeons/drains/flood';
import { water } from '../../dungeons/drains/water';
import { CISTERN, DRY, FLOW, FLOWS, HALL, HALLS, HEAD, MAIN, TOP, WHEEL, Z } from '../../dungeons/drains/where';
import type { Winchman } from '../../foes/kinds/winchman';
import { Shape } from '../../look/parts/shape';
import { AtDoor, Doorway } from '../../one/m3/where';
import type { Hands } from '../../zone/city/district';
import { DRAINS, turned } from './where';

/** s without the chief in his hall until the gates go up (he may not have come yet), and how fast they go (m/s) */
const SURE = 3, LIFTS = 1.1;
/** The lamps that move, at the end of the district's own list: the red one that wakes with the water, and one at the belt of a man of each gang. (A light of three's own that comes and goes has every shader
 *  of the city written anew, and burns in every picture of it: so theirs are taken out, and only read) */
export const CARRIED = [{ colour: [1, 0.12, 0.05], power: 48, reach: 15 }, ...[0, 1, 2].map(() => ({ colour: [1, 0.6, 0.28], power: 9, reach: 8 }))] as const;
const FULL = [55, 3, 3, 3] as const, burning: { door: Doorway; light: PointLight; of: number }[] = []; let dark = false;
const takes = (o: Object3D, door: Doorway, of: number): void => { const all: PointLight[] = []; o.traverse((x) => { if ((x as PointLight).isPointLight) all.push(x as PointLight); }); all.forEach((light, i) => { light.removeFromParent(); burning.push({ door, light, of: of + (of ? i : 0) }); }); };
/** once a picture (Looks.carries): `first`: the place of the first of them in the list */
export function carries(hands: Hands, first: number): void { CARRIED.forEach((_, k) => { const l = dark ? undefined : burning.filter((b) => b.of === k).sort((a, b) => b.light.intensity - a.light.intensity)[0]; if (!l || l.light.intensity < 0.02) { hands.level(first + k, 0); return; } const p = l.door.to(l.light.position.x, l.light.position.y, l.light.position.z); hands.carry(first + k, p.x, p.y, p.z); hands.level(first + k, Math.min(1.2, l.light.intensity / FULL[k]!)); }); }
const BAR = { scan: 'metal-flaking', tint: [0.62, 0.5, 0.42], wet: 0.8, grime: 0.7 } as const;
/** how far up the gates are, 0 to 1; drawn as things that move (`look.movers`) */
const gates = { up: 0 };
export const movers = (): { shape: Shape; at(s: number, m: Matrix4): void }[] => GATES.map((g) => {
  const s = new Shape(), wide = g.b - g.a, foot = DRAINS.to(g.x, 0, g.a); for (let i = 0; i <= 8; i++) s.tube([[0, 0.02, i * wide / 8], [0, g.high, i * wide / 8]], 0.022, BAR, 6); for (const y of [0.3, g.high / 2, g.high - 0.15]) s.box([-0.03, y - 0.03, 0], [0.03, y + 0.03, wide], { ...BAR, tint: [0.42, 0.34, 0.29] });
  return { shape: s, at: (_: number, m: Matrix4) => { m.makeRotationY(DRAINS.out).setPosition(foot.x, foot.y + (g.high - 0.12) * gates.up, foot.z); } };
});
export function under(game: Game): Extra {
  const lanes = [
    { lane: MAIN, door: DRAINS, pace: PACE.main, near: (z: number, x: number) => z < Z.end + 4 && x < 10 },
    { lane: FLOWS, door: new Doorway(DRAINS.to(21.7, 0, 0), DRAINS.out), pace: PACE.flow, near: (z: number, x: number) => x > 11 && z > HALL.z1 - 4 },
    { lane: HALLS, door: new Doorway(DRAINS.to(WHEEL.x, 0, 22), DRAINS.out + Math.PI), pace: PACE.hall, near: (z: number, x: number) => x > 11 && z < SILLS },
  ].map((l) => { const at = new AtDoor(game, l.door), flood = new Flood(l.lane, l.pace), w = water(at.game, l.lane, l.door, flood); takes(at.group, l.door, 0); at.group.visible = false; return { ...l, at, flood, w }; });
  const own = new AtDoor(game, DRAINS), lamps = air(own.game, [FRONT, MIDDLE, POOL], DRAINS); takes(own.group, DRAINS, 1); own.group.visible = false;
  const { phys } = game.fight, wheel = DRAINS.to(WHEEL.x, DRY, WHEEL.z + 1); let bars: ReturnType<typeof phys.addStatic> | null = phys.addStatic(GATES.map((g) => turned({ tone: 'wall', x: g.x, y: g.high / 2, z: (g.a + g.b) / 2, hx: 0.06, hy: g.high / 2, hz: (g.b - g.a) / 2 })));
  gates.up = 0; let open = false, without = 0, is = false;
  const here = (): boolean => { const p = DRAINS.from(game.hero.pos); return (is = p.y < TOP - 1.5 && p.y > -4 && p.z > HEAD - 1 && p.z < CISTERN.z1 + 2 && p.x > CISTERN.x0 - 2 && p.x < HALL.x1 + 2); };
  const opens = (): void => { if (open) return; open = true; game.sound('lever', game.hero.pos); if (bars) phys.removeBody(bars); bars = null; };
  return {
    tick(dt) {
      if (!here()) return; const p = DRAINS.from(game.hero.pos); for (const l of lanes) if (l.near(p.z, p.x)) l.w.tick?.(dt);
      const chief = game.fight.foes.find((f) => f.den === CHIEF && f.alive && !f.yielded), hall = lanes[2]!.flood, within = p.x > HALL.x0 && p.x < HALL.x1 && p.z > HALL.z0 && p.z < HALL.z1;
      if (chief) { without = 0; const m = chief.mind as Winchman | null; if (m && 'braked' in m) { m.brake ??= wheel; /* (the wheel turns, the lamps wake, and then it comes; the next time he has to pull it anew) */ if (m.braked && hall.goes()) game.sound('lever', wheel); if (m.braked && hall.front === null && hall.warns === 0) m.braked = false; } }
      else if (within) { without += dt; if (without > SURE) opens(); }
      // (nobody is ever shut in between the two)
      if (!open && p.x > 5.6 && p.x < HALL.x0 - 0.4 && p.z < 16 && !(p.z > 25)) opens();
    },
    draw(dt) {
      const p = is ? DRAINS.from(game.hero.pos) : null; own.group.visible = is; dark = !is; for (const l of lanes) { const on = (l.at.group.visible = !!p && l.near(p.z, p.x)); if (on) { l.at.follow(); l.w.draw?.(dt); } else for (const b of burning) if (b.door === l.door && b.of === 0) b.light.intensity = 0; }
      if (!is) return; own.follow(); lamps.draw?.(dt); if (open) gates.up = Math.min(1, gates.up + dt * LIFTS / 2.3);
    },
    stop() { burning.length = 0; for (const l of lanes) { l.w.stop(); l.at.stop(); } lamps.stop(); if (bars) phys.removeBody(bars); own.stop(); },
  };
}
const SILLS = FLOW.z0 + 3;
