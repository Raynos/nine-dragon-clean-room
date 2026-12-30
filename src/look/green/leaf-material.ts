// What leaves are made of (row L12): one material for all that grows. Glossy above, dull below, and a leaf between the sun and the
// eye is lit through, yellower than it is from its lit side. The wind moves each leaf in the corner's own program.
//
//   const leaves = leafMaterial(await leafSheet(), { toSun });   add(green.build(), leaves.material);   each frame: leaves.wind(air.storm)
//
// `green.build()` must stand at the origin or in shared buffers (src/draw/shared.ts): the wind blows along the world's own axes.
import { common } from '../common';
import * as THREE from 'three/webgpu';
import { sheet } from '../sheet';
import { frontFacing, modelWorldMatrix, positionLocal } from 'three/tsl';
import { attribute, clamp, dFdx, dFdy, dot, float, fract, length, cameraPosition, max, mix, normalGeometry, normalView, normalize, positionView, positionWorld, pow, screenCoordinate, sin, smoothstep, step, texture, transformNormalToView, uv, vec2, vec3, vec4 } from '../tsl';
import type { CanvasLoad } from './canvas-load';
import type { Storm } from '../light/storm';
import awningUrl from './awnings.ktx2?url';
import clothUrl from './cloth.ktx2?url';
import creaseUrl from './creases.webp';
import wearUrl from './wear.webp';
import sheetUrl from './leaves.ktx2?url';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
export interface Leaves { material: THREE.MeshStandardNodeMaterial; wind(storm: Pick<Storm, 'now' | 'gust' | 'time'>): void }

export const leafSheet = (): Promise<THREE.Texture> => sheetOf(sheetUrl);
export const clothSheet = (): Promise<THREE.Texture> => sheetOf(clothUrl);
/** the painted canvas of market awnings (awning.ts), the slopes of its small creases, and what sixty summers did to it */
export const awningSheets = async (): Promise<{ paint: THREE.Texture; creases: THREE.Texture; wear: THREE.Texture }> => { const [paint, creases, wear] = await Promise.all([sheetOf(awningUrl, (t) => { t.anisotropy = 8; }), sheetOf(creaseUrl, (t) => { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; }), sheetOf(wearUrl, (t) => { t.anisotropy = 8; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; })]); return { paint, creases, wear }; };
const sheetOf = (url: string, own?: (t: THREE.Texture) => void): Promise<THREE.Texture> => sheet(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; own?.(t); });

/** Every light that three.js hands to a surface, with its shade in it already: what falls on the far side of the leaf comes through. */
class Through extends (THREE as N).PhysicalLightingModel {
  constructor(private readonly part: N) { super(); }
  direct(input: N, builder: N): void {
    const { lightDirection, lightColor, reflectedLight } = input;
    reflectedLight.directDiffuse.addAssign(lightColor.mul(max(dot(normalView, lightDirection).negate(), 0)).mul(this.part).mul(1 / Math.PI));
    super.direct(input, builder);
  }
}
class LeafMaterial extends THREE.MeshStandardNodeMaterial {
  part: N = null;
  static override get type(): string { return 'LeafMaterial'; }
  override setupLightingModel(): N { return new Through(this.part); }
}

/** The same for washing (washing.ts): dull, its own colour on both sides, and it swings further. `cloth` is given with clothSheet(). */
export const clothMaterial = (sheet: THREE.Texture, o: { toSun?: readonly [number, number, number] } = {}): Leaves => { const all = leafMaterial(sheet, { ...o, cloth: true, parts: [1.3, 2.3] }); all.material.name = 'washing'; return all; };
/** Old canvas (awning.ts): thick, dull, creased, and little light comes through it. It is held at the wall and the bar, so it hardly moves.
 *  Its creases are slopes on a sheet that repeats every 2 m; they fade where they are smaller than a point of the picture. `plain`: its shape alone, all in one chalk. */
