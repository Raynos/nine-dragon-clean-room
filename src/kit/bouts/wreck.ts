// Step 8 of M1 (src/kit/wreck.ts) in the real market hall, in grey: eleven stalls, two striped roofs, a stair and a pillar.
import * as THREE from 'three/webgpu';
import type { Vec } from '../../core/hook';
import { clamp } from '../../core/rng';
import { M } from '../../metrics';
import type { Bout, Player, Scene, Yard } from '../bout';
import type { Awning } from '../brought';
import { Crowd } from '../crowd';
import { block } from '../grey';
import { Many } from '../hazard-view';
import { LinesView } from '../lines-view';
import { KitPad } from '../pad';
import { Sounds } from '../sounds';
import { Ways } from '../ways';
import { Wreck } from '../wreck';
import { HALL, LIES } from '../wreck-hall';

const V = (x: number, y: number, z: number): Vec => ({ x, y, z }), flat = (a: Vec, b: Vec): number => Math.hypot(a.x - b.x, a.z - b.z);
const wall = (x0: number, x1: number, z0: number, z1: number, h = 5) => block(x0, x1, 0, h, z0, z1);
/** the real hall in grey: floor, walls with their doorways, three pillars, and two flights of the stair */
const hall = (): Yard => {
  const { min, max } = HALL.ground, [foot, , top, turn, up] = HALL.stair.way, w = min.x, e = max.x, n = min.z, s = max.z, doors = [89, 99].map((z) => z - LIES.z), side = (x0: number, x1: number): ReturnType<typeof wall>[] => { let from = n; const out = []; for (const d of doors) { out.push(wall(x0, x1, from, d - 1.7, 6)); from = d + 1.7; } return [...out, wall(x0, x1, from, s, 6)]; };
  const run = (a: Vec, b: Vec) => Array.from({ length: 18 }, (_, i) => { const x = a.x + (b.x - a.x) * (i / 18), x1 = a.x + (b.x - a.x) * ((i + 1) / 18), y = a.y + (b.y - a.y) * ((i + 1) / 18); return block(Math.min(x, x1), Math.max(x, x1), y - 0.4, y, a.z - 1.3, a.z + 1.3); });
  return {
    solids: [block(w, e, -1, 0, n, s, 'floor'), ...side(w - 1.2, w), ...side(e, e + 1.2), wall(w, e, n - 0.3, n, 1.1), wall(w, e, s, s + 0.3, 1.1), ...[84, 94, 104].map((z) => { const x = 1 - LIES.x, c = z - LIES.z; return wall(x - 0.63, x + 0.63, c - 0.63, c + 0.63, 6); }),
      // the shops at the back, with a passage at the west wall
      ...[[-5.6, -0.9], [2.9, 9.1]].map(([x0, x1]) => wall(x0 - LIES.x, x1 - LIES.x, 95.9 - LIES.z, 102.1 - LIES.z, 6)),
      block(e, foot.x + 2.8, -1, 0, 85.4 - LIES.z, 92.6 - LIES.z, 'floor'), ...run(V(foot.x + 2.7, 0, top.z), top), block(top.x, top.x + 1.6, top.y - 0.4, top.y, top.z - 1.3, turn.z + 1.3), ...run(turn, up)],
    spawn: HALL.lies.at, facing: HALL.lies.facing, nav: (phys) => { const g = new Ways(phys); g.look(HALL.ground); return g; },
  };
};

/** 'well' blocks, hooks a pole over two of them and then his legs; 'plain' only cuts and blocks; 'idle' never gets up; 'stands' gets up and lets them */
export class Wrecker implements Player {
  readonly hand = new KitPad(); look = { yaw: Math.PI, pitch: -0.12 }; private cutT = 0; private hookT = 0; private waitT = 0; private readonly seen = new WeakMap<object, number>();
  constructor(readonly g: Wreck, readonly s: Scene, readonly how: string) {}
  /** he stands so that a roof is between him and them, far enough off for its pole */ private get post(): Vec { const r = this.g.plan.roofs[0], [a] = this.g.plan.guards.slice(2), p = r.pole, x = p.x - a.x, z = p.z - a.z, l = Math.hypot(x, z) || 1; return V(p.x + (x / l) * 3.6, 0, p.z + (z / l) * 3.6); }
  private hook(at: Vec): void {
    const { hand, look } = this, h = this.s.hero; look.yaw = Math.atan2(at.x - h.pos.x, at.z - h.pos.z) + Math.PI; look.pitch = Math.atan2(at.y - h.eye.y, flat(at, h.pos));
    if (h.hook && Math.hypot(h.hook.x - at.x, h.hook.y - at.y, h.hook.z - at.z) < 0.6 && this.hookT <= 0) { hand.tap('grapple'); this.hookT = 0.5; }
  }
  think(): void {
    const { hand, look, g, how } = this, { fight, hero } = this.s, h = hero.pos; hand.now += M.tick; this.cutT -= M.tick; this.hookT -= M.tick; hand.move.x = hand.move.y = 0;
    if (how === 'idle' || fight.fighter.down) return;
    if (g.part === 'lies') { if (g.t > 1.5) hand.tap('jump'); return; }
    if (how === 'stands' || g.part === 'boots' || g.part === 'pillar') return;
    const blow = fight.director.tells.filter((t) => !t.struck && !t.cancelled && !t.attack.feint && t.attack.mul > 0 && t.foe.open && flat(t.foe.pos, h) < 5).find((t) => { const at = this.seen.get(t) ?? fight.time; this.seen.set(t, at); return fight.time - at > 0.2; }), left = blow ? blow.strikeAt - fight.time : 9;
    if (left < 0.26 && hero.grounded) { hand.release('parry'); hand.press('parry'); return; }
    if (hand.isHeld('parry')) { hand.release('parry'); return; }
    if (how === 'well') {
      if (g.chief && g.chief.open > 0 && g.chief.open < 2.4) { hand.tap('grapple'); return; }
      // two of them under one roof, or on their way there: he waits for that a while
      const roof = (g.brought.all as Awning[]).find((r) => r.state === 'up' && g.up.filter((f) => r.covers(f.pos, -0.1)).length > 1); if (roof) { this.hook(roof.ring!); return; }
      if (g.sent === 4 && g.part === 'guards' && g.up.length > 1 && g.brought.all.every((r) => r.state === 'up') && (this.waitT += M.tick) < 6 && !g.up.some((f) => flat(f.pos, h) < 2.6)) { const at = this.post, { pole } = g.plan.roofs[0]; look.yaw = Math.atan2(pole.x - h.x, pole.z - h.z) + Math.PI; if (flat(h, at) > 0.5) hand.to(h, at.x, at.z, look); return; }
    }
    const foe = [...g.up].sort((a, b) => flat(a.pos, h) - flat(b.pos, h))[0]; if (!foe || !hero.grounded) return;
    const d = flat(foe.pos, h); look.yaw = Math.atan2(foe.pos.x - h.x, foe.pos.z - h.z) + Math.PI; look.pitch = -0.12;
    if (d > 2 && (foe !== g.boss || d > 2.4)) hand.to(h, foe.pos.x, foe.pos.z, look);
    if (d < 2.5 && this.cutT <= 0 && left > 0.6) { hand.tap('attack'); this.cutT = 0.32; }
  }
}

