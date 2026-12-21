// The public stairwell fire has two independent fronts. The bucket line
// suppresses them in order. The umbrella rescue leaves both fronts active.
import * as THREE from 'three/webgpu';
import { STEPS_FIRE, type StepsFire } from '../chapter/steps-fire';
import { SQUARE_Y } from '../ground/atlas';
import { Geo, S, V3 } from '../look/geo';
import { bakeNoise } from '../look/noise';
import { abs, attribute, float, fract, length, mix, positionGeometry, sin, smoothstep, step, texture, uniform, vec2, vec3 } from '../look/tsl';
import { CONTROLS } from '../places/stack/steps';
import { BOTH, CIRCLE } from './hoist';

const BRASS = 0xb38549, RED = 0xad331f, STEEL = 0x3f4d4b, NIGHT = 0x211f21;

function flames(phone: boolean) {
  const g = new Geo(), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  const time = uniform(0), p = positionGeometry, f = attribute('aFace', 'vec4'), col = attribute('aCol', 'vec4');
  // Several tapered sheets around a common axis, with independent phase
  // and drift. Hot cores follow the inlet. The smoke peels off above it.
  for (let i = 0; i < (phone ? 5 : 8); i++) {
    const a = CIRCLE * i / 5, r = i ? 0.42 : 0.08;
    const h = 1.836 + Math.cos(i * 5.43) * 0.476;
    g.at(Math.cos(a) * r, 0.117, Math.sin(a) * r, a + 0.418);
    g.surf(S.tile).color(i * 0.234, 0, 0).grid(3, 10, (u, v, out) =>
      out.set((u - 0.5) * (1.287 - v * 0.69), h * v, Math.sin(v * Math.PI) * 0.148), 1, 1, true);
    if (i < 3) g.surf(S.rubber).grid(2, 8, (u, v, out) =>
      out.set((u - 0.5) * (1.897 + v * 1.824), 0.95 + v * 5.31, 0), 1, 1, true);
    g.pop();
  }
  g.surf(S.gold).grid(2, 2, (u, v, out) => out.set((u - .5) * 5.116, .044, (v - .5) * 5.116), 1, 1, true);
  for (let i = 0; i < (phone ? 11 : 24); i++) {
    const a = i * 3.429;
    g.surf(S.paper).color(i * 0.13831, 0, 0).at(Math.cos(a) * .872, 0, Math.sin(a) * .872, a);
    g.grid(1, 1, (u, v, out) => out.set((u - .5) * .031, v * 0.106, 0), 1, 1, true);
    g.pop();
  }
  const noise = bakeNoise(), t = time.add(col.r.mul(5.3));
  const fire = float(1).sub(step(5, col.w)), spark = step(14.5, col.w);
  const glow = step(12.5, col.w).sub(spark), ash = float(1).sub(fire).sub(spark).sub(glow);
  const cycle = fract(t.mul(.61)), drift = sin(p.y.mul(3.81).sub(t.mul(5.711))).mul(0.083).add(sin(t.mul(2.2)).mul(.046));
  const lift = fire.mul(p.y).mul(sin(t.mul(8.12)).mul(.144)).add(spark.mul(cycle).mul(3.817));
  m.positionNode = p.add(vec3(drift.mul(p.y).add(cycle.mul(spark).mul(0.493)), lift, drift.mul(p.y).mul(.618)));
  const uv = vec2(f.x.mul(.749).add(col.r), f.y.mul(.877).sub(t.mul(fire.mul(.509).add(.203))));
  const cloud = texture(noise, uv), q = abs(f.x.sub(.5)).mul(2);
  const density = cloud.r.mul(.844).add(cloud.g.mul(.39)).add(float(1).sub(f.y).mul(.887)).sub(q.mul(.893));
  const fireAlpha = smoothstep(.413, .653, density).mul(float(1).sub(smoothstep(.674, .986, f.y)));
  const fireColor = mix(vec3(2.28, .149, .016), vec3(4.781, 2.093, .29), smoothstep(.637, 1.47, density));
  const smokeAlpha = float(1).sub(smoothstep(.153, .954, q)).mul(smoothstep(0, .201, f.y))
    .mul(float(1).sub(smoothstep(.538, .981, f.y))).mul(smoothstep(.23, .761, cloud.r)).mul(.871);
  const smokeColor = mix(vec3(.035, .027, .029), vec3(.195, .173, .16), f.y);
  const pool = float(1).sub(smoothstep(.026, .486, length(f.xy.sub(.5))));
  m.colorNode = fireColor.mul(fire).add(smokeColor.mul(ash)).add(vec3(2.526, .677, .109).mul(spark.add(glow)));
  m.opacityNode = fireAlpha.mul(fire).add(smokeAlpha.mul(ash)).add(spark.mul(float(1).sub(cycle)))
    .add(glow.mul(pool).mul(sin(t.mul(8.81)).mul(.038).add(.211)));
  m.name = 'Bridge House • fire fronts, smoke and drifting sparks';
  return { geometry: g.build(), material: m, time };
}

