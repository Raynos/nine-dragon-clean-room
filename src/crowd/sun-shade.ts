// The hard shadows of people who move, where the sun's own shadow picture is drawn only now and then (src/look/light/hour-light.ts: when the
// lens has gone 4 m). Every figure and all they carry is pressed flat along the sun into one small picture of the street from above; a clear
// sheet just over the paving is dark wherever that picture is, and only as far as the sun reaches that place. One draw a look, and one.
import * as THREE from 'three/webgpu';
import { Fn, float, positionWorld, smoothstep, texture, vec2, vec3, vec4 } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface Sunlit { renderer: THREE.WebGPURenderer; /** the way to the sun */ way: readonly [number, number, number]; /** the street from above: x and z, from and to (m) */ area: readonly [number, number, number, number]; /** TSL: how much sun reaches a place, 0 to 1 */ sun?: (p: any) => any }
const CELL = 0.016, HIGH = 0.022;

/** a point of the world pressed onto the paving, along the sun */
export const pressed = (p: any, way: readonly [number, number, number]): any => { const at: any = p.toVar(); return (vec3 as any)(at.x.sub(at.y.mul(way[0] / way[1])), 0, at.z.sub(at.y.mul(way[2] / way[1]))); };

export class SunShade {
  readonly mesh: THREE.Mesh; readonly material: THREE.Material;
  private readonly flat = new THREE.Scene(); private readonly above: THREE.OrthographicCamera; private readonly picture: THREE.RenderTarget;
  private readonly pairs: { own: THREE.Mesh; from: THREE.Mesh }[] = [];
  constructor(private readonly o: Sunlit) {
    const [x0, x1, z0, z1] = o.area, wide = x1 - x0, long = z1 - z0;
    this.picture = new THREE.RenderTarget(Math.round(wide / CELL), Math.min(4096, Math.round(long / CELL)), { depthBuffer: false, type: THREE.UnsignedByteType, format: THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
    this.picture.texture.anisotropy = 8;
    const c = (this.above = new THREE.OrthographicCamera(-wide / 2, wide / 2, long / 2, -long / 2, 0.1, 20));
    // (from above, its upper edge towards -z)
    c.position.set((x0 + x1) / 2, 10, (z0 + z1) / 2); c.rotation.set(-Math.PI / 2, 0, 0); c.updateMatrixWorld(true);
    const m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false }), p: any = positionWorld, at: any = (vec2 as any)(p.x.sub(x0).div(wide), p.z.sub(z0).div(long));
    // (never all of it: the sky still lights the stone. The picture's first row is the far end)
    const dark: any = smoothstep(0.25, 0.75, (texture(this.picture.texture, at) as any).r), sun: any = o.sun ? (Fn as any)(() => o.sun!(p))() : float(1);
    m.colorNode = vec4(0.012, 0.018, 0.032, 1); m.opacityNode = dark.mul(sun).mul(0.68);
    this.material = m;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, long).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, HIGH, (z0 + z1) / 2), m); this.mesh.name = 'shadows in the sun'; this.mesh.renderOrder = 1; this.mesh.frustumCulled = false;
  }
  get way(): readonly [number, number, number] { return this.o.way; }
  /** `from` throws a shadow from now on, drawn with this material: its points pressed flat (`pressed`) */
  add(from: THREE.Mesh, m: THREE.Material): void { const own = new THREE.Mesh(from.geometry, m); own.userData = from.userData; own.frustumCulled = false; this.flat.add(own); this.pairs.push({ own, from }); }
  /** before the street is drawn, once everybody is in their place */
  draw(): void {
    const { renderer } = this.o, was = renderer.getRenderTarget(), clear = renderer.getClearColor(_was), alpha = renderer.getClearAlpha(), mrt = renderer.getMRT();
    for (const { own, from } of this.pairs) own.visible = from.visible;
    renderer.setMRT(null); renderer.setRenderTarget(this.picture); renderer.setClearColor(0x000000, 1); renderer.render(this.flat, this.above);
    renderer.setRenderTarget(was); renderer.setClearColor(clear, alpha); renderer.setMRT(mrt);
  }
}
const _was = new THREE.Color() as any;
