// A guard's trousers, boots and jacket make up the first part of the
// working mesh. They have no moving cloth. Prepare them with his face,
// before his plates, gear and personal fittings go on in hero.ts.
import { atOnce } from '../core/breath';
import { makeBody } from '../hero/body';
import { ClothGeo } from '../hero/cloth';
import { ClothSim } from '../hero/clothsim';
import { boots, coatUpper, sleeves, trousers, type Wardrobe } from '../hero/garments';
import { Geo } from '../hero/geo';
import { guard } from '../hero/guard';
import { resolveParams, TIERS } from '../hero/params';
import { buildRig } from '../hero/skeleton';
import type { Order } from './tailor';

export function cutUniform(o: Order) {
  const { outfit: out } = o;
  if (!out.guard || o.tier !== 'npc' || out.stripped || out.sword) return;
  const p = resolveParams(o.params, o.seed), tier = TIERS[o.tier];
  const rig = buildRig(p, out.boots.sole, tier.fingers), B = makeBody(rig, p, tier.q);
  const g = new Geo(), w: Wardrobe = { B, gear: g, out, cloth: new ClothGeo(), sim: new ClothSim(), sheets: [] };
  trousers(w);
  boots(w);
  coatUpper(w);
  sleeves(w);
  // The rest of the jacket is cut straight from these vertices.
  // Keep their precision until the final mesh goes to the GPU.
  const pack = (g: Geo, Float: Float64ArrayConstructor | Float32ArrayConstructor) => ({
    pos: new Float(g.pos), nrm: new Float(g.nrm),
    col: new Float(g.col), mat: new Float(g.mat),
    uv: new Float(g.uv), uv1: new Float(g.uv1),
    si: new Uint16Array(g.si), sw: new Float(g.sw), idx: g.verts <= 65536 ? new Uint16Array(g.idx) : new Uint32Array(g.idx),
  });
  // The plates and helmet go on after any cap or badge. Keep the two
  // cuts apart so garments inserted between them retain their indices.
  const kit = new Geo();
  atOnce(guard({ ...w, gear: kit }));
  return { cut: pack(g, Float64Array), plates: pack(kit, Float32Array), coat: w.coat, placket: w.placket, names: rig.names };
}

export type Uniform = NonNullable<ReturnType<typeof cutUniform>>;
