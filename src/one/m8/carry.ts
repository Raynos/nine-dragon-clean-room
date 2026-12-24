// One corner of a coffin (M8, step 1), as play: he steers, a beam, a foot that slips, the last steps. The rules are kit/coffin.ts. On the way
// stands a line of guards (guards.ts). The burying itself waits for the owner (bury.ts). The coffin goes on the city's own ground: its rules feel their way with rays, in the city's metres.
// People and things are told in those of the ledge (where.ts, `LEG`).
import * as THREE from 'three/webgpu';
import type { Beat, Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import type { Playing } from '../run';
import { Coffin, COFFIN_SHOT } from '../../kit/coffin';
import { K } from '../../kit/numbers';
import type { Controls, MoveAction } from '../../actors/mover';
import { headed, Standing } from '../standing';
import { BEARERS, HEADS, MOURNERS } from './answers';
import { Line } from './guards';
import { LAMPS, LANE } from './lane';
import { CORNER, LEG, MID, UP } from './where';

type Hand = Controls & { isHeld(a: MoveAction | 'interact'): boolean };
const QUIET = { move: { x: 0, y: 0 }, isHeld: () => false, heldFor: () => 0, consume: () => false } as unknown as Hand;

/** the box: camphor wood, a heavy lid that curves up at its head, white cloth over it, two poles under it */
export function boxOf(): THREE.Group {
  const g = new THREE.Group(), wood = new THREE.MeshStandardNodeMaterial({ color: 0x4a1d13, roughness: 0.38 }), pole = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a42, roughness: 0.8 }), cloth = new THREE.MeshStandardNodeMaterial({ color: 0xc9c3b6, roughness: 0.95, side: THREE.DoubleSide }), T = K.coffinTall, L = K.coffinLong;
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => { const b = new THREE.Mesh(geo, m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
  // (four thick boards, each round on its outside)
  const end = new THREE.Shape(); end.moveTo(-0.24, -T / 2); end.quadraticCurveTo(-0.36, -0.02, -0.27, T / 2 - 0.09); end.lineTo(0.27, T / 2 - 0.09); end.quadraticCurveTo(0.36, -0.02, 0.24, -T / 2); const body = new THREE.ExtrudeGeometry(end, { depth: L - 0.25, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 }); body.translate(0, 0, -(L - 0.25) / 2); put(body, wood);
  const lid = new THREE.Shape(); lid.moveTo(-0.31, 0); lid.quadraticCurveTo(-0.3, 0.13, 0, 0.15); lid.quadraticCurveTo(0.3, 0.13, 0.31, 0); const top = new THREE.ExtrudeGeometry(lid, { depth: L - 0.1, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 10 }); top.translate(0, T / 2 - 0.09, -(L - 0.1) / 2); put(top, wood);
  const sheet = new THREE.CylinderGeometry(0.345, 0.345, 0.95, 24, 1, true, -1.25, 2.5); sheet.rotateX(-Math.PI / 2); sheet.scale(1, 0.72, 1); put(sheet, cloth, 0, T / 2 - 0.175, -0.1);
  for (const x of [-1, 1]) { const p = new THREE.CylinderGeometry(0.036, 0.04, L + 0.5, 10); p.rotateX(Math.PI / 2); put(p, pole, x * (K.coffinWide / 2 - 0.02), -T / 2 + 0.02, 0); } for (const z of [-0.6, 0.6]) put(new THREE.BoxGeometry(K.coffinWide + 0.06, 0.05, 0.07), pole, 0, -T / 2 + 0.01, z);
  g.rotation.order = 'YXZ'; return g;
}
/** The lanterns of the way. Before him they go out, one after the other, and when it has gone by they are lit again */
class Lights implements Extra {
  private readonly on = LAMPS.map(() => 1); private readonly shades: THREE.Mesh[]; private readonly c = new THREE.Color();
  constructor(private readonly game: Game, private readonly at: () => { x: number; z: number }) {
    const geo = new THREE.SphereGeometry(0.17, 14, 10); geo.scale(1, 1.25, 1); this.shades = LAMPS.map((p) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicNodeMaterial({ color: 0xffffff })); m.position.set(p.x, p.y, p.z); game.scene.add(m); return m; }); game.extras.add(this);
  }
  draw(dt: number): void {
    const him = this.at().x; LAMPS.forEach((q, i) => { const d = q.x - him, want = d < 5.5 && d > -4.5 ? 0 : 1; this.on[i]! += (want - this.on[i]!) * Math.min(1, dt * (want ? 2.2 : 5)); const k = this.on[i]!; (this.shades[i]!.material as THREE.MeshBasicNodeMaterial).color.copy(this.c.setRGB(0.1 + 2.3 * k, 0.09 + 1.35 * k, 0.08 + 0.6 * k)); });
  }
  stop(): void { this.game.scene.remove(...this.shades); for (const s of this.shades) (s.material as THREE.Material).dispose(); this.shades[0]?.geometry.dispose(); }
}

