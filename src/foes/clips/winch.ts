// The company's lift riggers (mission 7): the hook men and the winchman, their elite. The company's slate and pale band, but no helmet
// and no plates: a winch drum on the back, its line and a hook. For things.ts. The hook man says when he throws: a red rag goes up
// on his line, and what shows that is made here too (`signal`).
import * as THREE from 'three/webgpu';
import type { GangRole } from '../../hero/gang';
import { JACKET, band, overShoulder, singlet } from '../../hero/chest';
import { beltY, coatRing, type Outfit, type RGB, type Wardrobe } from '../../hero/garments';
import { MAT, type Ring, type Skin } from '../../hero/geo';
import { laid, pad } from '../../hero/guard';
import type { CreateOptions, Hero } from '../../hero/hero';
import { basis } from '../../hero/skeleton';
import type { Shown } from '../mind';

const hex = (h: number): RGB => [h >> 16, (h >> 8) & 255, h & 255].map((v) => (v / 255) ** 2.2) as RGB;
const SLATE = hex(0x6d8193), DUSK = hex(0x56636f), CARGO = hex(0x454c56), PITCH = hex(0x17181b), PALE = hex(0xf2f6f6), HIDE = hex(0x3b281c), RUBBED = hex(0x9b7550), IRON = hex(0x5a5f63), BRIGHT = hex(0xb9bec0), CABLE = hex(0x8c8f8d), YELLOW = hex(0xd9a520), INK: RGB = [0.014, 0.012, 0.012];

/** the winch on his back: a board, two flanges, the line wound between them, a crank. `r` the flanges' radius, `wide` between them (m, for somebody of 1.75 m) */
function winch(W: Wardrobe, r: number, wide: number, cranks: 1 | 2): void {
  const { B, gear: g } = W, s = B.s, M = B.rig.m, chestBone = B.rig.id.chest, on = (_p: THREE.Vector3, o: Skin): void => { o.one(chestBone); }, trunk = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); };
  const y = M.shY - 0.135 * s, back = coatRing(B, y), z = back.c.z - (back.rzb ?? back.rz) - (r + 0.03) * s, q = basis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
  // a strap over either shoulder, down to the belt in front
  for (const x of [-0.088, 0.088]) band(g, B, overShoulder(B, x, 0.02, 0.2, 0.026, 8), 0.021, 0.007, 6, trunk, (v) => (v < 0.05 || v > 0.93 ? RUBBED : HIDE));
  pad(g, laid(W).chest(0, y, 0.008 * s, true, 0.8), { w: 0.125 * s, h: 0.13 * s, n: 5, thick: 0.02 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: on, seg: 14 });
  const disc = (rows: readonly (readonly [number, number])[], seg: number, col: (x: number) => RGB, mat: number): void => {
    const m = g.mark(), rings: Ring[] = rows.map(([x, rad]) => ({ c: new THREE.Vector3(x * s, y, z), q, rx: rad * s, rz: rad * s, v: x, s: x }));
    g.tube(rings, seg, { mat, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), col: (ri, _i, _a, o) => { const c = col(ri.s!); for (let i = 0; i < 3; i++) o[i] = c[i]; } }); g.smooth(m);
  };
  const half = wide / 2, t = 0.012;
  // the line: turn beside turn
  const turns = 5, line: [number, number][] = []; for (let i = 0; i <= turns * 2; i++) line.push([-half + (wide * i) / (turns * 2), r * (i % 2 ? 0.74 : 0.69)]);
  disc(line, 14, (x) => { const k = 0.75 + 0.35 * Math.abs(Math.sin((x / wide) * turns * Math.PI)); return [CABLE[0] * k, CABLE[1] * k, CABLE[2] * k]; }, MAT.metal);
  for (const side of [-1, 1]) {
    disc([[side * half - t / 2, r * 0.97], [side * half - t / 2, r], [side * half + t / 2, r], [side * half + t / 2, r * 0.97]], 16, () => (side < 0 ? IRON : DUSK), MAT.metal);
    disc(side < 0 ? [[-half - 0.024, 0.03], [-half - 0.006, 0.034]] : [[half + 0.006, 0.034], [half + 0.024, 0.03]], 8, () => BRIGHT, MAT.metal);
    if (side < 0 && cranks < 2) continue;
    // the crank: an arm along the flange, a grip that stands out from it
    const m = g.mark(), x = side * (half + 0.026) * s, a = side * 0.9, u = new THREE.Vector3(0, Math.cos(a), Math.sin(a)), from = new THREE.Vector3(x, y, z), to = from.clone().addScaledVector(u, r * 0.78 * s), qa = basis(u, new THREE.Vector3(1, 0, 0));
    g.tube([from, to].map((c, i): Ring => ({ c, q: qa, rx: 0.006 * s, rz: 0.012 * s, n: 5, v: i })), 6, { mat: MAT.metal, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), col: (_r, _i, _a, o) => { for (let i = 0; i < 3; i++) o[i] = BRIGHT[i]; } });
    g.tube((side < 0 ? [0.05, 0] : [0, 0.05]).map((d): Ring => ({ c: to.clone().setX(to.x + side * d * s), q, rx: 0.0115 * s, rz: 0.0115 * s, v: d })), 7, { mat: MAT.leather, cap0: true, cap1: true, skin: (_r, _i, _a, p, o) => on(p, o), col: (_r, _i, _a, o) => { for (let i = 0; i < 3; i++) o[i] = YELLOW[i]; } });
    g.smooth(m);
  }
}
/** the company's pale band across the breast, and a tool pouch at his left hip */
function marks(W: Wardrobe): void {
  const { B, gear: g } = W, s = B.s, { chest, waist } = laid(W), trunk = (p: THREE.Vector3, o: Skin): void => { B.torsoSkin(p, o); }, y = beltY(B) - 0.01 * s;
  pad(g, chest(0, B.chestY + 0.02 * s, 0.006 * s), { w: 0.085 * s, h: 0.019 * s, n: 6, thick: 0.004 * s, mat: MAT.cloth, col: PALE, skin: trunk, seg: 10 });
  pad(g, waist(1.05, y - 0.03 * s, 0.028 * s), { w: 0.034 * s, h: 0.05 * s, n: 4, thick: 0.024 * s, mat: MAT.leather, col: HIDE, edge: RUBBED, skin: trunk, seg: 8 });
}

