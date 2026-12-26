// The pale light of the open sky over a deep street, on people: from above and from the far end, so that whoever stands in
// the middle has an edge of light and does not go black. Cloth is so dark that a scene's few lamps leave nothing of it.
import * as THREE from 'three/webgpu';
import { attribute, cameraWorldMatrix, float, mix, normalize, normalView, positionGeometry, positionView, positionViewDirection, positionWorld, sin, smoothstep, uniform, vec3, vec4 } from 'three/tsl';

/** the sky's colour, and how much of it reaches them; from where; and how much runs along the edges */
export const SKY = { /** the line along whoever has the open end of the street behind them */ rim: uniform(0.7), /** how wet the hems are, 0 to 1 */ hems: uniform(1), /** how much deeper this light sees the folds than the lamps do */ folds: uniform(0.35), colour: uniform(new THREE.Color(0.62, 0.84, 1)), much: uniform(0), from: uniform(new THREE.Vector3(0.15, 0.72, -0.68)), edge: uniform(0.9), around: uniform(0.35) };

/** The lit shops on both sides of a street that runs along z: how far the fronts are from its middle (m), how bright they are, their two colours */
export const SHOPS = { /** how much light comes from behind the lens */ front: uniform(0.62), half: uniform(6.4), much: uniform(0), warm: uniform(new THREE.Color(1, 0.56, 0.24)), neon: uniform(new THREE.Color(1, 0.3, 0.62)) };

/** The air of a sunny street: from 18 m on people lose a little of their colour to it, and get a little of the sky's: `much` of it at 50 m */
export const AIR = { colour: uniform(new THREE.Color(0.4, 0.5, 0.64)), much: uniform(0.36) };
/* eslint-disable @typescript-eslint/no-explicit-any */
export function dayAir(m: THREE.Material): void {
  const n = m as any, far: any = smoothstep(18, 50, (positionView as any).z.negate()).mul(AIR.much), glow: any = (vec3 as any)(AIR.colour).mul(far);
  n.colorNode = n.colorNode.mul(far.oneMinus()); n.emissiveNode = n.emissiveNode ? n.emissiveNode.add(glow) : glow;
}
/** TSL: whether the shops have power at a place, 0 to 1 (CityAir.weather().power): when a district goes dark, so do its people. Set it before anybody is made */
export const POWER: { at: any } = { at: float(1) };
/** TSL: how much of the open sky there is at a place, 0 to 1. `city`: the big city says it when it opens (zone/city/open.ts). `now`: whoever is made meanwhile gets the sky's light by it, corner by corner of the body
 *  (nobody asks in any dot of the picture). Null: the same for everybody, `SKY.much`. Without it people on a stair deep in the city had the whole evening sky on them, and looked washed out against its walls (25 December 2026) */
