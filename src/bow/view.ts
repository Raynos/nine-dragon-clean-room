import * as T from 'three/webgpu';
import type { Extra, PlayedGame } from '../../pages/one/types';
import { WEAPONS } from '../combat/data';
import { lookDir } from '../combat/fighter';
import type { Shot } from '../combat/shots';
import type { Vec } from '../core/hook';
import { tap } from '../core/haptics';
import type { Input } from '../core/input';
import { clamp } from '../core/rng';
import type { Ahead } from '../look/ahead';
import type { Haul } from '../zone/haul';
import { Crossbow } from './model';
import { Puddles } from './surface';
import { free, Work, type Point } from './work';

interface Jump { mesh: ReturnType<Work['finish']>; left: number }
interface Flight { shot: Shot; mesh: ReturnType<Work['finish']>; tail: number }
type View = Pick<PlayedGame, 'scene' | 'camera' | 'fight' | 'cam' | 'id'> & { /** the running train has its own frame */ bowPoint?(p: Vec): Vec };
const front = new T.Vector3(0, 0, 1);

/** A course runs just above the water. It ends at the same two ground
 * contacts tested in current.ts, with one pulse at each end. */
function course(from: Vec, to: Vec): Jump {
  const w = new Work(), d = Math.hypot(to.x - from.x, to.z - from.z), n = Math.ceil(d / .22);
  const point = (i: number): Point => {
    const k = i / n, bend = Math.sin(Math.PI * k), r = .056 * Math.sin(i * 33.14) * bend;
    return [from.x + k * (to.x - from.x) + r * (to.z - from.z) / d,
      from.y + k * (to.y - from.y) + .1 + Math.sin(i * 5.3) * .064 * bend,
      from.z + k * (to.z - from.z) - r * (to.x - from.x) / d];
  };
  for (let i = 0; i < n; i++) w.rod(0xa5ecff, point(i), point(i + 1), .018, .023, 5);
  for (const p of [from, to]) for (let i = -1; i < 2; i++) {
    w.rod(0xffca6b, [p.x, p.y + .08, p.z], [p.x + .16 * i, p.y + (i ? .24 : .42), p.z + .12 * i], .021, .004, 5);
  }
  const mesh = w.finish(.26, .45);
  mesh.material.emissive.setHex(0x7fcdea);
  return { mesh, left: .38 };
}

function flight(shot: Shot): Flight {
  const w = new Work();
  w.rod(0xd1974a, [0, 0, -.41], [0, 0, -.07], .013);
  w.rod(0xbcd3da, [0, 0, -.08], [0, 0, 0], .026, .003, 5);
  w.rod(0xffbe67, [0, 0, -.7], [0, 0, -.32], .002, .019, 6);
  const mesh = w.finish(.24, .4);
  mesh.material.emissive.setHex(shot.charged ? 0x81d9ff : 0xf49839);
  return { shot, mesh, tail: .1 };
}

export class ArcView implements Extra {
  private readonly off: () => void;
  private readonly stage = new T.Group();
  private readonly jumps: Jump[] = [];
  private readonly flights: Flight[] = [];
  private pools?: Puddles;
  private model?: Crossbow;
  private kick = 0;
  private readonly at = new T.Vector3();
  private readonly axis = new T.Vector3();

