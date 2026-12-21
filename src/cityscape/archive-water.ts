// The two water bodies follow the physical pressure transfer. Cut around
// the dry stair wells even when the float chamber is completely full.
import * as THREE from 'three/webgpu';
import { Geo } from '../look/geo';
import { abs, attribute, cameraPosition, float, max, min, mix, normalize, positionGeometry, positionWorld, sin, smoothstep, uniform, vec3 } from '../look/tsl';
import { ARCHIVE } from '../places/stack/archive';
import { STAIR_WELLS } from '../places/stack/archive-fittings';

const bed = ARCHIVE.entry.y;
export function reservoirs(group: THREE.Group, phone: boolean) {
  const g = new Geo(), floor = new Geo(), t = uniform(0), west = uniform(1.32), east = uniform(.62);
  for (const [i, [a, b]] of [[4.25, 14.24], [14.24, 21.7]].entries()) {
    const [left, right] = STAIR_WELLS[i];
    g.color(i, 1, 1);
    floor.color(i, 1, 1);
    for (const [l, r, z0, z1] of [[a, b, -79.65, -73.4], [a, left, -73.4, -69.35], [right, b, -73.4, -69.35]]) {
      const w = r - l, d = z1 - z0, detail = phone ? 2 : 3.6;
      g.grid(Math.ceil(w * detail), Math.ceil(d * detail), (u,v,o) => o.set(l + w * u, 1, z1 - d * v), w, d);
      floor.grid(1, 1, (u,v,o) => o.set(l + w * u, .018, z1 - d * v), w, d);
      if (z1 === -69.35) g.grid(1, 1, (u,v,o) => o.set(l + w * u, v, z1), w, 1);
    }
    for (const x of [a, left, right, b]) g.grid(1, 1, (u,v,o) =>
      o.set(x, v, -69.35 - u * (x === a || x === b ? 10.3 : 4.05)), 4.05, 1);
  }
  const p = positionGeometry, c = attribute('aCol', 'vec4'), h = mix(west, east, c.x);
  const u = p.x.mul(2.713).add(p.z.mul(1.137)).add(t.mul(.888));
  const v = p.z.mul(4.873).add(p.x.mul(1.381)).sub(t.mul(.73));
  const r = sin(u.add(sin(v.mul(.27)))).add(sin(v).mul(.579));
  const rough = sin(v.mul(1.371).add(sin(u.mul(1.817).add(t.mul(.3))).mul(1.383)));
  const up = r.mul(.013).add(rough.mul(.007));
  const caustics = abs(rough.add(sin(u.mul(2.116).add(sin(v)).sub(t.mul(1.274)))));
  const glint = float(1).sub(smoothstep(.012, .109, caustics));
  const sheen = float(1).sub(abs(normalize(cameraPosition.sub(positionWorld)).y));
  const fresnel = sheen.mul(sheen), deep = smoothstep(.083, 1.292, h);
  const surface = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide });
  surface.name = 'Cistern • two pressure heads';
  surface.forceSinglePass = true;
  surface.positionNode = vec3(p.x, p.y.mul(h.add(up)), p.z);
  // A thin wavy band of light at each row of the lamps. Grazing
  // angles pick up the hanging bars while the bottom stays visible.
  const bar = max(float(0), sin(p.x.add(rough.mul(.08)).mul(2.25).sub(.541)).mul(.5).add(.5));
  const grate = smoothstep(.933, .999, bar).mul(min(float(1), r.add(.571).mul(.65).abs()));
  surface.colorNode = vec3(.012, .109, .142).add(vec3(.025, .17, .173).mul(r.mul(.24).add(fresnel)))
    .add(vec3(.554, .927, .89).mul(grate.mul(.13).add(fresnel.mul(grate).mul(.439))))
    .add(vec3(.245, .433, .37).mul(glint).mul(.284));
  surface.opacityNode = min(float(.953), deep.mul(.39).add(.163).add(fresnel.mul(.38)).add(grate.mul(.108)));
  const light = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false });
  light.name = 'Cistern • reflected working lights';
  light.colorNode = vec3(.083, .675, .536).mul(glint.mul(.667).add(.188));
  light.opacityNode = glint.mul(.269).add(.181).mul(deep.mul(.766).add(.234));
  const water = new THREE.Mesh(g.build(), surface), pool = new THREE.Mesh(floor.build(), light);
  water.position.y = pool.position.y = bed;
  pool.renderOrder = 1;
  water.renderOrder = 2;
  group.add(water, pool);
  return { t, west, east };
}