export type Rigger = GangRole & Pick<CreateOptions, 'fittings'>;
const work = (sleeve: number, more: Partial<Outfit> = {}): Outfit => ({
  coat: { col: SLATE, trim: CARGO, hem: 0.9, flare: 0.01, sleeve, sash: null, belt: HIDE }, trousers: CARGO, boots: { col: PITCH, top: 1.62, sole: 0.03 },
  bracers: null, scarf: null, hat: null, sword: false, hook: false, hair: { col: INK, style: 'short' }, held: null, ...more,
});
/** two at a time on the side walkways: sleeves rolled to the elbow, a small drum */
export const HOOKMEN: readonly Rigger[] = [
  { seed: 1401, params: { sex: 0, age: 30, neck: 0.012, height: 1.78, build: 0.15, muscle: 0.85, skin: 0.45, legRatio: 0, face: { jawWidth: 0.4, chin: 0.3, brow: 0.5, browTilt: 0.5, fat: -0.1, noseWidth: 0.4 } }, outfit: work(1.02), fittings: (W) => { marks(W); winch(W, 0.115, 0.17, 1); } },
  { seed: 1402, params: { sex: 0, age: 42, neck: 0.012, height: 1.71, build: 0.5, muscle: 0.8, skin: 0.52, legRatio: -0.1, face: { jawWidth: 0.7, chin: 0.1, brow: 0.7, browTilt: 0.4, fat: 0.3, noseWidth: 0.6 } }, outfit: work(1.02, { hair: { col: INK, style: 'bald' }, coat: { ...work(1.02).coat, col: DUSK } }), fittings: (W) => { marks(W); winch(W, 0.115, 0.17, 1); } },
];
/** their elite, one man: a head taller, bare arms, a drum as wide as his back with a crank on either side, a hook in each hand */
export const WINCHMEN: readonly Rigger[] = [
  { seed: 1403, params: { sex: 0, age: 45, neck: 0.016, height: 1.93, build: 0.75, muscle: 1, skin: 0.5, legRatio: -0.1, face: { jawWidth: 0.95, chin: 0.4, brow: 0.9, browTilt: 0.5, fat: 0.1, noseWidth: 0.7 } }, outfit: work(0.2, { stripped: true, hair: { col: INK, style: 'bald' } }), fittings: (W) => { singlet(W, SLATE, JACKET); marks(W); winch(W, 0.165, 0.27, 2); } },
];