  constructor(private readonly g: View, private readonly haul: Haul, input: Pick<Input, 'device'>) {
    g.scene.add(this.stage);
    this.off = g.fight.on(e => {
      if (e.type === 'charged' && e.weapon === 'crossbow' && input.device === 'touch') {
        // Unsupported devices keep the physical closure and sight change.
        tap(input, [20, 32, 48]);
      }
      if (e.type === 'fire' && e.weapon === 'crossbow') {
        this.kick = 1;
        const shot = g.fight.shots.live.at(-1);
        if (shot?.by !== 'hero' || shot.weapon !== 'crossbow') return;
        const one = flight(shot);
        this.stage.add(one.mesh); this.flights.push(one);
      } else if (e.type === 'arc') {
        const jump = course(g.bowPoint?.(e.from) ?? e.from, g.bowPoint?.(e.to) ?? e.to);
        this.stage.add(jump.mesh); this.jumps.push(jump);
      }
    });
  }
  sleeps(yes: boolean): void { this.stage.visible = !yes; }
  draw(dt: number): void {
    const { g, stage, axis } = this, { fight, camera } = g, f = fight.fighter, { arc } = f;
    if (g.id === 'city' && arc?.ready && !arc.range && !arc.rehearsal && !this.pools) {
      this.pools = new Puddles(fight);
      stage.add(this.pools.group);
    }
    if (this.pools && arc) {
      arc.wet = this.pools.wet;
      this.pools.draw(arc.ready && !arc.range && !fight.shield);
    }
    for (let i = this.jumps.length - 1; i >= 0; i--) {
      const j = this.jumps[i];
      j.mesh.material.emissiveIntensity = .9 * Math.min(j.left / .22, 1);
      if ((j.left -= dt) <= 0) { free(j.mesh); this.jumps.splice(i, 1); }
    }
    for (let i = this.flights.length - 1; i >= 0; i--) {
      const b = this.flights[i], { shot: s, mesh: m } = b;
      const p = g.bowPoint?.(s.p) ?? s.p;
      const q = g.bowPoint?.({ x: s.p.x - s.d.x, y: s.p.y - s.d.y, z: s.p.z - s.d.z });
      if (q) axis.set(p.x - q.x, p.y - q.y, p.z - q.z).normalize(); else axis.copy(s.d);
      m.position.copy(p); m.quaternion.setFromUnitVectors(front, axis);
      m.material.emissiveIntensity = b.tail * 8;
      if (!fight.shots.live.includes(s)) {
        m.scale.setScalar(b.tail * 10);
        if ((b.tail -= dt) <= 0) { free(m); this.flights.splice(i, 1); }
      }
    }
    this.kick = Math.max(0, this.kick - dt * 5);
    // Prepare the grip while the bow is still in the sling, including the
    // covered pictures before practice on the line. No model before fitting.
    if (arc?.ready && !this.model) {
      this.model = new Crossbow(true);
      this.model.group.visible = false;
      stage.add(this.model.group);
      const view = (g as { view?: Partial<Ahead> }).view;
      void view?.makes?.(this.model.group).catch((e: unknown) => console.warn('The Arc needs a first picture:', e));
    }
    if (!arc?.drawn) { if (this.model) this.model.group.visible = false; return; }
    if (!this.model) return;
    const { group } = this.model;
    group.visible = true;
    const s = f.sights, dip = Math.sin(Math.PI * f.reloading / WEAPONS.crossbow.reload), recoil = this.kick ** 2;
    const p = f.eye, d = lookDir(g.cam);
    const wall = fight.phys.cast(p.x, p.y, p.z, d.x, d.y, d.z, 1.16);
    const room = wall ? clamp((wall.t - .14) / .84, .1, 1) : 1;
    const narrow = clamp((1.08 - camera.aspect) / .62, 0, 1);
    const size = 1 - .24 * narrow;
    // The reticle and the ray stay on the same axis. Bring the stock in
    // and lower its nose in tight rooms so its tips don't cross the wall.
    const hip = (1 - s) * (.132 - .096 * narrow);
    this.at.set(hip, -.196 + .06 * s - .114 * dip - .135 * (1 - f.fp) - .012 * recoil,
      -.258 - narrow * .205 - .12 * s + .066 * recoil);
    this.at.multiplyScalar(room).applyQuaternion(camera.quaternion);
    group.position.copy(camera.position).add(this.at);
    group.scale.setScalar(room * size);
    group.quaternion.copy(camera.quaternion);
    group.rotateX(.025 * recoil - .18 * dip - .43 * (1 - room));
    group.rotateY(.1 * (1 - s) + .12 * dip);
    group.rotateZ(-.105 * (1 - s) - .56 * dip);
    this.model.draw(arc.tension, this.kick, this.haul.harness?.trim ?? 'arc', f.ammo > 0 && !f.reloading);
  }
  stop(): void {
    this.off();
    const { fight } = this.g, { arc } = fight.fighter;
    if (arc && this.pools && arc.wet === this.pools.wet) arc.wet = fight.wet;
    this.pools?.stop(); free(this.stage);
  }
}
