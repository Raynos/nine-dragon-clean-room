// Things one finds, opens or stops at: chests closed and open, boxes, parcels, a telescope, a street shrine with its offerings, lanterns on posts. The two iron
// chests and the cash box are our own (tools/look/catalogue/things.py), the rest is out of the art catalogue.
//
//   const props = await openFinds(), g = new Green();
//   g.at([0, 0, 0], 0, () => props.put(g, 'iron-chest'));
//   things.push(props.mesh(g));
//
// Origin: the middle of the foot, front to +z; `family-shelf` goes on a wall. `iron-chest-open` is the same chest: put it in the other's place; its body
// stays where it was, its lid leans back over .17 m more, so the origin lies .085 further back. The paper of the lanterns glows.
import * as THREE from 'three/webgpu';
import { attribute, cameraPosition, dot, float, mix, normalWorldGeometry, normalize, positionWorld, smoothstep, step, texture, uv, vec3 } from '../tsl';
import { bakeNoise } from '../noise';
import { bumpNormal } from '../surface';
import { once } from '../one-text';
import { opener, type PropFacts } from './catalogue';
import binUrl from './finds.bin?url';
import list from './finds.json';
import pageUrl from './finds.ktx2?url';

export type FindsName = keyof typeof list.props;
export const FINDS = list.props as unknown as Readonly<Record<FindsName, PropFacts>>;
export const openFinds = opener(FINDS, binUrl, pageUrl, 'finds');

/** A foundry mark struck between the screws. Use the spare blue channel of
 * this material's copy of the grain, leaving the city's shared tile intact. */
function foundry(): THREE.DataTexture {
  const tile = bakeNoise(), n = tile.image.width;
  const pen = typeof OffscreenCanvas === 'undefined' ? null : new OffscreenCanvas(n, n).getContext('2d');
  if (!pen || !tile.image.data) return tile;
  pen.scale(n / 256, n / 256);
  for (const [x, y, r] of [[128, 128, 111], [128, 128, 114], [102, 128, 36], [154, 128, 36]] as const) {
    pen.beginPath(); pen.arc(x, y, r, 0, Math.PI * 2); pen.strokeStyle = '#777'; pen.stroke();
  }
  pen.fillStyle = '#fff'; pen.fillRect(71, 36, 114, 44);
  pen.strokeStyle = '#222'; pen.strokeRect(73, 38, 110, 40);
  pen.textAlign = 'center'; pen.textBaseline = 'middle'; pen.fillStyle = '#111';
  pen.font = 'bold 20px "Songti TC", "PingFang TC", "Noto Serif CJK TC", serif';
  pen.fillText('九龍光學', 128, 52);
  pen.font = 'bold 12px Georgia, serif';
  pen.fillText('NINE DRAGON', 128, 70);
  pen.fillStyle = '#ccc'; pen.font = 'bold 16px Georgia, serif';
  pen.fillText('Nº 4271', 128, 201);
  const bits = pen.getImageData(0, 0, n, n).data, pixels = tile.image.data.slice();
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const from = ((n - 1 - y) * n + x) * 4;
    // Staggered dimples from the casting die under the inscription.
    const pit = y % 4 < 2 && (x + (y % 8 < 4 ? 0 : 2)) % 4 < 2 ? 41 : 0;
    pixels[(y * n + x) * 4 + 2] = pit + (bits[from]! - pit) * bits[from + 3]! / 255;
  }
  tile.image.data = pixels;
  return tile;
}

/** The viewer's cast housing and fittings in one draw. telescope.ts packs reflectance and finish in Green's usual channels. */
export function bronze(page: THREE.Texture): THREE.MeshStandardNodeMaterial {
  const m = new THREE.MeshStandardNodeMaterial(); m.name = 'old bronze';
  return Object.assign(m, once([bronze, page], () => {
    const tint = attribute('aTint', 'vec4'), wear = attribute('aWind', 'vec4');
    const paper = texture(page, uv()).rgb, dye = vec3(tint.b, wear.z, wear.w), edge = tint.g, open = tint.a;
    const glass = step(wear.x, .12), metal = wear.y, housing = step(tint.r, .24);
    const grain = foundry(), n = normalWorldGeometry, weight = n.mul(n);
    const weather = texture(grain, positionWorld.xy.add(positionWorld.zz.mul(.71)).mul(2.6)), p = positionWorld.mul(26);
    // A single projection smears the cast grain across the curved sides.
    const grit = texture(grain, p.yz).mul(weight.x).add(texture(grain, p.xz).mul(weight.y)).add(texture(grain, p.xy).mul(weight.z));
    const chips = edge.mul(smoothstep(.51, .81, grit.r.add(weather.g.sub(.5).mul(.63)))).mul(.7);
    const tarnish = smoothstep(.48, .91, weather.r.mul(.6).add(grit.a.mul(.25)).add(open.oneMinus().mul(.72))).mul(housing);
    const pigment = dye.mul(dye).mul(mix(vec3(1), paper.mul(1.34).add(.59).min(1.35), housing));
    const worn = mix(mix(pigment, vec3(.037, .092, .071), tarnish.mul(.62)), vec3(.42, .265, .104), chips);
    const finish = worn.mul(grit.g.mul(.36).add(.82)).mul(open.mul(.59).add(.41));

    // The dark stop sits behind a convex coated surface. As the observer
    // moves, the outer curve picks up the sky first and the centre last.
    const v = normalize(cameraPosition.sub(positionWorld));
    const sky = smoothstep(-.12, .35, n.y.mul(dot(n, v)).mul(2).sub(v.y));
    const disk = uv().mul(2).sub(1), radius = dot(disk, disk);
    const rim = smoothstep(.34, .73, radius).mul(smoothstep(1, .8, radius));
    const optics = dye.mul(dye).add(vec3(.018, .076, .085).mul(rim)).add(vec3(.041, .086, .126).mul(sky));
    const plate = step(tint.r.sub(.5).abs(), .2);
    const stamp = texture(grain, uv()).b.mul(plate).mul(grit.r.mul(.21).add(.79));
    const colorNode = mix(mix(finish, optics, glass), vec3(.032, .009, .003), stamp);
    const roughnessNode = wear.x.add(grit.r.sub(.5).mul(.22).add(tarnish.mul(.25)).sub(chips.mul(.13)).mul(glass.oneMinus())).add(stamp.mul(.12)).clamp(.05, .89);
    const metalnessNode = mix(metal.mul(tarnish.mul(.75).oneMinus()), float(.74), chips).mul(stamp.oneMinus());
    const normalNode = bumpNormal(grit.a.mul(.000073).add(weather.g.mul(.00004)).sub(chips.mul(.00009)).mul(housing.add(plate)).sub(stamp.mul(.00047)));
    return { colorNode, normalNode, metalnessNode, roughnessNode, aoNode: open.mul(.62).add(.38) };
  }));
}
