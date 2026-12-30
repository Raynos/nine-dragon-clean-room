// On a distant wall a bay can still be forty pixels wide, long after
// the solid frames and furniture have gone. Reconstruct the orientation
// of the numbered bays, including those on sloping and round towers.
import {
  Fn, If, abs, cameraPosition, dFdx, dFdy, dot, float, fract, max, min, mix,
  normalWorldGeometry, positionWorld, sign, smoothstep, step, vec2, vec3, vec4,
} from 'three/tsl';

/* eslint-disable @typescript-eslint/no-explicit-any */
type N = any;
interface Window {
  along: N; high: N; x0: N; x1: N; y0: N; y1: N; across: N;
  side: N; soft: N; hole: N; lamp: N; cell: N;
}

/** The intervening wall is 21 cm thick. A room can have dark reveals,
 * glass reflecting the sky and a lamp behind it, all at different depths. */
export function throughGlass(o: Window) {
  const p: N = positionWorld, n: N = normalWorldGeometry;
  const view: N = p.sub(cameraPosition).normalize().toVar();
  const dx: N = dFdx(p), dy: N = dFdy(p);
  const axis: N = dx.mul(dy.y).sub(dy.mul(dx.y));
  const increasing: N = sign(dFdx(o.along).mul(dy.y).sub(dFdy(o.along).mul(dx.y)));
  const facing: N = abs(dot(view, n)).min(1).toVar();
  const u: N = dot(view, axis).mul(increasing).div(max(axis.length(), 1e-8));
  const slope: N = vec2(u, view.y).div(facing.max(.09)).toVar();
  const origin: N = vec2(o.across.sub(o.x0.add(o.x1).mul(.5)).mul(2.9), o.high).toVar();
  const pane: N = origin.add(slope.mul(.21));
  const bleed: N = max(o.side.mul(2.9), o.soft).toVar();
  const edge: N = max(abs(pane.x).sub(o.x1.sub(o.x0).mul(1.45)), max(o.y0.sub(pane.y), pane.y.sub(o.y1)));
  const read: N = smoothstep(.34, .085, bleed).toVar();
  const glass: N = mix(float(1), smoothstep(bleed, bleed.negate(), edge), read).toVar();
  const sky: N = smoothstep(-.14, .33, view.y);
  const glare: N = sky.mul(.061).add(.015).add(facing.oneMinus().pow(4).mul(.18));
  const reflection: N = vec3(.61, .74, .94).mul(glare).mul(fract(o.cell.mul(61)).mul(.56).add(.72));
  const light: N = Fn(() => {
    const v: N = float(1).toVar(), ray: N = vec4(origin, slope).toVar();
    const condition: N = vec4(o.cell, read, o.lamp, o.hole).toVar();
    If(condition.y.mul(condition.z).mul(condition.w).greaterThan(.01), () => {
      const pick = (k: number): N => fract(condition.x.mul(k));
      const half: N = vec2(pick(421).mul(.5).add(1.22), 1.397);
      const start: N = ray.xy.sub(vec2(0, half.y));
      const end: N = half.sub(start.mul(sign(ray.zw))).div(max(abs(ray.zw), vec2(.0001))).toVar();
      const depth: N = pick(167).mul(2.24).add(1.8).toVar('roomDepth');
      const travel: N = min(depth, min(end.x, end.y)).max(0);
      const hit: N = vec3(ray.xy.add(ray.zw.mul(travel)), travel).toVar('roomHit');
      // Light from a pendant in the middle of the room, a cooler ceiling
      // bouncing some of it back, and cupboards against the end wall.
      const lamp: N = vec3(pick(73).sub(.5), 2.32, depth.mul(.56));
      const delta: N = hit.sub(lamp).toVar();
      const fall: N = float(3.15).div(dot(delta, delta).add(.83));
      const ceiling: N = smoothstep(2.59, 2.79, hit.y);
      const back: N = smoothstep(depth.sub(.15), depth, hit.z);
      const shelf: N = smoothstep(pick(149).add(1.05), .87, hit.y).mul(back);
      const rail: N = smoothstep(.12, .04, abs(hit.x.sub(pick(91).mul(1.7).sub(.85)))).mul(back);
      const dark: N = max(rail.mul(.54), shelf.mul(.72));
      const reflected: N = fall.mul(.87).add(.12).mul(dark.oneMinus()).mul(ceiling.mul(.63).add(1));
      // A run of books or pots on the near sill moves past the wall.
      const sill: N = ray.x.add(ray.z.mul(.47)), item: N = fract(sill.mul(3.9));
      const h: N = pick(433).mul(.41).add(.88);
      const pots: N = smoothstep(h.add(.1), h, ray.y.add(ray.w.mul(.47))).mul(step(.71, pick(319)))
        .mul(smoothstep(.43, .26, abs(item.sub(.5)))).mul(smoothstep(.86, .33, abs(sill)));
      v.assign(mix(float(1), reflected.mul(pots.mul(.79).oneMinus()), condition.y));
    });
    return v;
  })();
  return { glass, reflection, light };
}