/** the mean colour of wear.webp (linear), as tools/look/green/wear.py says it */
const WEAR = [.507, .406, .307] as const;
export function awningMaterial(sheets: { paint: THREE.Texture; creases: THREE.Texture; wear: THREE.Texture }, o: { toSun?: readonly [number, number, number]; calm?: number; plain?: boolean; load?: CanvasLoad; wet?: N } = {}): Leaves {
  const all = leafMaterial(sheets.paint, { ...o, cloth: true }), mat = all.material as LeafMaterial, back: N = float(1).sub(float(frontFacing as N).mul(2)); mat.name = 'awnings';
  // a cloth on the sheet is 3.9 m wide and half the sheet, and about 3.1 m high
  const st: N = uv(), P: N = positionView, far: N = smoothstep(6, 22, length(P)), crease: N = texture(sheets.creases, st.mul(vec2(3.9, 3.1))), /* (heavy canvas, .5 where an awning has 1: canvas.ts. It is thick and pulled tight: beside a lamp the awnings' small creases stood on it like burnt flakes) */ light: N = step(.75, attribute('aWind', 'vec4').z), slope: N = crease.rg.sub(.5).mul(mix(float(.32), float(1.2), light)).mul(mix(float(1), float(.35), far));
  // which way the sheet's right and its down lie here: from how it changes over the picture
  const px: N = dFdx(P), py: N = dFdy(P), ux: N = dFdx(st), uy: N = dFdy(st), turn: N = ux.x.mul(uy.y).sub(uy.x.mul(ux.y)).sign(), right: N = normalize(px.mul(uy.y).sub(py.mul(ux.y)).mul(turn)), up: N = normalize(py.mul(ux.x).sub(px.mul(uy.x)).mul(turn));
  const flat: N = transformNormalToView(normalGeometry); mat.normalNode = normalize(flat.sub(right.mul(slope.x)).add(up.mul(slope.y))).mul(back.negate());
  // no two are alike: each lies on another part of one sheet of old canvas (wear.webp), with its stains, runs and black corners. Where that is
  // pale the sun has bleached the stripes, and where it has a patch sewn on (its alpha) there are none
  const own: N = attribute('aWind', 'vec4').w, side: N = step(.5, fract(own.mul(5.3))).mul(2).sub(1), aged: N = texture(sheets.wear, vec2(fract(st.x.mul(2)).mul(.92).mul(side).add(own.mul(7.31)), fract(st.y.mul(2)).mul(.94).add(.03))), pale: N = dot(aged.rgb, vec3(.3, .59, .11)), sewn: N = smoothstep(.75, .85, aged.a), much: N = fract(own.mul(3.7)).mul(.45).add(.55).mul(mix(float(.7), float(1), light));
  const look = (c: N): N => { const grey: N = dot(c, vec3(.3, .59, .11)); return mix(mix(c, vec3(grey).mul(1.12).add(.05).mul(vec3(1.05, 1, .92)), smoothstep(.52, .8, pale).mul(fract(own.mul(9.1)).mul(.42).add(.04))), vec3(.6, .54, .43), sewn.mul(.9)).mul(mix(vec3(1), clamp(pow(aged.rgb.div(vec3(WEAR[0], WEAR[1], WEAR[2])), vec3(1.25)), .08, 1.2), much)); };
  // dirt and shade sit in the creases' hollows, their ridges are rubbed pale
  const worn: N = mix(mix(vec3(.82, .8, .77), vec3(.6, .57, .53), light), vec3(1.05), smoothstep(.02, .5, crease.b)); mat.roughnessNode = float(.86);
  if (o.plain) { mat.colorNode = vec3(.62, .58, .5); mat.part = vec3(.12); } else { mat.colorNode = look(vec3(mat.colorNode as N)).mul(worn).mul(.8); 
    // Heavy canvas (canvas.ts gives .5 where an awning has 1): the weave scatters what comes through. So it is paler and dimmer than the dye, and neither stains nor creases stand hard in it
    const through: N = vec3(mat.part), thin: N = look(through).mul(worn).mul(.5), grey: N = dot(through, vec3(.3, .59, .11)), heavy: N = mix(vec3(grey), through, .6).mul(mix(vec3(1), clamp(aged.rgb.div(vec3(WEAR[0], WEAR[1], WEAR[2])), .5, 1.2), .45)).mul(.24);
    mat.part = mix(heavy, thin, light); }
  if (o.load) {
    // Evaluate in world space even where the district was cut into
    // smaller buffers. A heavy sail (.5) and the fixed edges (1) stay put.
    const at: N = (modelWorldMatrix as N).mul(vec4(positionLocal, 1)).xyz;
    const press = (foot: N): N => {
      const d: N = at.sub(foot.xyz);
      return foot.w.mul(float(1).sub(smoothstep(.012, .49, dot(d, d))));
    };
    const depth: N = float(1).sub(attribute('aWind', 'vec4').z).mul(.4).mul(light);
    const load: N = press(common(o.load.left)).add(press(common(o.load.right)));
    mat.positionNode = (mat.positionNode as N).sub(vec3(0, depth.mul(clamp(load, -.3, 1.15)), 0));
    if (o.wet) {
      const wet: N = smoothstep(.25, .8, normalGeometry.y).mul(light).mul(o.wet);
      mat.colorNode = vec3(mat.colorNode as N).mul(float(1).sub(wet.mul(.18)));
      mat.roughnessNode = float(.86).sub(wet.mul(.33));
    }
  }
  if (o.toSun) mat.receivedShadowPositionNode = positionWorld.add(vec3(...o.toSun).mul(.02));
  return all;
}
/** `calm`, 0 to 1: how far the colours are held back, for a film that adds colour of its own (the sunny street: 1).
 *  `toSun`: the way to the sun. The shade on a leaf is asked a hand's breadth nearer the sun, or every leaf would shade its own far side. */
