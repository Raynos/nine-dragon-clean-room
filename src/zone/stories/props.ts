// Things a story brings into a place that is built already: the same scanned surfaces as the street's, each a mesh of its own that can be moved.
import * as THREE from 'three/webgpu';
import type { Game } from '../../../pages/one/types';
import type { Wear } from '../../../pages/one/stage';
import type { Vec } from '../../core/hook';
import { ends } from '../../draw/ends';
import { boardAtlas, boardMaterial, boardMesh } from '../../look/parts/boards';
import { paneMaterial, paneMesh } from '../../look/parts/panes';
import { Shape } from '../../look/parts/shape';
import { scanMaterial, weather, type Weather } from '../../look/scans/material';

/** what the page's own games have, and a test's have not */
interface Dressed { screen?: { wear?: Wear }; view?: { makes?(o: THREE.Object3D): Promise<void> }; light?: { now?: Weather } }

/** the weather of whoever has none: one for all, so that their shaders are written once (look/one-text.ts) */ const STILL = weather();
export class Props {
  private readonly fighters = new Set<THREE.Object3D>();
  /** its signs: painted a moment later */ private readonly boards: Promise<void>[] = []; private readonly drawn: { dispose(): void }[] = []; private over = false;
  readonly group = new THREE.Group(); private readonly skin: THREE.Material; private readonly glass: THREE.Material | null; private readonly game: Dressed;
  constructor(game: Game) {
    this.game = game as unknown as Dressed; const wear = this.game.screen?.wear, now = this.game.light?.now ?? STILL; game.scene.add(this.group);
    this.skin = wear ? scanMaterial(wear.scans, wear.dirt, now) : new THREE.MeshStandardNodeMaterial(); this.glass = wear ? paneMaterial(wear.rooms, wear.dirt.noise, now) : null;
  }
  /** it stands at `at`, turned by `yaw` (0 faces +z); not to be seen until `show` says so */
  add(draw: (s: Shape) => void, at: Vec = { x: 0, y: 0, z: 0 }, yaw = 0): THREE.Group {
    const s = new Shape(), g = new THREE.Group(); draw(s); const m = new THREE.Mesh(s.build(), this.skin); m.castShadow = m.receiveShadow = true; g.add(m);
    if (s.panes.length && this.glass) g.add(new THREE.Mesh(paneMesh(s.panes), this.glass));
    const { wear } = this.game.screen ?? {}; if (s.boards.length && wear) this.boards.push(boardAtlas(s.boards, 512).then((atlas) => { if (this.over) { atlas.texture.dispose(); return; } this.drawn.push(atlas.texture); const mat = boardMaterial(atlas, wear.dirt.noise, this.game.light?.now ?? STILL); this.drawn.push(mat); g.add(new THREE.Mesh(boardMesh(s.boards, atlas), mat)); }).catch((e: unknown) => { console.warn('a sign:', e); }));
    g.position.set(at.x, at.y, at.z); g.rotation.y = yaw; g.visible = false; this.group.add(g); return g;
  }
  /** its shaders now, and not in the picture it is first seen in */
  async readies(): Promise<void> { await Promise.all(this.boards); await this.game.view?.makes?.(this.group); }
  makes(o: THREE.Object3D): Promise<void> { return this.game.view?.makes?.(o) ?? Promise.resolve(); }
  /** The fight gets its own doubles. Even the ones nobody meets will be remembered by the renderer after makes. */
  async fighter(o: THREE.Object3D): Promise<void> {
    try { if (!this.over) await this.makes(o); }
    finally { if (this.over) { o.removeFromParent(); ends(o); } else this.fighters.add(o); }
  }
  stop(): void {
    this.over = true;
    for (const o of this.fighters) { o.removeFromParent(); ends(o); } this.fighters.clear();
    for (const d of this.drawn) d.dispose(); this.group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); this.group.removeFromParent(); this.skin.dispose(); this.glass?.dispose();
  }
}