/** `city`: the game as the city has it, for the coffin and for him; the beat itself is told in the ledge's metres */
export const carry = (city: Game): Beat => ({ game, fresh }) => {
  void fresh; game.put('start'); game.light.reset(); const { scene } = game, { hero } = city, from = LEG.to(LANE.from, UP, MID), coffin = new Coffin(city.fight.place, from, LEG.out + Math.PI / 2), box = boxOf(); scene.add(box);
  const here = (): Vec => LEG.from({ x: coffin.x, y: from.y, z: coffin.z }), lights = new Lights(game, here);
  // (who carries with him: Yun, the Rail King, the noodle man)
  const others = BEARERS.map((name, i) => { const b = coffin.bearers[i + 1]!, s = new Standing(scene, MOURNERS[name].role, { ...LEG.from(b.at), facing: b.facing - LEG.out }); game.extras.add(s); game.light.edge?.on(s.body.group); const head = HEADS[name]; if (head && typeof document !== 'undefined') void headed(s.body, head); return s; });
  const line = new Line(game, here); game.extras.add(line);
  hero.corner = { how: 'corner', heavy: 0.35, tired: 0 }; let slipped = false, lifted = false, up = 0; const was = city.armed; city.armed = false; hero.facing = coffin.yaw; city.cam.yaw = coffin.yaw + Math.PI;
  coffin.onEvent = (e) => { if (e.type === 'slip') city.sound('step_wood', coffin.bearers[3]!.at); else if (e.type === 'planted') city.sound('block', hero.pos); else if (e.type === 'knock') city.sound('hit_wood', hero.pos); else if (e.type === 'down') city.sound('block_fall', hero.pos); };
  const under = (): boolean => { const { x } = here(); return Math.abs(x - (LANE.beam - 1.2)) < 2.6 && x < LANE.beam + 0.2; }, /** m past the corner */ past = (): number => { const p = here(); return p.x > CORNER - 3 ? p.z - MID : 0; };
  return {
    /** for whoever looks at one place of the way (stills) */ coffin, line,
    hands: 'all', /* (upright, whoever speaks stands behind his own words: the lens looks up, till the line is behind them) */ get shot() { return { boom: COFFIN_SHOT.boom, tilt: COFFIN_SHOT.tilt + 0.3 * up, rise: COFFIN_SHOT.rise }; },
    /** the corner, and then the door */ get to() { return here().x < CORNER - 4 ? { x: CORNER, y: UP, z: MID } : { x: CORNER, y: UP, z: MID + LANE.end + 2 }; },
    get prompt() { return coffin.wait ? { press: 'interact' as const, text: 'Lift together' } : under() ? { press: 'interact' as const, text: 'Let it down', hold: 1, far: coffin.low } : null; },
    tick(dt) {
      const { x } = here(); up += Math.max(-dt / 1.4, Math.min(dt / 1.4, (line.t >= 0 && x < LANE.guards && city.camera.aspect < 1 ? 1 : 0) - up)); if (!slipped && x > LANE.slip) { slipped = true; coffin.slipNow(3); }
      const hand = city.hand as unknown as Hand; if (!lifted && past() > LANE.lift) { coffin.wait = true; if (hand.consume('interact' as MoveAction)) { lifted = true; coffin.wait = false; city.sound('step_wood', hero.pos); } }
      coffin.tick(hero, coffin.wait ? QUIET : hand, city.cam); const b = coffin.bearers[0]!, p = hero.corner!; p.heavy = b.heavy; p.brace = b.brace; p.low = b.low; return past() > LANE.end ? 'done' : 'on';
    },
    draw() {
      const b = coffin.box, at = LEG.from(b); box.position.set(at.x, at.y, at.z); box.rotation.set(-b.along, b.yaw - LEG.out, -b.across);
      others.forEach((s, i) => { const m = coffin.bearers[i + 1]!, p = LEG.from(m.at), f = m.facing - LEG.out; s.put(p.x, p.z, f); s.pos.y = p.y; s.st.vel = { x: Math.sin(f) * m.pace, y: 0, z: Math.cos(f) * m.pace }; s.st.load = { how: 'corner', heavy: m.heavy, tired: 0, brace: m.brace, low: m.low, left: i % 2 === 0 }; });
    },
    stop() { line.stop(); hero.corner = null; hero.rooted = false; city.armed = was; scene.remove(box); for (const s of others) { game.extras.delete(s); s.stop(); } game.extras.delete(lights); lights.stop(); },
  } as Playing;
};