function bucket(g: Geo) {
  g.hex(RED).lathe([[.139, 0], [.174, .049], [.216, .351], [.187, .361], [.143, .098]], 12);
  g.hex(BRASS).cyl(.219, .221, .027, 12, 0, .306, 0, 'y', false);
  g.hex(0x649d9c).cyl(.187, .188, .031, 12, 0, .284);
  g.hex(STEEL).tube(Array.from({ length: 13 }, (_, i) => {
    const a = i * Math.PI / 12;
    return V3(.214 * Math.cos(a), .306 + Math.sin(a) * .251, .031);
  }), .016, 5);
}

function pump(g: Geo) {
  g.hex(STEEL).post(.658, .169, .528);
  g.hex(RED).cyl(.211, .182, .744, 12, 0, .144);
  g.hex(NIGHT).cyl(.207, .212, .189, 12, 0, .847);
  for (const h of [.182, .391, .747, .936]) g.hex(BRASS).cyl(.226, .227, .053, 12, 0, h);
  g.hex(STEEL).tube([V3(0, .85, .071), V3(0, .853, .363), V3(0, .754, .436), V3(0, .665, .436)], .057, 7);
  g.hex(BRASS).tube([V3(-.492, .476, 0), V3(-.291, 1.181, 0), V3(0, 1.204, 0), V3(0, .973, 0)], .034);
  g.hex(RED).cyl(.051, .051, .331, 7, -.487, .483, -.166, 'z');
  g.hex(BRASS).cyl(.069, .069, .108, 7, 0, .573, .436);
}

export class StairFire {
  readonly group = new THREE.Group();
  private readonly flame;
  private readonly fires: THREE.Mesh[];
  private readonly pail: THREE.Mesh;
  private readonly cues: THREE.Mesh[];
  constructor(material: THREE.Material, phone: boolean) {
    this.flame = flames(phone);
    this.fires = STEPS_FIRE.sites.map(p => {
      const mesh = new THREE.Mesh(this.flame.geometry, this.flame.material);
      mesh.position.copy(p);
      this.group.add(mesh);
      return mesh;
    });
    const fittings = new Geo(), bucketMesh = new Geo(), rim = new Geo();
    // Scorched bamboo and scraps remain after a rescue. These sit
    // within the loose tread under the high branch, clear of its wheels.
    for (const site of STEPS_FIRE.sites) {
      fittings.at(site.x, site.y, site.z);
      for (let j = -4; j <= 4; j++) {
        fittings.at(.314 * Math.sin(j), .041, j * .113, j * .139);
        fittings.hex(j % 2 ? NIGHT : 0x613625).box(.787, .066, .079);
        fittings.hex(BRASS).box(.078, .074, .09, j * .043);
        fittings.pop();
      }
      fittings.pop();
    }
    const [x, y, z] = CONTROLS[3], [u, v, w] = CONTROLS[4];
    fittings.at(x, SQUARE_Y + y, z);
    fittings.hex(RED).post(.633, 1.075, .541);
    fittings.hex(NIGHT).post(.716, .18, .584, 0, .977);
    fittings.hex(RED).box(1.733, .493, .179, 0, 1.478, .093);
    for (const d of BOTH) {
      fittings.hex(STEEL).post(.062, .869, .059, d * .292, .832);
      fittings.at(d * .58, 0, .102); bucket(fittings); fittings.pop();
    }
    fittings.pop().at(u, SQUARE_Y + v, w); pump(fittings); fittings.pop();
    bucket(bucketMesh);
    this.pail = new THREE.Mesh(bucketMesh.build(), material);
    this.pail.position.set(x, SQUARE_Y + y, z + .429);
    this.group.add(this.pail, new THREE.Mesh(fittings.build(), material));
    rim.surf(S.emissive).color(0.458, 2.783, 1.789).tube(Array.from({ length: 29 }, (_, i) =>
      V3(.72 * Math.sin(i * CIRCLE / 28), .037, .72 * Math.cos(i * CIRCLE / 28))), .022, 5);
    const glow = rim.build();
    this.cues = [STEPS_FIRE.bucket, STEPS_FIRE.launch, STEPS_FIRE.refill, STEPS_FIRE.landing, STEPS_FIRE.refuge].map(p => {
      const mesh = new THREE.Mesh(glow, material);
      mesh.position.copy(p); this.group.add(mesh);
      return mesh;
    });
  }

  update(seconds: number, state: StepsFire['state']) {
    this.flame.time.value = seconds;
    for (const f of this.fires) f.visible = state.fires.some(p => Math.abs(p.x - f.position.x) < .1);
    this.pail.visible = state.phase !== 'bucket';
    const target = state.carrying ? -1 : state.phase === 'bucket' ? 2 : state.phase === 'glide' ? 3 + state.helped : -1;
    for (const [i, cue] of this.cues.entries()) {
      cue.visible = i === target || state.phase === 'warning' && i < 2;
      if (cue.visible) cue.scale.setScalar(1 + .094 * Math.sin(seconds * 4.33));
    }
  }
}
