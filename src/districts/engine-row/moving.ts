// What moves on Engine Row, and what it does to him: the wheels, the shadow of their blades, the gust behind it, the board lift that engine five pulls,
// and the brake that stops all of that. The wind is a belt under his feet (src/move/catches.ts), the lift a ride (src/core/rides.ts).
import * as THREE from 'three/webgpu';
import { smoothstep, uv } from 'three/tsl';
import type { Extra, Game } from '../../../pages/one/types';
import { Ride, drawn } from '../../core/rides';
import { Shape } from '../../look/parts/shape';
import type { Belt } from '../../move/catches';
import { HEARD, STEP, WIND, Wheel, passed } from './beat';
import { IRON, OCHRE, RED, WOOD, wheel } from './engine';
import { BEAM_AT, FALLS, PULLEY_AT, beam, lifted, pulley } from './forge';
import { SIX } from './plate';
import { leaf } from './six';
import { BEFORE, BRAKE, DECK, ENGINES, FIVE, GATE, GUST, HUB, LIFT, RADIUS, ROAD, SHELF, by } from './where';

const RAD = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0), OUT = new THREE.Vector3(0, 0, 1), SIDE = new THREE.Vector3(1, 0, 0);
/** m/s of the board while its wheel turns freely */
const CLIMBS = 1.7;
export interface Moving { movers: { shape: Shape; at(s: number, m: THREE.Matrix4): void }[]; things: THREE.Object3D[]; draw(dt: number): void; begin(game: Game): Extra; brakes(on: boolean): boolean; readonly wheels: readonly Wheel[]; end(): void }

