import { expect, it } from 'vitest';
import type { BufferGeometry } from 'three/webgpu';
import { advancingRing, dashField, extent, fillRing, onSpot, outlineOf, sector, warningInk } from '../../src/combat/warning';
import { KIND_IDS, KINDS, type Attack } from '../../src/foes/data';
import { VARIANTS, variantKind, type VariantId } from '../../src/foes/variants';

const kinds=[...KIND_IDS.map(id=>KINDS[id]),...Object.keys(VARIANTS).map(id=>variantKind(id as VariantId))];
const attacks=kinds.flatMap(k=>k.attacks);
function points(g:BufferGeometry) {
  const pos=g.getAttribute('position'), uv=g.getAttribute('uv');
  expect(pos.count).toBe(uv.count);
  expect(g.index?.count).toBeGreaterThan(0);
  return Array.from({length:pos.count}, (_,i) => ({
    d:Math.hypot(pos.getX(i),pos.getZ(i)), x:pos.getX(i), v:uv.getY(i), u:uv.getX(i),
  }));
}

it('bounds both outlines by the actual attack and leaves any safe centre clear', () => {
  const floor=attacks.filter(a=>!['shot','pull','mark'].includes(a.strike));
  expect(floor.some(a=>a.inside)).toBe(true);
  for (const a of floor) for (const lock of [false,true]) {
    const inner=onSpot(a)?0:a.strike==='call'?1.44:a.inside??0;
    const edge=points(outlineOf(a,lock));
    const radius=edge.map(p=>a.strike==='dash'?Math.abs(p.x):p.d);
    expect(Math.max(...radius), a.id).toBeCloseTo(extent(a),4);
    expect(Math.min(...radius), a.id).toBeGreaterThanOrEqual(inner-.0001);
    expect(edge.every(p=>Number.isFinite(p.u) && (p.v===0||p.v===1)),a.id).toBe(true);
  }
  expect(points(dashField()).map(p=>p.v)).toEqual([0,1,0,1]);
});

it('keeps the inner rim still and the outer front continuous at every frame, even on reuse', () => {
  const sweep:Attack=attacks.find(a=>a.inside)!;
  const inner=sweep.inside!/extent(sweep);
  const base=sector(inner,1,sweep.arc??360), progress=advancingRing(base);
  const original=points(base);
  for (const t of [0,.34,.341,.348,.959,1,.002]) {
    fillRing(base,progress,t);
    const fill=points(progress);
    expect(fill.every(p=>Math.abs(p.d-(inner+(1-inner)*t*p.v))<.0001)).toBe(true);
  }
  expect(points(base)).toEqual(original);
});

it('uses single-pass translucent ink that never writes depth over the street', () => {
  const ink=warningInk();
  for(const layer of Object.values(ink)) {
    expect(layer.forceSinglePass && layer.transparent && !layer.depthWrite && layer.depthTest).toBe(true);
  }
  expect(ink.fixed.opacityNode).not.toBe(ink.edge.opacityNode);
});