const WOOD = new THREE.Color(0.3, 0.19, 0.1), GOODS = [new THREE.Color(0.42, 0.13, 0.08), new THREE.Color(0.16, 0.3, 0.16), new THREE.Color(0.5, 0.36, 0.1)];
class WreckView {
  private readonly lines: LinesView; private readonly bits = new Many(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardNodeMaterial({ roughness: 0.8 }), 220, true); private readonly men = new Crowd(['baton', 'shield', 'baton']);
  private readonly m = new THREE.Matrix4(); private readonly q = new THREE.Quaternion(); private readonly e = new THREE.Euler(); private readonly p = new THREE.Vector3(); private readonly s = new THREE.Vector3();
  constructor(private readonly g: Wreck, sc: Scene, scene: THREE.Scene) {
    this.lines = new LinesView(g, sc, scene); scene.add(this.bits.mesh, this.men.group);
    g.on((e) => { const s = Sounds.now; if (e.type === 'breaks') { s?.play('land_heavy', { pos: e.stall.at, volume: 1.1, pitch: 1.2 }); s?.play('step_wood', { pos: e.stall.at, volume: 1.4, pitch: 0.7 }); } if (e.type === 'boots') s?.play('step_stone', { pos: e.at, volume: 1.6, pitch: 0.55 }); });
  }
  draw(dt: number, feet: Vec, eye: THREE.Camera): void {
    this.bits.begin();
    for (const [n, a] of this.g.stalls.entries()) {
      const u = a.broken ? clamp(a.t / 0.4, 0, 1) : 0, y = a.yaw ?? 0, c = Math.cos(y), s = Math.sin(y), put = (x: number, h: number, z: number, sx: number, sy: number, sz: number, col: THREE.Color, tilt = 0): void => { this.bits.add(this.m.compose(this.p.set(a.at.x + x * c + z * s, a.at.y + h, a.at.z - x * s + z * c), this.q.setFromEuler(this.e.set(tilt, y, tilt * 0.6, 'YXZ')), this.s.set(sx, sy, sz)), col); };
      put(0, 0.72 * (1 - u) + 0.12, u * 0.15, a.hx * 2, 0.07, a.hz * 2, WOOD, u * 0.25);
      for (const x of [-1, 1]) put(x * (a.hx - 0.1) * (1 + u * 0.2), 0.36 * (1 - u) + 0.05, 0, 0.08, 0.7 * (1 - u * 0.2), a.hz * 1.7, WOOD, u * 1.35 * x);
      for (let i = 0; i < 6; i++) { const w = i - 2.5, r = ((n * 7 + i * 13) % 10) / 10 - 0.5; put(w * a.hx * 0.34 * (1 + u * 0.6) + a.dx * u * r, 0.86 - u * 0.74 + Math.sin(u * Math.PI) * 0.35, r * 0.4 + u * r * 2.6, 0.26, 0.2, 0.26, GOODS[(n + i) % 3], u * r * 5); }
    }
    this.bits.end(); this.men.draw(this.g.forty, dt); this.lines.draw(dt, feet, eye);
  }
}

export const bouts: Bout<Wreck>[] = [{
  id: 'wreck', name: 'The wreck of a market', row: 'M1', level: 2, yard: hall, keys: '{parry} blocks the big one. {grapple} hooks a pole, or his legs.',
  begin: (s) => new Wreck(s, HALL), bot: (g, s, how) => new Wrecker(g, s, how), view: (g, s, scene: THREE.Scene) => new WreckView(g, s, scene),
}];