/** `late`: mission 18 is done, and engine three has stopped for good */
export function moving(late = false, ended = false): Moving {
  const wheels = ENGINES.map((e, i) => new Wheel(e.id, e.stands || (late && e.id === 'three') ? 0 : 1, i * 1.7)), five = wheels[ENGINES.indexOf(FIVE)]!, foot = by(FIVE, LIFT.u, LIFT.v, ROAD + .12), q = new THREE.Quaternion(), r = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  let ride: Ride | null = null, pulled = 0;
  const lever = new Shape(); lever.box([-.05, 0, -.05], [.05, 1.35, .05], IRON, { bevel: .01 }); lever.tube([[0, 1.3, 0], [0, 1.66, 0]], .055, RED, 10, true); lever.box([-.16, -.12, -.12], [.16, .12, .12], IRON, { bevel: .02 });
  const board = new Shape(), h = LIFT.half; board.box([-h, -.12, -h], [h, 0, h], WOOD); board.box([-h - .02, -.2, -h - .02], [h + .02, -.12, h + .02], IRON); for (const x of [-h + .04, h - .04]) board.tube([[x, 0, -h + .04], [x, 1.05, -h + .04]], .03, OCHRE, 6); for (const y of [.55, 1.05]) board.tube([[-h + .04, y, -h + .04], [h - .04, y, -h + .04]], .03, OCHRE, 6); board.tube([[0, 0, h + .05], [0, 2.5, h + .05]], .035, IRON, 6);
  // the deck's gate: it stands in the gap while the lift is away, and sinks under the boards when the lift is there
  const gate = new Shape(), gap = LIFT.half + .15, gateAt = by(FIVE, DECK.u0, LIFT.v, LIFT.top); let sunk = 0; for (const y of [.55, 1.1]) gate.tube([[0, y, -gap], [0, y, gap]], .035, RED, 6, true); for (const z of [-gap + .05, 0, gap - .05]) gate.tube([[0, .1, z], [0, 1.1, z]], .025, RED, 6);
  // a blade's shadow: soft at both sides and both ends, so that it lies on the boards and is no strip of paint
  const dark = new THREE.MeshBasicNodeMaterial({ color: 0x05070c, transparent: true, depthWrite: false }), soft = (x: ReturnType<typeof uv>['x'], by: number) => smoothstep(0, by, x).mul(smoothstep(0, by, x.oneMinus())); dark.opacityNode = soft(uv().x, .42).mul(soft(uv().y, .16)).mul(.72);
  const flat = new THREE.PlaneGeometry(2.3, 16).rotateX(-Math.PI / 2), shade = new THREE.Mesh(flat, dark); shade.renderOrder = 2; shade.name = 'the shadow of a blade';
  // chaff and paper that only the gust shows
  const N = 26, bit = new THREE.PlaneGeometry(.075, .05), pale = new THREE.MeshBasicNodeMaterial({ color: 0xcdb98c, side: THREE.DoubleSide }), chaff = new THREE.InstancedMesh(bit, pale, N), at = new THREE.Matrix4(), flown = Array.from({ length: N }, (_, i) => (i * .618) % 1); chaff.frustumCulled = false; chaff.name = 'chaff';
  // sparks: a burst from the anvil at every blow, and now and then one that rises out of the coals
  const S = 18, bead = new THREE.BoxGeometry(.011, .011, .05), hot = new THREE.MeshBasicNodeMaterial({ color: new THREE.Color(6, 2, .3) }), sparks = new THREE.InstancedMesh(bead, hot, S), way = new THREE.Vector3(), size = new THREE.Vector3(); sparks.frustumCulled = false; sparks.name = 'sparks of the forge'; let since = 9, blows = 0, had = 0, coals = 0;
  return {
    wheels, things: [shade, chaff, sparks],
    movers: [
      ...ENGINES.map((e, i) => ({ shape: wheel(), at: (_: number, m: THREE.Matrix4): void => { q.setFromAxisAngle(UP, e.turn * RAD).multiply(r.setFromAxisAngle(OUT, -wheels[i]!.turned)); m.compose(p.set(...by(e, 0, BEFORE, HUB)), q, one); } })),
      { shape: lever, at: (_, m) => { q.setFromAxisAngle(UP, BRAKE.turn * RAD).multiply(r.setFromAxisAngle(new THREE.Vector3(1, 0, 0), (pulled - .5) * .9)); m.compose(p.set(BRAKE.x, ROAD + .55, BRAKE.z), q, one); } },
      // the leaf of the gate to the sixth engine's deck: bolted, or turned back against the parapet
      { shape: leaf(), at: (_, m) => { m.compose(p.set(GATE.x, SHELF, GATE.z + GATE.wide / 2), q.setFromAxisAngle(UP, ended ? 173 * RAD : 0), one); } },
      // the forge's hammer and its wheel, which engine five turns
      { shape: beam(), at: (_, m) => { m.compose(p.set(...BEAM_AT), q.setFromAxisAngle(SIDE, -lifted(five.beat, five.pace)), one); } }, { shape: pulley(), at: (_, m) => { m.compose(p.set(...PULLEY_AT), q.setFromAxisAngle(SIDE, five.turned * 5), one); } },
      { shape: gate, at: (_, m) => { m.compose(p.set(gateAt[0], gateAt[1] - sunk * 1.25, gateAt[2]), q.setFromAxisAngle(UP, FIVE.turn * RAD), one); } },
      { shape: board, at: (_, m) => { const c = ride ? drawn(ride.cars[0]!, 1) : { x: foot[0], y: foot[1], z: foot[2] }; m.compose(p.set(c.x, c.y, c.z), q.setFromAxisAngle(UP, FIVE.turn * RAD), one); } },
    ],
    draw(dt) {
      const beats = five.beat; since += dt; coals += dt; if (five.pace > .35 && passed(had, beats, FALLS)) { since = 0; blows++; } had = beats;
      for (let i = 0; i < S; i++) {
        const rises = i >= S - 4, life = rises ? 1.1 + (i % 3) * .3 : .32 + (i * 37 % 11) * .03, s = rises ? (coals + i * .77) % (life * 2.6) : since, a = i * 2.399 + (rises ? Math.floor((coals + i * .77) / (life * 2.6)) : blows) * 1.7, out = rises ? .12 : .6 + (i * 53 % 17) * .1, up = rises ? .75 : 1.1 + (i * 29 % 13) * .13, fall = rises ? .1 : 4.9, is = s < life;
        p.set(BEAM_AT[0] + (rises ? -.9 : 0) + Math.sin(a) * out * s, (rises ? ROAD + 1.02 : ROAD + .87) + up * s - fall * s * s, BEAM_AT[2] + (rises ? .24 : .9) + Math.cos(a) * out * s); way.set(Math.sin(a) * out, up - 2 * fall * s, Math.cos(a) * out).normalize(); sparks.setMatrixAt(i, at.compose(p, q.setFromUnitVectors(OUT, way), size.setScalar(is ? 1 - s / life * .7 : 0)));
      } sparks.instanceMatrix.needsUpdate = true;
      for (const w of wheels) if (w.id === 'six' && SIX.pace !== null) w.turned += STEP * SIX.pace * dt; else w.tick(dt); pulled += ((five.braked ? 1 : 0) - pulled) * Math.min(1, dt * 6); sunk += ((ride?.at === 1 ? 1 : 0) - sunk) * Math.min(1, dt * 8);
      const k = five.shadow, wind = five.gust; shade.visible = k !== null; if (k !== null) { shade.position.set(-231 + k * 9, ROAD + .035, -105); shade.rotation.y = (.5 - k) * .5; }
      for (let i = 0; i < N; i++) { flown[i] = (flown[i]! + dt * (.03 * five.pace + wind * .16 * (.7 + (i % 5) * .12))) % 1; const f = flown[i]!, up = .05 + (wind > .4 ? Math.abs(Math.sin(f * 19 + i)) * .8 : 0); q.setFromEuler(new THREE.Euler(f * 23 + i, i, f * 17)); chaff.setMatrixAt(i, at.compose(p.set(-224.6 - (i % 7) * .72, ROAD + up, -111 + f * 16), q, one)); } chaff.instanceMatrix.needsUpdate = true;
    },
    brakes(on) { five.braked = on; return true; },
    begin(game) {
      const { phys } = game.fight, belts = game.hero.catches.belts as Belt[], belt: Belt = { id: 'gust', a: { x: GUST.from[0], y: ROAD + .03, z: GUST.from[1] }, b: { x: GUST.to[0], y: ROAD + .03, z: GUST.to[1] }, half: GUST.half, speed: 0 }; belts.push(belt); const middle = { x: GUST.from[0], y: ROAD + 1.5, z: (GUST.from[1] + GUST.to[1]) / 2 }; const anvil = { x: BEAM_AT[0], y: BEAM_AT[1], z: BEAM_AT[2] + 1 }; let beat = five.beat, braked = five.braked; const tip = by(FIVE, 0, BEFORE, HUB - RADIUS), blade = { x: tip[0], y: tip[1], z: tip[2] }, brake = { x: BRAKE.x, y: ROAD + 1, z: BRAKE.z };
      const top = by(FIVE, LIFT.u, LIFT.v, LIFT.top), low = { x: foot[0], y: foot[1], z: foot[2] }, high = { x: top[0], y: top[1], z: top[2] }, own = ride = new Ride(phys, { id: 'engine lift', kind: 'lift', corners: [low, high], stops: [{ id: 'foot', at: low }, { id: 'deck', at: high }], yaw: FIVE.turn * RAD, speed: () => CLIMBS * five.pace, car: { boxes: [{ x: 0, y: -.1, z: 0, hx: h, hy: .1, hz: h }, { x: 0, y: .55, z: -h + .04, hx: h, hy: .55, hz: .04 }], doors: [], hx: h, hz: h } }); game.rides.rides.push(own);
      // (a stop's own gates are never taken out of the world again, so the deck has one of its own)
      const shut = phys.addStatic([{ x: gateAt[0], y: gateAt[1] + .55, z: gateAt[2], hx: .05, hy: .55, hz: gap, rot: { x: 0, y: Math.sin(FIVE.turn * RAD / 2), z: 0, w: Math.cos(FIVE.turn * RAD / 2) } }]);
      return { tick() { belt.speed = five.gust; 
        // first the blade is heard, then its shadow lies on the boards, then the gust comes. A wheel that hardly turns makes neither
        const now = five.beat; if (five.pace > .35) { if (passed(beat, now, HEARD)) game.sound('guandao_swing', blade); if (passed(beat, now, WIND[0])) game.sound('wind_rush', middle); if (passed(beat, now, FALLS)) game.sound('step_metal', anvil); } beat = now;
        if (braked !== five.braked) { braked = five.braked; game.sound('lever', brake); if (braked) game.sound('squeal', blade); }
        shut.collider(0).setEnabled(own.at !== 1); }, stop() { belts.splice(belts.indexOf(belt), 1); game.rides.rides.splice(game.rides.rides.indexOf(own), 1); phys.world.removeRigidBody(shut); for (const c of own.cars) { phys.platforms.delete(c.body); phys.world.removeRigidBody(c.body); } if (ride === own) ride = null; } };
    },
    end() { dark.dispose(); pale.dispose(); bit.dispose(); flat.dispose(); chaff.dispose(); bead.dispose(); hot.dispose(); sparks.dispose(); },
  };
}
