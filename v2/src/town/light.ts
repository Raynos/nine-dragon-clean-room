// How the street's people stand in the day. The look knows where the sun is and which buildings keep it off a place
// (look/day.ts); here that is put on everybody's few materials, and on the one soft shadow each of them has. In shade their
// clothes keep a little of their own colour, or a bright street goes grey there. Set before a material's first frame: it
// is part of its shader.
import * as THREE from 'three/webgpu';
import { color, dot, float, length, max, min, positionGeometry, positionWorld, smoothstep, vec2, vec3, vertexColor } from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
/** what of the look's day is used here */
export interface Sunlight { /** towards the sun */ sunDir: any; /** 1 where it reaches `p`, 0 behind a building */ farAt(p: any, n: any, fine?: boolean): any; received(shadow: any): any }

/** how much of its own colour something keeps where no sun is */
const KEEPS = 0.2;

/** puts a thing of the street's into that light; a material it has seen is left as it is */
export function inLight(o: THREE.Object3D, sun: Sunlight): void {
  o.traverse((x) => {
    const mesh = x as THREE.Mesh, m = mesh.material as any;
    if (!mesh.isMesh || !m?.isNodeMaterial || !m.lights || mesh.name === 'eyeShade') return;
    mesh.receiveShadow = true;
    if (m.receivedShadowNode) return;
    m.receivedShadowNode = (s: any) => sun.received(s);
    const own = (m.colorNode ?? vertexColor()).rgb.mul(KEEPS);
    m.emissiveNode = m.emissiveNode ? m.emissiveNode.add(own) : own;
  });
}

/** somebody's height, and how far over the floor their shadow lies (m): the look's paving is 3 cm thick */
const TALL = 1.55, OVER = 0.05;
/** The soft shadows of everybody, one draw: dark under the feet, and away from the sun a long one where the sun reaches. */
export function shadows(most: number, sun: Sunlight | null): THREE.InstancedMesh {
  const size = sun ? 3.4 : 1.25, m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false });
  const p: any = (positionGeometry as any).xz, under = smoothstep(0.62, 0.1, length(p)).mul(sun ? 0.42 : 0.5);
  m.colorNode = sun ? color(0x0c0f18) : color(0x2a2a33);
  if (sun) {
    const d: any = sun.sunDir, tip: any = vec2(d.x, d.z).div(d.y).mul(-TALL), k: any = min(max(dot(p, tip).div(dot(tip, tip)), 0.04), 1), off = length(p.sub(tip.mul(k)));
    // (broad at the shoulders, narrow at the head and the feet, and softer the farther from the feet)
    const wide = float(0.13).add(smoothstep(0.1, 0.65, k).mul(0.13)).sub(smoothstep(0.78, 1, k).mul(0.14)), soft = k.mul(0.05).add(0.05);
    const cast = smoothstep(wide.add(soft), wide.sub(soft), off).mul(0.6).mul(sun.farAt(positionWorld, vec3(0, 1, 0), false));
    m.opacityNode = max(under, cast);
  } else m.opacityNode = under;
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2).translate(0, OVER, 0), m, most);
  mesh.count = 0; mesh.frustumCulled = false; mesh.name = 'shadows';
  return mesh;
}
