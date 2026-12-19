// The grey city, dressed: one streamed cell's `dress` data (world/dress.ts) drawn with the look kit.
// Behind ?dress=1 on the city page (world/page.ts). The data is read by shape, so the kit stays free
// of the world's code; only the two functions at the foot know the city page.
import * as THREE from 'three/webgpu';
import type { Tier } from '../render/tier';
import { cellMid, cellOf, type CellId } from '../core/space';
import { M as METRICS } from '../metrics';
import { createLook, type Look, type KitChunk } from './index';
import { dressWall, type WallSpec } from './facade';
import { positionWorld, normalWorldGeometry } from './tsl';

/** A cell's dressing as world/dress.ts `CellDressing` gives it. */
export interface DressData {
  solids: readonly (readonly [number, number, number, number, number, number])[];
  openings: readonly { rect: readonly [number, number, number, number]; top: number }[];
  walls: readonly (WallSpec & { id: string; height: number })[];
  props: readonly unknown[];
}

export interface DressCount { walls: number; slots: number; bays: number; lamps: number }

/**
 * Dress every wall of a cell. `focus` is where the player stands or will: bays within the tier's
 * distances of it get the full module and the small things; the rest get the flat one.
 */
export function dressCell(look: Look, chunk: KitChunk, d: DressData, focus: THREE.Box3): DressCount {
  const t = look.tier, before = look.lamps.lamps.length;
  const detail = (p: THREE.Vector3) => {
    const far = focus.distanceToPoint(p);
    return (far < t.bayDetailDist ? 1 : 0) | (far < t.dressDist ? 2 : 0);
  };
  for (const [x0, y0, z0, x1, y1, z1] of d.solids) look.lamps.occlude(x0, y0, z0, x1, y1, z1);
  let slots = 0, bays = 0;
  for (const w of d.walls) {
    const mid = new THREE.Vector3(w.x + Math.cos(w.yaw) * w.width / 2, w.y, w.z - Math.sin(w.yaw) * w.width / 2);
    const close = focus.distanceToPoint(mid) < t.dressDist;
    dressWall(look, chunk, w, { detail, signs: w.shops && close ? Math.max(1, Math.round(w.width / 9)) : 0, occlude: close });
    slots += w.slots?.length ?? 0;
    bays += Math.max(1, Math.round(w.width / 3.2)) * w.floors;
  }
  return { walls: d.walls.length, slots, bays, lamps: look.lamps.lamps.length - before };
}

interface CityPage {
  renderer: THREE.WebGPURenderer;
  view: { scene: THREE.Scene; camera: THREE.PerspectiveCamera };
  tier: Tier;
  source: { load(id: CellId, stop: AbortSignal): Promise<{ dress: DressData }> };
  at: { x: number; y: number; z: number };
}

/**
 * The switch: dress the cell that holds `at`, turn the grey day to the look's wet night, and draw
 * the frame through the look's own post chain. The grey mesh stays: it is the walls' backs, the
 * floors and everything the hero touches.
 */
export async function dressCity(p: CityPage): Promise<{ look: Look; count: DressCount; cell: CellId }> {
  const { scene, camera } = p.view, S = METRICS.cellSize, id = cellOf(p.at.x, p.at.y, p.at.z), c = cellMid(id);
  const cell = await p.source.load(id, new AbortController().signal);
  const d = cell.dress, sky = d.openings[0];
  const y0 = Math.max(c.y - S / 2, p.at.y - 10), y1 = Math.min(c.y + S / 2, p.at.y + 32);
  const look = await createLook(p.renderer, scene, camera, p.tier, {
    fieldMin: new THREE.Vector3(c.x - S / 2, y0, c.z - S / 2), fieldMax: new THREE.Vector3(c.x + S / 2, y1, c.z + S / 2),
    groundY: p.at.y, sky: sky ? { rect: [sky.rect[0], sky.rect[1], sky.rect[2], sky.rect[3]], top: sky.top } : undefined,
  });
  const chunk = look.kit.chunk();
  const focus = new THREE.Box3(new THREE.Vector3(p.at.x - 14, p.at.y - 1, p.at.z - 14), new THREE.Vector3(p.at.x + 14, p.at.y + 3, p.at.z + 14));
  const count = dressCell(look, chunk, d, focus);
  scene.add(chunk.build());
  look.air.setOpenGround(c.x - S / 2, c.x + S / 2, c.z - S / 2, c.z + S / 2, p.at.y);

  // night: the grey page's sun becomes the little light the sky gives; its fog and sky give way to the look's
  scene.fog = null;
  scene.background = null;
  scene.traverse((o) => {
    const l = o as THREE.Light;
    if ((l as any).isDirectionalLight) { l.intensity = 0.1; l.color.setRGB(0.55, 0.7, 1); }
    if ((l as any).isHemisphereLight) l.intensity = 0.03;
  });
  await look.finish(new THREE.Vector3(p.at.x, p.at.y + 2.2, p.at.z));

  // the grey walls and floors take the lamps' light too, so the paving has its pools
  const lit = new Set<THREE.Material>();
  const lightGrey = () => scene.traverse((o) => {
    const m = o as THREE.Mesh, mat = m.material as any;
    if (!m.isMesh || !m.geometry?.getAttribute('tint') || lit.has(mat) || !mat?.colorNode) return;
    lit.add(mat);
    const fill = look.lamps.fill(positionWorld, normalWorldGeometry).add(look.lamps.skyLight(positionWorld, normalWorldGeometry));
    mat.emissiveNode = (mat.emissiveNode ?? fill.mul(0)).add(mat.colorNode.mul(fill));
    mat.needsUpdate = true;
  });

  // the page's own draw poses the hero and the camera, then renders: the look renders in its place
  const pipeline = (p.view as any).pipeline as { render(): void };
  const t0 = performance.now();
  let checked = -1;
  pipeline.render = () => {
    const now = performance.now();
    if (now - checked > 500 && lit.size === 0) { checked = now; lightGrey(); }
    look.frame((now - t0) / 1000);
  };
  (window as any).__dress = { look, count, cell: id };
  return { look, count, cell: id };
}
