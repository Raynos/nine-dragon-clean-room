// What stands beside a railway, drawn in the scanned surfaces of the street kit (row K28). The train's page turns and moves the whole
// world past a camera that stands still, and the kit's paint reads the place in the world: dirt and joints would swim along the walls. So
// everything here is read in the scenery's own metres. And it brings its own light: the eight lamps nearest to him, one by one in every
// dot, so that in a tunnel each throws its pool and its glint on wet stone, and between them it's dark. No lamp of the scene falls on it.
//
// Cost: one program for all of it, eight lamps a dot (no shadow), about a draw for every 40 m of line.
import * as THREE from 'three/webgpu';
import { cameraPosition, cross, dFdx, dFdy, modelViewMatrix, normalLocal, normalView, normalWorldGeometry, overrideNodes, positionLocal, positionView, positionWorld, uniformArray } from 'three/tsl';
import { attribute, clamp, dot, float, length, max, mix, normalize, pow, smoothstep, step, texture, uniform, vec3, vec4 } from '../look/tsl';
import type { Weather } from '../look/scans/material';
import { scanMaterial, weather } from '../look/scans/material';
import { layerOf, type Scans } from '../look/scans/scans';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export const LAMPS = 8;
/** the surfaces a railway asks for */
export const RAIL_SCANS = ['rock-dark', 'paving-blocks', 'paving-granite', 'paving-slabs', 'concrete-dark', 'concrete-stained', 'concrete-cast', 'metal-flaking', 'metal-green', 'metal-sheet', 'metal-shutter', 'wood-dark', 'wood-planks', 'tile-white', 'tile-mosaic', 'tile-brown', 'plaster-mossy', 'plaster-pink', 'plaster-teal', 'roof-tin'] as const;
export interface Surfaces { scans: Scans; dirt: { streaks: THREE.Texture; noise: THREE.Texture }; /** the painted rooms, if the page has them (parts/panes.ts) */ rooms?: { rooms: THREE.Texture; shops: THREE.Texture } }

export class RailLight {
  /** where the eye is, and the way to the sun, in the scenery's own metres */
  readonly eye: N = uniform(new THREE.Vector3()); readonly way: N = uniform(new THREE.Vector3(0, 1, 0));
  readonly sky: N = uniform(new THREE.Color()); readonly ground: N = uniform(new THREE.Color()); readonly sun: N = uniform(new THREE.Color());
  readonly now: Weather = weather();
  private readonly at = Array.from({ length: LAMPS }, () => new THREE.Vector4()); private readonly hue = Array.from({ length: LAMPS }, () => new THREE.Vector4());
  private readonly lampAt: N = uniformArray(this.at); private readonly lampHue: N = uniformArray(this.hue);
  /** the lamps of this picture, nearest first; `k` how bright */
  set(lamps: readonly { at: THREE.Vector3; k: number; hue?: number }[]): void {
    const c = new THREE.Color(); for (let i = 0; i < LAMPS; i++) { const l = lamps[i]; if (!l) { this.hue[i].set(0, 0, 0, 0); continue; } this.at[i].set(l.at.x, l.at.y, l.at.z, 1); c.setHex(l.hue ?? 0xffc588); this.hue[i].set(c.r * l.k, c.g * l.k, c.b * l.k, 1); }
  }
  /** TSL: the kit's paint, read in the scenery's own metres */
  private own(n: N): N { return overrideNodes([[positionWorld, positionLocal], [normalWorldGeometry, normalLocal], [cameraPosition, this.eye]] as never, n) as N; }
  /** TSL: what light makes of a surface. `nv` its normal as the camera has it */
  lit(colour: N, rough: N, nv: N, open: N = float(1)): N {
    // (from the camera's frame back into the scenery's)
    const n: N = normalize((vec4(nv, 0) as N).mul(modelViewMatrix).xyz), P: N = positionLocal, V: N = normalize(this.eye.sub(P)), r: N = max(rough, 0.16), shine: N = clamp(float(2).div(r.mul(r).mul(r).mul(r)), 2, 500);
    let fall: N = mix(this.ground, this.sky, n.y.mul(0.5).add(0.5)).mul(open).add(this.sun.mul(max(dot(n, this.way), 0)).mul(open)), glint: N = vec3(0);
    for (let i = 0; i < LAMPS; i++) {
      const to: N = this.lampAt.element(i).xyz.sub(P), d: N = max(length(to), 0.05), L: N = to.div(d), hue: N = this.lampHue.element(i).xyz, near: N = smoothstep(15, 5, d).div(d.mul(d).add(0.7)), H: N = normalize(L.add(V));
      const face: N = max(dot(n, L), 0); fall = fall.add(hue.mul(near).mul(face)); glint = glint.add(hue.mul(near).mul(pow(max(dot(n, H), 0), shine)).mul(shine.add(8).mul(0.04)).mul(smoothstep(0, 0.2, face)));
    }
    return colour.mul(fall).add(glint.mul(0.05));
  }
  /** Any material of the kit (washing, leaves, panes), in the scenery's own metres and light. `rooms`: lit by that instead, as `(colour, own light, normal)` */
  wear(kit: THREE.MeshStandardNodeMaterial, o: { open?: N; rooms?: (colour: N, own: N, n: N) => N } = {}): THREE.MeshBasicNodeMaterial {
    const m = new THREE.MeshBasicNodeMaterial(), k = kit as N, map = k.map ? (texture(k.map) as N) : null, colour: N = k.colorNode ? this.own(k.colorNode) : map ? map.rgb : vec3(1), nv: N = k.normalNode ? this.own(k.normalNode) : normalView, own: N = k.emissiveNode ? this.own(k.emissiveNode) : vec3(0), shade: N = k.aoNode ? this.own(k.aoNode) : float(1);
    const n: N = normalize((vec4(nv, 0) as N).mul(modelViewMatrix).xyz), lit: N = o.rooms ? o.rooms(colour.mul(shade), own, n) : this.lit(colour, k.roughnessNode ? this.own(k.roughnessNode) : float(k.roughness), nv, o.open ?? float(1)).mul(shade).add(own);
    m.name = `${kit.name} beside the line`; m.colorNode = lit; m.side = kit.side; m.transparent = kit.transparent; m.depthWrite = kit.depthWrite; m.alphaTest = kit.alphaTest; if (map && kit.alphaTest) m.opacityNode = map.a; if (k.opacityNode) m.opacityNode = this.own(k.opacityNode); if (k.positionNode) m.positionNode = k.positionNode; return m;
  }
  skin(s: Surfaces): THREE.MeshBasicNodeMaterial {
    const kit = scanMaterial(s.scans, s.dirt, this.now), m = new THREE.MeshBasicNodeMaterial(), surf: N = attribute('aSurf', 'vec4'), rock: N = step(float(layerOf('rock-dark')).sub(0.5), surf.x.mul(255)).mul(step(surf.x.mul(255), float(layerOf('rock-dark')).add(0.5)));
    // (hewn stone breaks in faces: the net it is drawn on is coarse, and shaded smooth it would be a sack of flour)
    const facet: N = normalize(cross(dFdx(positionView), dFdy(positionView))), flat: N = facet.mul(mix(float(-1), float(1), step(0, dot(facet, normalView)))), n: N = normalize((this.own(kit.normalNode) as N).add(flat.sub(normalView).mul(rock.mul(0.85))));
    m.name = 'Rail skin'; m.colorNode = this.lit(this.own(kit.colorNode), this.own(kit.roughnessNode), n).mul(this.own(kit.aoNode)).add(this.own(kit.emissiveNode)); return m;
  }
}
