import * as THREE from 'three/webgpu';
import { cameraProjectionMatrix, mx_noise_float } from 'three/tsl';
import { abs, attribute, cameraPosition, cameraViewMatrix, clamp, dot, fwidth, length, max, mix, normalGeometry, normalize, positionGeometry, smoothstep, vec2, vec3, vec4 } from '../../tsl';
import { channel, type Weather } from './channel';
import { rangeGeometry } from './range';
import { relays } from './relay';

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
  const lean = p.x.sub(p.y.mul(.32));
  const scar = mx_noise_float(vec3(lean,p.y,p.z).mul(vec3(.033,.014,.036)).add(zone.mul(.46))) as N;
  const width = length(fwidth(p));
  const tuft = (mx_noise_float(p.mul(.127)) as N).mul(smoothstep(29, 4, width));
  const elevation = smoothstep(140, 600, p.y);
  // Tall rounded patches of granite break through the cover on steep
  // faces. Lower, shallower gullies carry the darkest leaves.
  const bare = smoothstep(.50, .79, n.y.oneMinus().add(zone.mul(.34)).add(abs(scar).mul(.29))
    .add(elevation.mul(.17)).add(tuft.mul(.089))).toVar('exposedGranite');
  const leaf = mix(vec3(.022,.054,.046), vec3(.112,.137,.072), zone.mul(.64).add(.32));
  const joint = smoothstep(.06,.16,abs(scar.add(tuft.mul(.21))));
  const boulder = vec3(.228,.195,.172).mul(joint.mul(.43).add(.57)).mul(scar.mul(.51).add(1));
  const paint = mix(leaf, boulder, bare).mul(tuft.mul(.48).add(1));
  const horizon = attribute('aHorizon','vec4').toVarying();
  const shade = dot(horizon,horizon).mul(.25).toVar('blockedSky');
  const outward = normalize(p.xz);
  const along = dot(outward,w.sun.xz), across = dot(vec2(outward.y.negate(),outward.x),w.sun.xz);
  const toward = max(vec4(0),vec4(along.negate(),along,across.negate(),across));
  const skyline = dot(horizon,toward).div(max(.001,abs(along).add(abs(across))));
  const direct = smoothstep(-.055,.11,w.sun.y.sub(skyline));
  const exposed = max(0,dot(n,w.sun)).mul(direct);
  const wet = clamp(w.rain,0,1);
  const gain = mix(vec3(1.66,.73,.47),vec3(1.3,1.22,1.09), smoothstep(.22,.53,w.sun.y));
  const sky = mix(vec3(.28,.29,.32),vec3(.76,.83,.98),n.y).mul(shade.mul(.86).oneMinus());
  const lit = gain.mul(exposed).mul(wet.mul(.61).oneMinus()).mul(1.49).add(sky);
  const arc = w.strike.xyz.sub(p);
  const near = max(0, dot(n,normalize(arc))).mul(.8).add(.2);
  const flash = w.strike.w.mul(near).div(dot(arc, arc).mul(1/(1350*1350)).add(1));
  const terrain = w.air.mul(lit).add(vec3(.72,.99,1.54).mul(flash)).mul(paint);

  // Rain fills the valley before it reaches a crest. A long westward
  // view picks up the sun along that same path, also behind a peak.
  const { haze, clarity, shore } = channel(w,ray,p,distance,elevation,wet,width);
  // The bottom of a ravine shades the air just in front of the face.
  // Keep the atmosphere between separate islands and the water intact.
  const land = smoothstep(0,12,p.y);
  const relief = dot(n,w.sun).negate().mul(.48).add(n.y.oneMinus().mul(.39));
  const shadeAir = shade.mul(.56).add(relief.mul(.25)).add(bare.mul(-.064))
    .add(scar.mul(.039)).mul(land).mul(clarity.mul(1.94).min(1));
  const backlit = smoothstep(.33,.95,dot(ray,w.sun));
  const shadow = smoothstep(-.06,.12,skyline.sub(w.sun.y)).mul(backlit).mul(.20);
  const room = land.mul(clarity).mul(smoothstep(11500,3600,distance));
  const through = clarity.add(room.mul(clarity.oneMinus()).mul(shadow.add(.36)));
  const hills = mix(haze.mul(shadeAir.oneMinus()), mix(shore,terrain,land),through);
  const radio = horizon.rgb.mul(w.air.mul(.61).add(horizon.w.mul(horizon.w).mul(w.lamps).mul(3.6)));
  const towers = mix(haze.mul(.81),radio,clarity);
  m.colorNode = mix(hills,towers,n.y.negate().max(0));
  const mesh = new THREE.Mesh(rangeGeometry(phone,relays), m);
  mesh.name = m.name; mesh.frustumCulled = false; mesh.renderOrder = 999.5;
  return mesh;
}
