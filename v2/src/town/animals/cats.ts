import { MeshStandardNodeMaterial, Skeleton, SkinnedMesh } from 'three/webgpu';
import type { Shadows } from '../light';
import type { Vec } from '../../core/hook';
import { CatCoat } from './coat';
import { fur } from './fur';
import { CatRig } from './rig';
import { HOMES, type Home } from './homes';
import { paving, type Street } from './footing';
import { StreetCat, type Neighbourhood } from './prowl';

const near = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** The districts are far enough apart for one skeleton, one program and one draw.
 * Rehearse this mesh with the other residents, including on the phone tier. */
export class AlleyCats {
  private readonly rig = new CatRig();
  private readonly coat: CatCoat;
  readonly mesh: SkinnedMesh;
  private readonly local = new Map<Home, StreetCat | null>();
  current: StreetCat | null = null;
  rain = 0;

  constructor(
    private readonly city: Street,
    private readonly ready: (p: Vec) => boolean,
    private readonly small: boolean,
    private readonly inSight: (p: Vec) => boolean
  ) {
    const coat = (this.coat = new CatCoat(this.rig, small));
    const material = new MeshStandardNodeMaterial({ vertexColors: true, map: fur(), roughness: 0.86 });
    const body = (this.mesh = new SkinnedMesh(coat.geo, material));
    body.name = 'Shop cat';
    body.add(...this.rig.bones);
    body.updateMatrixWorld(true);
    body.bind(new Skeleton(this.rig.bones));
    body.castShadow = !small;
    body.receiveShadow = true;
    body.visible = false;
    body.position.y = -40;
    body.frustumCulled = false;
  }

  shadows(shade: Shadows, n: number) {
    const cat = this.current;
    if (!cat || !this.mesh.visible || cat.tuck > 0) return n;
    const { x, z } = cat.pos,
      y = cat.pos.y - (cat.pos.y > cat.place.y + 0.1 ? 0.035 : 0),
      a = cat.facing,
      s = Math.sin(a),
      c = Math.cos(a);
    n = shade.patch(n, x, y, z, a, 0.47, 0.83, 0.51 + 0.21 * cat.seat);
    if (!this.small)
      for (const l of this.rig.legs) {
        const p = this.rig.bones[l.paw].position;
        n = shade.patch(n, x + c * p.x + s * p.z, y, z - s * p.x + c * p.z, a, 0.118, 0.177, 0.71 * (1 - (p.y - 0.019) / 0.045));
      }
    return n;
  }

  frame(dt: number, eye: Vec, hero: Vec, vel: Vec, danger: readonly Vec[], people: Neighbourhood) {
    this.mesh.visible = false;
    let h: Home | undefined;
    for (const site of HOMES) {
      if (Math.abs(site.y - hero.y) > 6.7 || near(site, eye) > (this.small ? 17 : 22) || !this.ready(site)) continue;
      if (!h || near(eye, site) < near(eye, h)) h = site;
    }
    if (!h) {
      this.current = null;
      return null;
    }
    if (!this.local.has(h)) {
      const places = paving(h, this.city);
      this.local.set(h, places.length > 1 ? new StreetCat(h, places, this.city) : null);
    }
    const c = (this.current = this.local.get(h) ?? null);
    if (!c) return null;
    // Substep a thin phone frame so a footfall never strides over the takeoff.
    for (let rest = Math.min(dt, 0.1); rest > 1e-5; rest -= 1 / 60) c.tick(Math.min(rest, 1 / 60), hero, vel, danger, people, this.rain);
    // Keep moving when behind us, so a quick turn finds the animal midway
    // through the same stride. Only skin, recolour and draw it inside the lens.
    if (near(c.pos, eye) < 0.45 || !this.inSight(c.pos)) return null;
    this.coat.dye(h.coat);
    this.rig.pose(c);
    const model = this.mesh;
    model.position.copy(c.pos);
    const tilt = c.tilt,
      offset = 0.202 * Math.sin(tilt);
    model.position.y += (c.pos.y > h.y + 0.1 ? 0.002 : 0.028) + 0.202 * (1 - Math.cos(tilt));
    model.position.x += Math.sin(c.facing) * offset;
    model.position.z += Math.cos(c.facing) * offset;
    model.rotation.set(-tilt, c.facing, 0, 'YXZ');
    model.visible = true;
    return c;
  }
}
