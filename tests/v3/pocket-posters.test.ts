import * as THREE from 'three/webgpu';
import { expect, test, vi } from 'vitest';
import { Near } from '../../src/things/near';
import { Prints, printSkin, posted } from '../../src/things/prints';

function wall(warm: boolean, capacity = 32) {
  const sheet = new THREE.Texture(), noise = new THREE.Texture(), pieces = new Prints();
  sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8;
  pieces.puts('opera', [2, 3, 4], 1.3, 1.5, 0.4);
  const form = pieces.build(), m = printSkin(sheet, noise, warm);
  const near = new Near(m, { vertices: capacity, indices: 48, warm }, form, () => posted(m));
  const samples = () => {
    const inks = new Set<THREE.Texture>();
    for (const n of [m.colorNode, m.opacityNode, m.emissiveNode]) n!.traverse((node) => {
      if (node instanceof THREE.TextureNode && node.value !== noise) inks.add(node.value);
    });
    expect(inks.size).toBe(1);
    return [...inks][0]!;
  };
  return { sheet, samples, near, post: () => near.puts(1, form, new THREE.Matrix4(), []),
    end() { near.geometry.dispose(); form.dispose(); m.dispose(); } };
}

test('an empty phone wall compiles against one pixel and binds the full print before its first visible draw', () => {
  const { sheet, samples, near, post, end } = wall(true);
  const idle = samples(), off = vi.fn(), shared = vi.fn();
  expect(idle).not.toBe(sheet);
  expect(idle.image).toMatchObject({ width: 1, height: 1 });
  expect(idle.colorSpace).toBe(sheet.colorSpace);
  expect(idle.anisotropy).toBe(sheet.anisotropy);
  idle.addEventListener('dispose', off); sheet.addEventListener('dispose', shared);
  expect(near.triangles).toBe(0);
  expect(post()).toBe(true);
  expect(near.triangles).toBe(2);
  expect(samples()).toBe(sheet);
  expect(off).toHaveBeenCalledTimes(1);
  near.drops(1);
  expect(samples()).toBe(sheet);
  expect(post()).toBe(true);
  expect(samples()).toBe(sheet);
  end();
  expect(off).toHaveBeenCalledTimes(1);
  expect(shared).not.toHaveBeenCalled();
});

test('a failed reservation never brings a sheet onto the card, and closing releases its temporary pixel', () => {
  const { sheet, samples, post, end } = wall(true, 3);
  const idle = samples(), off = vi.fn();
  expect(idle).not.toBe(sheet);
  idle.addEventListener('dispose', off);
  expect(post()).toBe(false);
  expect(samples()).toBe(idle);
  end();
  expect(off).toHaveBeenCalledTimes(1);
});

test('desktop still prepares the original sheet before loading any wall', () => {
  const { sheet, samples, post, end } = wall(false);
  expect(samples()).toBe(sheet); expect(post()).toBe(true); expect(samples()).toBe(sheet);
  end();
});
