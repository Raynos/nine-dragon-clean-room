// The cold edge that somebody has against the dark (row K28): a thin light from the sky on whatever of a body turns away from the
// lens, and a soft one from the side where the nearest lamp hangs. Both are in the bodies' own shading, so the rock behind them stays as dark as it is. One number for all of them.
//
// Cost: a few instructions in each body's own shader, no draw and no lamp more.
import * as THREE from 'three/webgpu';
import { diffuseColor, dot, float, mix, normalView, normalWorld, output, positionView, positionViewDirection, smoothstep, uniform, vec4 } from 'three/tsl';

/** what one body gets beyond the others: so many times the light from behind; and a soft light from the front and a little below, as if from signs down there (0 is none) */
export interface More { behind?: number; front?: number }

export class EdgeLight {
  /** how bright it is: 0 is none */
  readonly level = uniform(0);
  /** what is left of the edge within 2 m of the lens, where it would run along every fold as a white line; from 8 m on all of it */
  readonly close = uniform(1);
  /** the soft light: how much of it, and which way the lamp is */
  readonly soft = uniform(0); readonly to = uniform(new THREE.Vector3(0, 1, 0));
  /** a narrow light from behind, on hair, shoulders and blade: how strong (0 is none), its colour, and the way to it */
  readonly rim = uniform(0); readonly rimHue = uniform(new THREE.Vector3(1, 0.45, 0.2)); readonly rimWay = uniform(new THREE.Vector3(0, 1, 0));
  /** the light from the front for whoever has it (`More.front`): how much of it now, its colour, and the way to it */
  readonly low = uniform(0); readonly lowHue = uniform(new THREE.Vector3(1, 0.62, 0.5)); readonly lowWay = uniform(new THREE.Vector3(0, 0, 1));
  /** the soft light's colour (linear). A strong one has to be paler than a weak one, or it turns skin yellow */
  readonly softHue = uniform(new THREE.Vector3());
  /** the thin light's colour (linear) */
  readonly hue: THREE.Vector3;
  constructor(hue = 0x9dbcff, warm = 0xffb062) { const c = new THREE.Color(warm), h = new THREE.Color(hue); this.softHue.value.set(c.r, c.g, c.b); this.hue = new THREE.Vector3(h.r, h.g, h.b); }
  /** On everything of this body; again when it has got something new in its hand. With `more` for somebody dark before a dark city; asked again with other numbers, these count */
  on(body: THREE.Object3D, more?: More): void {
    body.traverse((o) => {
      const { material } = o as THREE.Mesh; if (!(o as THREE.Mesh).isMesh || !material) return; const all = (o.userData.edges ??= []) as Edge[]; let mine = all.find((e) => e.light === this);
      if (!mine) { if (all.length === SLOTS) all.shift(); all.push(mine = { light: this, own: new THREE.Vector2(1, 0) }); } if (more) mine.own.set(more.behind ?? 1, more.front ?? 0);
      for (const m of Array.isArray(material) ? material : [material]) shines(m as THREE.NodeMaterial, all.length);
    });
  }
}

/** One material serves many bodies, in one place after another: so the shading goes into it once, and whose light it is, and how much of it, is asked of every mesh as it is drawn
 *  (`mesh.userData.edges`). Written into the material for each place, one edge would lie on top of the last. Two at a time: in the tunnel the train has one beside the place's own */
interface Edge { readonly light: EdgeLight; readonly own: THREE.Vector2 }
const SLOTS = 2, has = new WeakMap<THREE.Material, number>(), NONE = new THREE.Vector2(1, 0), UP = new THREE.Vector3(0, 1, 0);
function shines(m: THREE.NodeMaterial, slots: number): void {
  if (!(m as { isNodeMaterial?: boolean }).isNodeMaterial || !('roughness' in m) || m.transparent) return;
  const open = (m as { openNode?: ReturnType<typeof float> }).openNode; // (hero/materials.ts: 0 inside a collar, where no sky reaches)
  for (let n = has.get(m) ?? 0; n < slots; n++) { const was = (m.outputNode ?? output) as typeof output; m.outputNode = vec4(was.rgb.add(open ? shade(n).mul(open) : shade(n)), was.a); m.needsUpdate = true; has.set(m, n + 1); }
}
const made: ReturnType<typeof shaded>[] = [], shade = (slot: number): ReturnType<typeof shaded> => made[slot] ??= shaded(slot);
function shaded(slot: number) {
  const edge = (o: THREE.Object3D | null | undefined): Edge | undefined => (o?.userData.edges as Edge[] | undefined)?.[slot];
  const num = (of: (l: EdgeLight) => number) => uniform(0).onObjectUpdate(({ object }) => { const e = edge(object); return e ? of(e.light) : 0; }), vec = (of: (l: EdgeLight) => THREE.Vector3) => uniform(new THREE.Vector3()).onObjectUpdate(({ object }) => { const e = edge(object); return e ? of(e.light) : UP; });
  const own = uniform(new THREE.Vector2(1, 0)).onObjectUpdate(({ object }) => edge(object)?.own ?? NONE), hue = vec((l) => l.hue), level = num((l) => l.level.value), close = num((l) => l.close.value), softly = num((l) => l.soft.value), to = vec((l) => l.to.value), softHue = vec((l) => l.softHue.value);
  const rim = num((l) => l.rim.value), rimHue = vec((l) => l.rimHue.value), rimWay = vec((l) => l.rimWay.value), low = num((l) => l.low.value), lowHue = vec((l) => l.lowHue.value), lowWay = vec((l) => l.lowWay.value);
  const away = dot(normalView, positionViewDirection).saturate().oneMinus(), up = normalWorld.y.mul(0.5).add(0.5).mul(0.55).add(0.45), sky = smoothstep(0.42, 0.95, away).mul(up).mul(level).mul(mix(close, float(1), smoothstep(2, 8, positionView.z.negate())));
  const faces = dot(normalWorld, to).mul(0.5).add(0.5).saturate(), soft = softHue.mul(diffuseColor.rgb.add(0.04)).mul(faces.mul(faces)).mul(softly);
  // (only what turns to it and away from the lens, so that no fold in the middle of a coat is drawn round; on black hair and steel it shines by itself)
  const back = smoothstep(0.42, 0.82, away).mul(smoothstep(0.02, 0.6, dot(normalWorld, rimWay))).mul(rim).mul(smoothstep(0.7, 2.2, positionView.z.negate())), more = own.x.sub(1).clamp(0, 1), before = dot(normalWorld, lowWay).mul(0.6).add(0.4).saturate(), front = lowHue.mul(diffuseColor.rgb.add(0.02)).mul(before.mul(before)).mul(low).mul(own.y);
  // (with more of it dark hair gains most and a white hem least)
  const hot = rimHue.mul(mix(diffuseColor.rgb.mul(1.8).add(0.22), diffuseColor.rgb.mul(0.9).add(0.5), more)).mul(back).mul(own.x);
  return hue.mul(sky).add(soft).add(hot).add(front);
}