const ROPE = new THREE.MeshStandardNodeMaterial({ color: 0xa7a9a4, roughness: 0.5, metalness: 0.4 }), RAG = new THREE.MeshStandardNodeMaterial({ color: 0xe0241a, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x5a0a06 });
/** how long the rag goes up (s), and how high over his hand it stands then (m) */
const UP = 0.22, HIGH = 1.05;
/** What the winch men show, by what their mind says (mind.ts, Shown). `stance` rag: the red rag runs up a line over the hand that throws next: his left, or his right once the left's hook has bitten. `spent`: the hook is out of
 *  his left fist, `gone`: out of the left or the right (its flight is yard/flying.ts's). `lines`, left hand and right: a hook has bitten there, and its line is taut from that fist to it. Call it in every picture, once his bones are placed */
export function signal(body: Hero, hooks: { L: THREE.Object3D; R?: THREE.Object3D }): (look: Shown | undefined, dt?: number) => void {
  const s = body.body.s, all = new THREE.Group(), cloth = new THREE.PlaneGeometry(0.42, 0.26, 8, 3), rag = new THREE.Mesh(cloth, RAG), rest = Float32Array.from(cloth.attributes.position.array as Float32Array);
  const rope = new THREE.CylinderGeometry(0.006, 0.006, 1, 5).translate(0, 0.5, 0), strung = (): THREE.Mesh => { const m = new THREE.Mesh(rope, ROPE); m.castShadow = true; m.frustumCulled = m.visible = false; all.add(m); return m; };
  const mast = strung(), hands = (['L', 'R'] as const).flatMap((side, i) => { const held = hooks[side]; if (!held) return []; const there = held.clone(); there.visible = false; all.add(there); return [{ side, i, held, there, line: strung() }]; });
  all.name = 'signal'; rag.castShadow = true; rag.frustumCulled = rag.visible = false; all.add(rag); body.group.add(all);
  const from = new THREE.Vector3(), to = new THREE.Vector3(), way = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0); let t = 0, life = 0;
  const fist = (side: 'L' | 'R'): THREE.Vector3 => body.group.worldToLocal(from.setFromMatrixPosition(body.sockets[`grip${side}`].matrixWorld));
  const taut = (m: THREE.Mesh): void => { const long = way.copy(to).sub(from).length(); m.position.copy(from); m.scale.set(1, Math.max(0.01, long), 1); m.quaternion.setFromUnitVectors(Y, way.normalize()); };
  const empty = (look: Shown | null | undefined, hand: number): boolean => !!(look?.gone ? look.gone[hand] : look?.spent && !hand);
  return (look, dt = 1 / 60) => {
    for (const h of hands) {
      const at = look?.lines?.[h.i]; h.line.visible = h.there.visible = !!at; h.held.visible = !at && !empty(look, h.i);
      if (at) { fist(h.side); body.group.worldToLocal(to.set(at.x, at.y, at.z)); taut(h.line); h.there.position.copy(to).addScaledVector(way, -0.12 * s); /* (its iron points on, the way it flew) */ h.there.quaternion.setFromUnitVectors(DOWN, way); }
    }
    const next = hooks.R && look?.lines?.[0] ? 1 : 0, up = look?.stance === 'rag' && !empty(look, next); /* (his stance lasts until the blow is over, the rag only until its hook flies) */ life += dt; t = up ? t + dt : 0; rag.visible = mast.visible = up; if (!up) return;
    const k = Math.min(1, t / UP); fist(next ? 'R' : 'L'); to.copy(from).addScaledVector(Y, HIGH * s * k * (2 - k)); to.z += 0.12 * s * k; taut(mast);
    // (it hangs from the line by its short side and beats)
    const p = cloth.attributes.position; for (let i = 0; i < p.count; i++) { const x = rest[i * 3] + 0.21, y = rest[i * 3 + 1]; p.setXYZ(i, x * (0.93 + 0.07 * Math.sin(y * 47)), y * (1 - 0.5 * x) - 0.14 * x * x, 0.15 * x * Math.sin(x * 13 - life * 21 + y * 3)); } p.needsUpdate = true; cloth.computeVertexNormals();
    rag.position.copy(to).addScaledVector(Y, -0.13); rag.scale.setScalar(Math.min(1, 0.35 + t / UP));
  };
}