export const OPEN: { city: ((p: any) => any) | null; now: ((p: any) => any) | null; /** so much of it the big city's people get under the whole sky. A number of their own: a mission's crowd that stands in the city as well writes `SKY.much` in every picture */ readonly much: any } = { city: null, now: null, much: uniform(0) };
let makers = 0;
/** whoever is made in there stands in the open city, and has the sky's light by the place. (Two crowds of it may be made at once: the last one done ends it) */
export function inCity<T>(does: () => T): T {
  const ends = (): void => { if (!--makers) OPEN.now = null; }; makers++; OPEN.now = OPEN.city; let made: T; try { made = does(); } catch (e) { ends(); throw e; }
  if (made instanceof Promise) made.then(ends, ends); else ends(); return made;
}
export function skyLight(m: THREE.Material, /** its points say what they are made of (hero/geo.ts, MAT) */ parts = false): void {
  const n = m as any, base: any = n.colorNode; let own: any = base.xyz ?? base;
  const much: any = OPEN.now ? OPEN.much.mul(OPEN.now(positionWorld).toVertexStage()) : SKY.much;
  if (parts) {
    const low: any = positionGeometry.y, damp: any = smoothstep(0.34, 0.2, low.add(sin(positionGeometry.x.mul(41)).mul(sin(positionGeometry.z.mul(33))).mul(0.05))).mul(smoothstep(1.5, 1.1, attribute('mat', 'float'))).mul(SKY.hems);
    own = own.mul(damp.mul(0.45).oneMinus()); n.colorNode = base.mul(damp.mul(0.45).oneMinus()); n.roughnessNode = (n.roughnessNode ?? float(0.9)).mul(damp.mul(0.55).oneMinus());
  }
  // the cloth's own folds and weave, which the smooth body under them knows nothing of: without them a coat is a painted tube
  const bent: any = n.normalNode ?? normalView, N: any = normalize(bent.add(bent.sub(normalView).mul(SKY.folds))), W: any = normalize((cameraWorldMatrix as any).mul(vec4(N, 0)).xyz);
  // (a sole has none at all: a line of light under a foot lifts it off the floor)
  // (leather and metal have the lamps' own shine: a bright edge on a thin strap is a dotted line)
  const kind: any = parts ? attribute('mat', 'float') : float(0), soft: any = smoothstep(1.5, 1.1, kind).add(smoothstep(4.5, 4.9, kind)).min(1).mul(0.88).add(0.12).mul(smoothstep(7.5, 7.9, kind).mul(smoothstep(8.5, 8.1, kind)).oneMinus());
  // (edges of light go by the body's outline: by the folds, every one of them would shine and a coat be foil)
  const outline: any = (normalView as any).dot(positionViewDirection).abs().oneMinus();
  const facing: any = W.dot(SKY.from).max(0), edge: any = outline.pow(3).mul(soft), up: any = W.y.mul(0.5).add(0.5);
  const light: any = facing.add(edge.mul(up).mul(SKY.edge)).add((SKY.around as any).mul(up.mul(0.7).add(0.3))), sky: any = (vec3 as any)(SKY.colour).mul(light).mul(much);
  // (an edge of wet cloth shines by itself, however dark it is dyed)
  const shops: any = (SHOPS.much as any).mul(POWER.at);
  let glow: any = own.mul(sky).add(sky.mul(edge).mul(0.035));
  // whoever stands between the lens and the pale end of the street has a line of it along hair, shoulder and sleeve
  const seen: any = (cameraWorldMatrix as any).mul(vec4(positionViewDirection as any, 0)).xyz, behind: any = smoothstep(0.55, 0.95, seen.z), brink: any = smoothstep(0.5, 0.97, outline);
  glow = glow.add((vec3 as any)(SKY.colour).mul(much).mul(SKY.rim).mul(parts ? 1 : 0.35).mul(brink).mul(behind).mul(soft).mul(up.mul(0.75).add(0.25)));
  // the row of fronts on either side: broad on what faces them, bright along shoulder, sleeve and hair. Here a kitchen, there a pink tube
  // ... and from the fronts he does not see, behind the lens, a little on everything
  // (soft, and paler than the fronts themselves: it has come off wet stone and a hundred walls. Backs are what one sees most of in a street)
  glow = glow.add(own.mul((mix as any)(vec3(SHOPS.warm as any), vec3(0.8, 0.86, 1), 0.55)).mul(shops).mul(W.z.mul(0.5).add(0.5).pow(1.5).mul(SHOPS.front).add(0.05)));
  const p: any = positionWorld, brim: any = outline.pow(2).mul(soft), low: any = float(1).sub(smoothstep(1.9, 3.4, p.y));
  for (const side of [-1, 1]) {
    const to: any = W.x.mul(side).add(W.y.mul(0.12)), far: any = (SHOPS.half as any).sub(p.x.mul(side)).max(0.4), near: any = float(1).div(far.mul(far).mul(0.09).add(1));
    const hue: any = mix(vec3(SHOPS.warm as any), vec3(SHOPS.neon as any), smoothstep(0.35, 0.95, sin(p.z.mul(0.61).add(side * 1.9)))), patch: any = sin(p.z.mul(1.43).add(side)).mul(0.3).add(0.7);
    const broad: any = to.add(0.15).max(0).mul(0.75), line: any = smoothstep(0.1, 0.8, to).mul(brim);
    glow = glow.add(hue.mul(shops).mul(near).mul(patch).mul(low).mul(own.mul(broad.add(line.mul(2.5))).add(line.mul(0.075))));
  }
  n.emissiveNode = n.emissiveNode ? n.emissiveNode.add(glow) : glow;
}
