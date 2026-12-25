// Who and what is lit as a person in the city (src/zone/city/dress.ts): a district's floor that was taken for one turned pale.
import * as THREE from 'three/webgpu';
import { expect, it } from 'vitest';
import { comesIn } from '../../src/zone/city/dress';

const made = (lit: boolean): THREE.Material => { const m = new THREE.MeshStandardNodeMaterial(); if (lit) (m as unknown as { lightsNode: unknown }).lightsNode = {}; return m; };
it('takes no floor or wall of a district for a person', () => { const m = made(true); expect(comesIn(new THREE.Mesh(new THREE.BufferGeometry(), m), m)).toBe(false); });
it('takes for one whoever has a body, and what is carried in without a light of its own', () => { const own = made(true), bare = made(false); expect(comesIn(new THREE.SkinnedMesh(new THREE.BufferGeometry(), own), own)).toBe(true); expect(comesIn(new THREE.Mesh(new THREE.BufferGeometry(), bare), bare)).toBe(true); });
