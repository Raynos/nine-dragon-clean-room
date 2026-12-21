// Bind only to the player's Courier. The portrait uses this same rig, so a
// swap preserves the animator, the cloth simulation and the current pose.
import * as T from 'three/webgpu';
import { CHALLENGES, type Challenges } from '../chapter/challenges';
import { lookOf, SLOTS, type Gear, type Item } from '../game/items';
import { deliveryCase } from './delivery-case';
import { fittings } from './fittings';
import type { Hero } from './hero';
import { MAT } from './geo';

type Part = Hero['costume'][number]['part'] | 'sword';
interface Cut {
  part: Part;
  start: number;
  colour: T.BufferAttribute;
  original: Float32Array;
  mat: T.BufferAttribute;
}
interface Dressing {
  cuts: Cut[];
  items: (Item['base'] | undefined)[];
  grades: (number | undefined)[];
  shot: boolean;
  stripe: boolean;
  ribbon: boolean;
  medals: number;
  pieces?: T.SkinnedMesh;
}
const dressed = new WeakMap<Hero, Dressing>();
function measure(hero: Hero): Dressing {
  const cuts: Cut[] = [];
  const save = (mesh: T.Mesh, part: Part, start: number, end: number) => {
    const colour = mesh.geometry.getAttribute('color') as T.BufferAttribute;
    const mat = mesh.geometry.getAttribute('mat') as T.BufferAttribute;
    cuts.push({ part, start, colour, original: new Float32Array(colour.array.slice(start * 4, end * 4)), mat });
  };
  for (const range of hero.costume) {
    const mesh = hero.meshes.find(m => m.name === range.mesh);
    if (mesh instanceof T.Mesh) save(mesh, range.part, range.first, range.end);
  }
  if (hero.sword) save(hero.sword, 'sword', 0, hero.sword.geometry.getAttribute('color').count);
  const result = { cuts, items: [], grades: [], shot: false, stripe: false, ribbon: false, medals: 0 };
  dressed.set(hero, result);
  return result;
}

/** The cloth keeps its folds and shade. The red scarf, soles, blade edge
 * and the woven straw keep their own colours as the outfit changes. */
function dye(cut: Cut, gear: Gear) {
  const { part, start, original, mat, colour } = cut;
  const item = gear.worn[part === 'coat' || part === 'boots' ? part : part === 'scabbard' || part === 'sword' ? 'blade' : 'module'];
  const hat = item && (item.base === 'reed-hat' || item.base === 'opera-hat');
  const use = item && (part === 'hat' ? hat : part === 'bracers' ? !hat : true);
  colour.array.set(original, start * 4);
  if (item && use) {
    const look = lookOf(item), base = new T.Color(look.colour), edge = new T.Color(look.accent);
    // Stock kit uses its grade for both channels. The linings carry the
    // brighter dye and the body gets the same dye over dark indigo.
    if (look.colour === look.accent) base.multiplyScalar(0.24);
    for (let i = 0; i < original.length; i += 4) {
      const r = original[i], g = original[i + 1], b = original[i + 2], v = start + i / 4;
      const m = mat.getX(v);
      if (m === MAT.skin || m === MAT.sole || m === MAT.hair || m === MAT.glow) continue;
      const trim = m === MAT.metal || (part === 'coat' && r > b * 1.2);
      const tone = trim ? edge : base;
      let mix = 0.86, strength = 1;
      if (part === 'coat') strength = trim ? Math.min(1.05, r / 0.31) : Math.min(1.25, b / 0.061);
      if (part === 'sword' && b > r) mix = 0.22;
      if (part === 'boots' && !trim) strength = Math.min(1.2, 0.36 + 13 * r);
      if (part === 'hat' && m === MAT.straw) mix = item.base === 'opera-hat' ? 0.42 : 0.15;
      const a = mix * strength;
      colour.setXYZ(v, r * (1 - mix) + tone.r * a, g * (1 - mix) + tone.g * a, b * (1 - mix) + tone.b * a);
    }
  }
  colour.needsUpdate = true;
}

const challenges = Object.keys(CHALLENGES) as (keyof typeof CHALLENGES)[];

/** Safe to call once a frame. Inventory updates may mutate an item in place. */
export function dressCourier(hero: Hero, gear: Gear, shot: boolean, switchClean: boolean, ribbon = false, runs?: Pick<Challenges, 'best' | 'cosmetics'>): void {
  const c = dressed.get(hero) ?? measure(hero);
  if (shot !== c.shot) { deliveryCase(hero).carry(shot, 0); c.shot = shot; }
  // The reward list builds records, so request it only on a change. An
  // improved time for a medal already worn keeps the exact same geometry.
  let medals = 0;
  if (runs) for (let i = 0; i < challenges.length; i++) if (runs.best(challenges[i]) !== null) medals |= 1 << i;
  let changed = c.stripe !== switchClean || c.ribbon !== ribbon || c.medals !== medals;
  for (let i = 0; i < SLOTS.length; i++) {
    const current = gear.worn[SLOTS[i]];
    if (current?.base !== c.items[i] || current?.grade !== c.grades[i]) {
      c.items[i] = current?.base; c.grades[i] = current?.grade;
      changed = true;
    }
  }
  if (!changed) return;
  for (const cut of c.cuts) dye(cut, gear);
  const pieces = fittings(hero, gear, switchClean, ribbon, runs?.cosmetics);
  if (c.pieces) {
    hero.triangles -= (c.pieces.geometry.index?.count ?? 0) / 3;
    c.pieces.geometry.dispose();
    if (pieces.tris) {
      c.pieces.geometry = pieces.toGeometry();
      hero.triangles += pieces.tris;
    } else {
      c.pieces.removeFromParent();
      hero.meshes.splice(hero.meshes.indexOf(c.pieces), 1);
      c.pieces = undefined;
    }
  } else if (pieces.tris) {
    const source = hero.meshes.find(m => m.name === 'gear' || m.name === 'skin') as T.Mesh;
    c.pieces = hero.addSkinned(pieces, source.material as T.Material, 'fittings');
    c.pieces.castShadow = hero.shadows && hero.gone.value <= 0.5;
    c.pieces.layers.mask = source.layers.mask;
  }
  c.stripe = switchClean; c.ribbon = ribbon; c.medals = medals;
}
