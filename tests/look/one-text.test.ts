// Things made alike share one shader text: their nodes are the same ones, and each keeps its own picture.
import * as THREE from 'three/webgpu';
import { describe, expect, it } from 'vitest';
import { bronze } from '../../src/look/catalogue/finds';
import { once, twin } from '../../src/look/one-text';
import { boardMaterial } from '../../src/look/parts/boards';
import { weather } from '../../src/look/scans/material';
import type { SignAtlas } from '../../src/look/signs';

const key = (m: THREE.Material): string => m.customProgramCacheKey(), atlas = (): SignAtlas => ({ texture: new THREE.Texture() }) as unknown as SignAtlas;

describe('one shader text for all who are made alike', () => {
  it('makes a thing once for the same keys, in their order', () => {
    const a = {}, b = {}; let made = 0; const ask = (...by: object[]): number => once(by, () => ++made);
    expect([ask(a, b), ask(a, b), ask(b, a), ask(a), ask(a, b)]).toEqual([1, 1, 2, 3, 1]);
  });
  it('gives the boards of two districts one text and each its own words', () => {
    const noise = new THREE.Texture(), sky = weather(), one = atlas(), two = atlas(), a = boardMaterial(one, noise, sky), b = boardMaterial(two, noise, sky);
    expect(a).not.toBe(b); expect(key(a)).toBe(key(b)); expect(a.userData.picture).toBe(one.texture); expect(b.userData.picture).toBe(two.texture);
    expect(key(boardMaterial(atlas(), noise, weather()))).not.toBe(key(a));
  });
  it('looks the picture up in the material that is drawn', () => {
    const one = atlas(), two = atlas(), noise = new THREE.Texture(), sky = weather(), a = boardMaterial(one, noise, sky), b = boardMaterial(two, noise, sky), seen: { updateReference(s: unknown): unknown; updateValue(): void; node: { value: unknown } }[] = [];
    (a.colorNode as THREE.Node).traverse((n) => { if ((n as unknown as { isMaterialReferenceNode?: boolean }).isMaterialReferenceNode) seen.push(n as never); });
    expect(seen.length).toBeGreaterThan(0); for (const [m, t] of [[b, two], [a, one]] as const) for (const n of seen) { n.updateReference({ material: m }); n.updateValue(); expect(n.node.value).toBe(t.texture); }
  });
  it('lets a twin go without the others', () => {
    const page = new THREE.Texture(), by = [{}], a = twin(by, () => bronze(page)), b = twin(by, () => bronze(page)); let gone = 0; b.addEventListener('dispose', () => gone++); a.dispose();
    expect(a).not.toBe(b); expect(key(a)).toBe(key(b)); expect(a.name).toBe('old bronze'); expect(gone).toBe(0);
  });
});
