// The water of the main drain, drawn from flood.ts: a black sheet in the channel; and when it is let go a wave as high as his chest over the walkways, that bends
// over at the top and breaks white, throws spray at both walls and sends a thin white sheet ahead of it. Red lamps along the whole drain wake before it comes.
import { abs, cameraPosition, cross, dot, exp, float, mix, mx_noise_float, normalize, positionLocal, positionWorld, sin, smoothstep, time, transformNormalToView, uniform, uv, varying, vec2, vec3 } from 'three/tsl';
import * as THREE from 'three/webgpu';
import type { Extra, Game } from '../../../pages/one/types';
import type { Vec } from '../../core/hook';
import { Doorway } from '../../one/m3/where';
import { Flood, FULL, SWEEPS } from './flood';
import { DEEP, MAIN, v, type Lane } from './where';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type N = any;
/** m over the channel's floor: beside the channel, under the walkways and in their gaps, it never gets higher, and so never over a dry floor */
export const BRIM = 0.5;
const DROPS = 700, CLOUDS = 26;
/** the lane's own numbers, as the shader has them: one shader for all lanes */
interface Told { front: N; level: N; mid: N; half: N; crest: N }

/** where a point of the sheet (x, z in the world) lies now: x, m over the channel's floor, z. As Flood.over, with a crest that is not one ruled line */
function shape(p: N, { front, level, half, crest: tall }: Told): N {
  const x: N = p.x, z: N = p.y, t: N = time, d: N = z.sub(front).sub(sin(x.mul(1.9).add(t.mul(2.6))).mul(0.16)).sub(sin(x.mul(4.3).sub(t.mul(3.7))).mul(0.07)), crest: N = tall.mul(mx_noise_float(vec3(x.mul(1.2), t.mul(2.2), 3)).mul(0.16).add(0.95));
  const face: N = sin(d.div(0.7).clamp(0, 1).mul(Math.PI / 2)).pow(1.6).mul(crest.sub(0.03)).add(0.03), behind: N = exp(d.sub(0.7).max(0).div(-1.1)).mul(crest.sub(FULL)).add(FULL), ahead: N = smoothstep(-4.5, -0.2, d).mul(0.07).add(0.03);
  const runs: N = d.lessThan(0).select(ahead, d.lessThan(0.7).select(face, behind)), idle: N = level.mul(-DEEP * 0.85).add(0.03), h: N = front.greaterThan(1e3).select(idle, runs).add(sin(z.mul(2.1).add(t.mul(7))).mul(0.02).mul(level.add(0.3)));
  // (beside the channel it stays under the walkways; and its top leans over its foot)
  const side: N = float(1).sub(smoothstep(half.sub(0.65), half.add(0.3), abs(x))), lip: N = smoothstep(0.32, 0.7, d).mul(float(1).sub(smoothstep(0.75, 1.9, d))).mul(side).mul(0.62);
  return vec3(x, mix(h.min(BRIM), h, side), z.sub(lip));
}
function skin(told: Told): THREE.MeshStandardNodeMaterial {
  const { front } = told, m = new THREE.MeshStandardNodeMaterial({ roughness: 0.2, metalness: 0, side: THREE.DoubleSide }), at: N = vec2(positionLocal.x, positionLocal.z.add(told.mid)), here: N = shape(at, told), e = 0.05;
  m.positionNode = here.sub(vec3(0, 0, told.mid)); const p: N = varying(at), lies: N = varying(here), up: N = varying(cross(shape(at.add(vec2(0, e)), told).sub(here), shape(at.add(vec2(e, 0)), told).sub(here)));
  const t: N = time; let lean: N = vec2(0, 0);
  for (const [x, z, long, pace, tall] of [[0.2, 0.98, 1.3, -1.6, 1], [-0.5, 0.86, 0.7, -1.9, 0.8], [0.6, 0.8, 0.38, -2.2, 0.6]] as const) lean = lean.add(vec2(x, z).mul(sin(dot(p, vec2(x, z)).sub(t.mul(pace)).div(long).mul(6.283)).mul(tall * 0.07)));
  const rough: N = mx_noise_float(vec3(p.x.mul(9), p.y.mul(7), t.mul(4))).mul(smoothstep(-0.2, 0.3, p.y.sub(front))).mul(0.35);
  m.normalNode = normalize(transformNormalToView(normalize(normalize(up).add(vec3(lean.x.add(rough), 0, lean.y.sub(rough))))));
  // white where it breaks, torn into streaks the further back it lies; long threads up its face; and lace on the thin sheet that runs ahead
  const d: N = p.y.sub(front), fine: N = mx_noise_float(vec3(p.x.mul(17), p.y.mul(9).add(t.mul(9)), t.mul(3))).mul(0.4), torn: N = mx_noise_float(vec3(p.x.mul(5), p.y.mul(1.6).add(t.mul(3)), t.mul(1.5))).mul(0.5).add(fine);
  const top: N = smoothstep(0.26, 0.55, d).mul(float(1).sub(smoothstep(1.1, 7, d))).mul(1.35).add(torn).sub(0.4), threads: N = smoothstep(-0.05, 0.05, d).mul(float(1).sub(smoothstep(0.55, 0.75, d))).mul(mx_noise_float(vec3(p.x.mul(8), lies.y.mul(1.3).sub(t.mul(2)), 7)).mul(0.9).add(0.12).add(smoothstep(0.2, 0, d).mul(0.7)));
  const lace: N = smoothstep(-3.8, -0.3, d).mul(float(1).sub(smoothstep(-0.1, 0.1, d))).mul(float(1).sub(abs(torn).mul(3.2))).mul(0.95), white: N = d.greaterThan(-4).select(top.max(0).add(threads.max(0)).add(lace.max(0)).clamp(0, 1), 0);
  const eye: N = normalize(cameraPosition.sub(positionWorld)), black: N = mix(vec3(0.012, 0.018, 0.02), vec3(0.03, 0.04, 0.042), float(1).sub(eye.y.abs())), deep: N = mix(black, vec3(0.035, 0.07, 0.06), smoothstep(0.1, 0.9, lies.y).mul(0.8));
  m.colorNode = mix(deep, vec3(0.66, 0.7, 0.68), white); m.roughnessNode = mix(float(0.2), float(0.9), white); /* (between two lamps it is still seen that it is white) */ m.emissiveNode = vec3(0.058, 0.064, 0.062).mul(white); return m;
}
/** The water of a lane: it takes along whoever stands in it, him or them. `game`: as the lane's own metres see it (AtDoor); `door`: where they lie in the city, where the men stand */
export function water(game: Game, lane: Lane = MAIN, door: Doorway = new Doorway(), flood = new Flood(lane)): Extra & { flood: Flood } {
  const { from, to, half, wall, crest, reds: REDS } = lane, LONG = to - from, MID = (from + to) / 2, CHANNEL = half, CREST = crest, away = door.dir(0, -1), g = new THREE.Group(), front = uniform(1e4), level = uniform(0), foam = new THREE.MeshStandardNodeMaterial({ color: 0xc4cdca, roughness: 0.7 }), red = new THREE.MeshBasicNodeMaterial({ color: 0x200202 });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(wall * 2, LONG, Math.round(Math.max(24, wall * 5)), Math.round(LONG * 9)).rotateX(-Math.PI / 2), skin({ front, level, mid: uniform(MID), half: uniform(half), crest: uniform(crest) })); sheet.position.set(0, DEEP, MID); sheet.frustumCulled = false; g.add(sheet);
  const head = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.024, 0), foam, DROPS), m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), size = new THREE.Vector3(); head.frustumCulled = false; head.visible = false; g.add(head);
  // spray as mist: soft cards that turn to the lens
  const mist = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), card: N = uv().sub(0.5); mist.colorNode = vec3(0.3, 0.29, 0.26); mist.opacityNode = smoothstep(0.5, 0.05, card.length()).mul(mx_noise_float(vec3(card.mul(5), time.mul(1.4))).mul(0.6).add(0.5).clamp(0, 1)).mul(0.34);
  const cloud = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mist, CLOUDS); cloud.frustumCulled = false; cloud.visible = false; cloud.renderOrder = 4; g.add(cloud);
  // (whichever way he looks, and with the sound off, he sees one of them; and one red light goes along with him, so that walls, floor and men turn red round him)
  const bulb = new THREE.InstancedMesh(new THREE.SphereGeometry(0.085, 14, 10), red, REDS.length), light = new THREE.PointLight(new THREE.Color().setRGB(1, 0.12, 0.05), 0, 18, 1.4); REDS.forEach(([x, z], i) => bulb.setMatrixAt(i, m.makeTranslation(x, 3, z))); bulb.frustumCulled = false; g.add(bulb, light); game.scene.add(g);
  const taken = new Set<object>(); let t = 0, heard = false;
  return {
    flood,
    tick(dt) {
      const { fight } = game, { hero, fighter } = fight, p: Vec = door.from(hero.pos), go = flood.tick(dt);
      // the bell, and under it the water itself, louder and louder for as long as the lamps flash; then it bursts out, and roars past him
      if (flood.warns > 0 && !heard) { heard = true; game.sound('bell', v(0, 1.5, to + 3)); game.sound('water_comes', v(0, 0, Math.min(to, p.z + 9))); } if (go) { heard = false; taken.clear(); game.sound('water_runs', v(0, 0, Math.min(to, p.z + 4))); }
      if (flood.front === null) return;
      if (!taken.has(hero) && flood.takes(p)) { taken.add(hero); const share = Math.min(SWEEPS.share, (fighter.hp - 2) / fighter.maxHp); if (share > 0) fighter.scathe('water', share, { x: away.x, y: 0, z: away.z }, SWEEPS.knock, 'stagger'); }
      for (const f of fight.foes) if (f.alive && !taken.has(f) && flood.takes(door.from(f.pos))) { taken.add(f); f.hurl(away.x * SWEEPS.foe, away.z * SWEEPS.foe, SWEEPS.lift); }
    },
    draw(dt) {
      t += dt; const f = flood.front; front.value = f ?? 1e4; level.value = flood.level; head.visible = cloud.visible = f !== null; if (f !== null) {
        for (let i = 0; i < DROPS; i++) {
          // one in five rides on the crest, one in five goes up at the channel's edge and falls against the wall, the others are thrown ahead; each is drawn out along its way
          const a = i * 2.399, r = (i * 0.618) % 1, age = (t * 2.1 + i * 0.377) % 1, kind = i % 5; let x = -CHANNEL + r * CHANNEL * 2, y: number, z: number;
          if (kind === 0) { z = f + 0.35 + 0.5 * Math.sin(a * 5) * age; y = flood.over(z + 0.4) + 0.04 + 0.25 * age; } else if (kind === 1) { const s = i % 2 ? 1 : -1; x = s * (CHANNEL - 0.3 + age * (1.6 + 1.5 * r)); y = 1.1 + (2.2 + 1.8 * ((i * 0.731) % 1)) * age - 4 * age * age; z = f + 0.4 + r - age * 0.6; } else { z = f + 0.3 - age * 2.6; y = CREST * 0.85 + 1.3 * age * ((i * 0.31) % 1) - 2.9 * age * age; }
          at.set(x, Math.max(DEEP + y, Math.abs(x) > CHANNEL + 0.5 ? 0.02 : DEEP + 0.04), z); const s = (0.35 + 0.95 * ((i * 0.731) % 1)) * (1 - 0.6 * age); size.set(s, s * (kind === 1 ? 2 : 0.8), s * (kind > 1 ? 2.2 : 1.1)); head.setMatrixAt(i, m.compose(at, q, size));
        } head.instanceMatrix.needsUpdate = true;
        const turn = game.camera.quaternion; for (let i = 0; i < CLOUDS; i++) { const age = (t * 1.3 + i * 0.377) % 1, edge = i % 2, s = i % 4 > 1 ? 1 : -1, w = (0.7 + 1.5 * age) * (1 - age * 0.15); at.set(edge ? s * (CHANNEL + 0.2 + age * 1.7) : -1.6 + ((i * 0.618) % 1) * 3.2, DEEP + CREST * 0.8 + (edge ? 1.1 : 0.55) * age, f + 0.5 + age * (edge ? 0.7 : 1.6)); size.set(w, w * (edge ? 1.4 : 0.8), 1).multiplyScalar(age < 0.12 ? age / 0.12 : Math.min(1, (1 - age) * 3)); cloud.setMatrixAt(i, m.compose(at, turn, size)); } cloud.instanceMatrix.needsUpdate = true;
      }
      const on = flood.warns > 0 ? 0.5 + 0.5 * Math.sin(t * 18) : f !== null ? 1 : 0; red.color.setRGB(0.025 + 6 * on, 0.002 + 0.35 * on, 0.002 + 0.12 * on); light.intensity = (f === null ? 55 : /* (or the foam is red) */ 5) * on; light.position.set(0, 3.2, Math.max(from + 1, Math.min(to + 2.9, door.from(game.fight.hero.pos).z + 2)));
    },
    stop() { game.scene.remove(g); for (const o of [sheet, head, bulb, cloud]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } },
  };
}