export function leafMaterial(sheet: THREE.Texture, o: { toSun?: readonly [number, number, number]; cloth?: boolean; /** m before the lens: gone, and whole */ parts?: readonly [number, number]; calm?: number } = {}): Leaves {
  const mat = new LeafMaterial({ side: THREE.DoubleSide }), tint: N = attribute('aTint', 'vec4'), how: N = attribute('aWind', 'vec4'), blow = common(new THREE.Vector3(1.2, 0, .8)), time = common(0);
  const paint: N = texture(sheet, uv()).rgb.mul(tint.rgb).mul(2), round: N = how.z, gloss: N = how.w, under: N = float(1).sub(float(frontFacing as N));
  // (a photograph of a leaf is brighter than the leaf)
  const own: N = paint.mul(o.cloth ? .95 : .7).toVar(), leafy: N = o.cloth ? float(0) : smoothstep(0, .02, own.y.sub(own.x)), pale: N = mix(own, vec3(dot(own, vec3(.3, .6, .1))).mul(vec3(1.05, 1.15, .8)), .35);
  mat.name = 'leaves'; mat.metalness = 0; mat.colorNode = mix(own, pale, under.mul(leafy));
  // far leaves are smaller than a point of the picture: there their shine would only glitter
  const away: N = smoothstep(5, 18, length(positionWorld.sub(cameraPosition)));
  mat.roughnessNode = mix(float(.9), float(.22), gloss.mul(mix(float(1), float(.45), under)).mul(mix(float(1), float(.45), away)));
  mat.normalNode = normalize(transformNormalToView(normalGeometry).mul(mix(float(1).sub(under.mul(2)), float(1), smoothstep(.3, .5, round))));
  mat.aoNode = mix(float(.35), float(1), tint.a);
  // light that has gone through a leaf has lost its blue and much of its red; a petal keeps its own colour
  mat.part = mix(own.mul(o.cloth ? .6 : 1.05), own.mul(vec3(1.7, 1.45, .45)), leafy).mul(mix(float(.35), float(1), tint.a));
  if (o.calm) { const c = o.calm, held = (n: N, k: number): N => mix(vec3(dot(n, vec3(.3, .6, .1))), n, 1 - .38 * c).mul(1 - k * c); mat.colorNode = held(vec3(mat.colorNode as N), .2); mat.part = held(vec3(mat.part), .4); }
  if (o.toSun) mat.receivedShadowPositionNode = positionWorld.add(vec3(...o.toSun).mul(.1));
  const beat: N = how.y.mul(6.283), at: N = positionLocal, slow: N = sin(time.mul(1.5).add(beat).add(at.x.mul(.9)).add(at.z.mul(.7))), quick: N = sin(time.mul(4.7).add(beat.mul(3)).add(at.y.mul(2.1)));
  mat.positionNode = at.add(blow.mul(how.x).mul(slow.mul(.6).add(quick.mul(.28)).add(.35)).mul(o.cloth ? .045 : .02)).add(vec3(0, 1, 0).mul(quick.mul(how.x).mul(clamp(length(blow), 0, 4)).mul(.004)));
  // a leaf close before the lens would fill a quarter of the picture: it goes in a fine grain between 1.7 m and 1 m (none is that near to a lamp, so shade keeps it)
  // (so does a sheet on a line, a little sooner, for it is wider; an awning is a roof, and stays)
  const parts = o.parts ?? (o.cloth ? null : [1, 1.7] as const); if (parts) { const spot: N = screenCoordinate.xy.floor(), grain: N = fract(float(52.9829189).mul(fract(dot(spot, vec2(.06711056, .00583715))))); mat.maskNode = smoothstep(parts[0], parts[1], length(positionView)).greaterThan(grain.mul(.98).add(.01)); mat.maskShadowNode = float(1).greaterThan(0); }
  return { material: mat, wind: ({ now, gust, time: t }) => { const w = Math.min(6, now.wind) * gust; (blow.value as THREE.Vector3).set(Math.cos(now.from) * w, 0, Math.sin(now.from) * w); time.value = t; } };
}
