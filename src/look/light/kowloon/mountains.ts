import * as THREE from 'three/webgpu';
import { cameraProjectionMatrix, mx_noise_float } from 'three/tsl';
import { abs, cameraPosition, cameraViewMatrix, clamp, dot, fwidth, length, max, mix, normalGeometry, normalize, positionGeometry, smoothstep, vec3, vec4 } from '../../tsl';
import { channel, type Weather } from './channel';
import { rangeGeometry } from './range';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;

/** The high country behind the city, lit by the same sky as the flats.
 * Project into the narrow interval between the dome and the far shore.
 * The drawings share the far plane, so solid roofs reject all three. */
export function mountains(w: Weather, phone: boolean, reversed: boolean) {
  const m = new THREE.MeshBasicNodeMaterial({ depthWrite: false, fog: false, name: 'harbour, hills' });
  m.allowOverride = false;
  const p = positionGeometry;
  const clip = (cameraProjectionMatrix as N).mul(cameraViewMatrix.mul(vec4(p,1))).toVar('ridgeClip');
  m.vertexNode = vec4(clip.xy, reversed ? 0 : clip.w, clip.w);

  const view = p.sub(cameraPosition), distance = length(view), ray = view.div(distance);
  const n = normalize(normalGeometry);
  const zone = mx_noise_float(p.mul(vec3(.006,.009,.006))) as N;
  const scar = mx_noise_float(p.mul(vec3(.025,.042,.019))) as N;
  const width = length(fwidth(p));
  const tuft = (mx_noise_float(p.mul(.127)) as N).mul(smoothstep(29, 4, width));
  const elevation = smoothstep(140, 600, p.y);
  // Tall rounded patches of granite break through the cover on steep
  // faces. Lower, shallower gullies carry the darkest leaves.
  const bare = smoothstep(.45, .82, n.y.oneMinus().add(zone.mul(.25)).add(abs(scar).mul(.26))
    .add(elevation.mul(.12)).add(tuft.mul(.06))).toVar('exposedGranite');
  const leaf = mix(vec3(.042,.073,.062), vec3(.091,.126,.081), zone.mul(.64).add(.32));
  const boulder = vec3(.203,.189,.163).mul(scar.mul(.4).add(1));
  const paint = mix(leaf, boulder, bare).mul(tuft.mul(.31).add(1));
  const exposed = max(0,dot(n,w.sun));
  const wet = clamp(w.rain,0,1);
  const gain = mix(vec3(1.66,.73,.47),vec3(1.3,1.22,1.09), smoothstep(.22,.53,w.sun.y));
  const lit = gain.mul(exposed).mul(wet.mul(.61).oneMinus()).mul(1.49).add(n.y.mul(.39).add(.13));
  const arc = w.strike.xyz.sub(p);
  const near = max(0, dot(n,normalize(arc))).mul(.8).add(.2);
  const flash = w.strike.w.mul(near).div(dot(arc, arc).mul(1/(1350*1350)).add(1));
  const terrain = w.air.mul(lit).add(vec3(.72,.99,1.54).mul(flash)).mul(paint);

  // Rain fills the valley before it reaches a crest. A long westward
  // view picks up the sun along that same path, also behind a peak.
  const { haze, clarity, shore } = channel(w,ray,p,distance,elevation,wet,width);
  m.colorNode = mix(haze, mix(shore,terrain,smoothstep(0,12,p.y)),clarity);
  const mesh = new THREE.Mesh(rangeGeometry(phone), m);
  mesh.name = m.name; mesh.frustumCulled = false; mesh.renderOrder = 999.5;
  return mesh;
}
