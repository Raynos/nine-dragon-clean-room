// What the Foundry's homes look like: out of their plan (../quarter.ts, ../quarter-look.ts), their boards, the steam over the tubs and the canteen's pots; and what moves there: the ladle over the yard,
// the fire in the furnace's mouths, the shift at the gate, and the glow and the sparks of the slag behind the wall.
import * as THREE from 'three/webgpu';
import { hash2 } from '../../core/rng';
import { Sounds } from '../../kit/sounds';
import { bakeNoise } from '../../look/noise';
import type { Lamp } from '../../look/parts/shape';
import { steamMesh } from '../../look/parts/steam';
import { signs } from '../low-road-east/signs';
import { lookOf } from '../quarter-look';
import { card } from './card';
import { breath, Crane } from './crane';
import { QUARTER } from './plan';
import { edge } from './shapes';
import { STANDS as HEAP } from '../slag-heap/card';
import { bars, barsAt, begin, Shift } from './shift';
import { bed, WHISTLE, type Bed } from './sound';
import { RANGE, SIGNS, TUBS, Y } from './where';
import { BREATHES, FIRE, RIDES } from './works';
import { zone } from './zone';

const all = lookOf(card.id, QUARTER, edge, zone);
/** what is tipped behind the wall: its glow over the roofs, and the sparks that fly up from it; as long as the heap itself (slag-heap) is shut */ const TIPS = { x: -121.5, z: 165 } as const;
class Embers {
  private readonly by = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(9, 2.9, .5) }); readonly mesh: THREE.InstancedMesh; private t = 0; private readonly m = new THREE.Matrix4();
  constructor(private readonly many: number) { this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.05, .05, .05), this.by, many); this.mesh.frustumCulled = false; this.mesh.name = 'embers over the wall'; this.draw(0); }
  draw(dt: number): void {
    this.t += dt; for (let i = 0; i < this.many; i++) {
      const life = 3.5 + hash2(i, 1) * 4, u = (this.t / life + hash2(i, 2)) % 1, a = hash2(i, 3) * 6.283, w = 1 + u * 4.5, k = Math.sin(Math.PI * Math.min(1, u * 1.15)) * (.6 + hash2(i, 5) * .9) + 1e-4;
      this.mesh.setMatrixAt(i, this.m.makeScale(k, k, k).setPosition(TIPS.x + Math.sin(a + u * 2.4) * w, Y + 1 + u * (9 + hash2(i, 4) * 13), TIPS.z + Math.cos(a + u * 1.7) * w * 1.2));
    } this.mesh.instanceMatrix.needsUpdate = true;
  }
  end(): void { this.mesh.geometry.dispose(); this.by.dispose(); this.mesh.dispose(); }
}
const near = (a: Lamp['at'], b: Lamp['at']): boolean => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < .05;
export const load: typeof all = async (o) => {
  const l = await all(o), lamps = l.lamps ?? [], shift = new Shift(o?.phone ? 7 : 13), mouths = BREATHES.map((b, i) => ({ ...b, i, lamp: lamps.findIndex((q) => near(q.at, b.at)) })), rides = lamps.findIndex((q) => near(q.at, RIDES));
  const look = { ...l.look!, movers: [...l.look?.movers ?? [], { shape: bars(), at: (_: number, m: THREE.Matrix4): void => { barsAt(shift, m); } }] }; if (typeof document === 'undefined') return { ...l, look };
  const crane = new Crane(o?.phone ? 40 : 110), embers = new Embers(o?.phone ? 24 : 70), noise = bakeNoise(), red: Lamp = { at: [TIPS.x, Y + 2, TIPS.z], colour: [1, .27, .07], power: 420, reach: 40, kind: 'sign' };
  const steam = steamMesh([...TUBS.at.map((z) => ({ at: [TUBS.x, Y + TUBS.high, z] as const, high: 2.6, wide: .9, thick: .5 })), ...[1, 2.6, 4.2].map((z) => ({ at: [(RANGE.x0 + RANGE.x1) / 2, Y + 1.35, RANGE.z0 + z] as const, high: 2.2, wide: .45, thick: .5 }))], lamps, noise);
  const fume = steamMesh(([[0, 0, 13, 4.5], [1.5, 2.5, 17, 5], [.5, -3, 15, 4]] as const).map(([x, z, high, wide]) => ({ at: [TIPS.x + x, Y + 1, TIPS.z + z] as const, high, wide, thick: .6 })), [red], noise);
  const puff = steamMesh([{ at: [WHISTLE.x, WHISTLE.y, WHISTLE.z], high: 6, wide: 1.1, thick: 1 }, { at: [WHISTLE.x + .2, WHISTLE.y, WHISTLE.z], high: 4.5, wide: .8, thick: 1 }], [{ ...red, at: [WHISTLE.x + 1, WHISTLE.y, WHISTLE.z], colour: [1, .7, .5], power: 60 }], noise), runs = (s: { time: unknown }, by: number): void => { (s.time as { value: number }).value += by; };
  return {
    ...l, look: { ...look, movers: [...look.movers, ...crane.movers] }, things: [...l.things ?? [], ...signs(SIGNS), steam.mesh, puff.mesh, crane.group, ...(HEAP ? [] : [fume.mesh, embers.mesh])],
    draw(dt, eye) { l.draw?.(dt, eye); crane.draw(dt); embers.draw(dt); runs(steam, dt); runs(fume, dt * .6); runs(puff, dt * 1.6); puff.mesh.visible = shift.whistles > 0 && shift.t < 4.5; },
    burns(tint) { const [r, g, b] = FIRE; for (const { i, lamp, power, how } of mouths) if (lamp >= 0) { const k = power * (how === 'mouth' ? breath(crane.t, i) : crane.now.pours ? 1.6 : .35); tint(lamp, r * k, g * k, b * k); } },
    carries(hands) { l.carries?.(hands); if (rides < 0) return; const q = crane.light(); hands.carry(rides, q.x, q.y, q.z); hands.level(rides, q.much); },
    begin(game) {
      const goes = begin(game, shift); let on: Bed | null = null;
      return { tick(dt) { goes.tick?.(dt); }, draw(dt) { if (!on) { const to = Sounds.now?.audio.into('ambience'); if (!to) return; on = bed(to.ctx, to.to); } on.tick(dt, game.cam.eye, game.cam.look.yaw, crane.t, shift.whistles); }, stop() { on?.stop(); on = null; goes.stop(); } };
    },
    end() { l.end?.(); crane.end(); embers.end(); },
  };
};
