// City: owns the nine levels, streams them in, bakes the neon light atlas, drives the atmosphere.
import * as THREE from 'three';
import { buildLevel, type Yield } from './level';
import type { LevelBuild } from './ctx';
import type { SignAtlas } from './signs';
import { THEMES } from './theme';
import { shared, LIGHT_GRID_RES, LIGHT_GRID_TILES } from '../render/shared';
import { LEVEL_COUNT } from '../core/constants';
import { damp } from '../core/rng';
import { buildShafts, type ShaftBuild } from './shaft';

export class City {
  levels = new Map<number, LevelBuild>();
  private building = new Map<number, Promise<LevelBuild>>();
  active = 0;
  private gridData: Uint8Array;
  gridTex: THREE.DataTexture;
  private tFog = new THREE.Color();
  private tSky = new THREE.Color();
  private tGround = new THREE.Color();
  private tKey = new THREE.Color();
  private tDensity = 0.007;
  onLevelBuilt?: (b: LevelBuild) => void;

  constructor(public scene: THREE.Scene, public atlas: SignAtlas) {
    const N = LIGHT_GRID_RES * LIGHT_GRID_TILES;
    this.gridData = new Uint8Array(N * N * 4);
    this.gridTex = new THREE.DataTexture(this.gridData, N, N, THREE.RGBAFormat, THREE.UnsignedByteType);
    this.gridTex.minFilter = this.gridTex.magFilter = THREE.LinearFilter;
    this.gridTex.needsUpdate = true;
    shared.uLightGrid.value = this.gridTex;
    this.shafts = buildShafts(atlas);
    scene.add(this.shafts.skeleton);
    this.shafts.skeleton.updateMatrixWorld(true);
    for (let L = 1; L <= LEVEL_COUNT; L++) {
      const g = this.shafts.lod[L]!;
      scene.add(g);
      g.updateMatrixWorld(true);
      this.bakeLight(L, this.shafts.light[L]!);
    }
  }
  shafts: ShaftBuild;

  ensure(level: number, pause: Yield = async () => {}): Promise<LevelBuild> {
    if (level < 1 || level > LEVEL_COUNT) return Promise.reject(new Error('bad level'));
    const have = this.levels.get(level);
    if (have) return Promise.resolve(have);
    let p = this.building.get(level);
    if (!p) {
      p = buildLevel(level, this.atlas, pause).then((b) => {
        this.levels.set(level, b);
        this.building.delete(level);
        this.bakeLight(level, b.light);
        b.group.visible = level === this.active;
        if (level === this.active) this.shafts.lod[level]!.visible = false;
        this.scene.add(b.group);
        b.group.updateMatrixWorld(true);
        this.onLevelBuilt?.(b);
        return b;
      });
      this.building.set(level, p);
    }
    return p;
  }

  private bakeLight(level: number, light: Float32Array) {
    const R = LIGHT_GRID_RES, N = R * LIGHT_GRID_TILES;
    const tx = (level - 1) % 3, ty = Math.floor((level - 1) / 3);
    // one blur pass, then sqrt-encode (shader squares and scales by 5)
    const tmp = new Float32Array(light.length);
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) for (let k = 0; k < 3; k++) {
      let s = 0, w = 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = i + di, jj = j + dj;
        if (ii < 0 || jj < 0 || ii >= R || jj >= R) continue;
        const ww = di === 0 && dj === 0 ? 2 : 1;
        s += light[(jj * R + ii) * 3 + k] * ww;
        w += ww;
      }
      tmp[(j * R + i) * 3 + k] = s / w;
    }
    for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
      const o = ((ty * R + j) * N + tx * R + i) * 4;
      for (let k = 0; k < 3; k++) {
        const v = tmp[(j * R + i) * 3 + k] * 0.085;
        this.gridData[o + k] = Math.min(255, Math.sqrt(Math.min(1, v / 5)) * 255);
      }
      this.gridData[o + 3] = 255;
    }
    this.gridTex.needsUpdate = true;
  }

  builtLevels(): number[] {
    return [...this.levels.keys()];
  }
  /** free a built level (it can be rebuilt on demand; the shaft impostor stands in meanwhile) */
  drop(level: number) {
    const b = this.levels.get(level);
    if (!b || level === this.active) return;
    this.levels.delete(level);
    this.scene.remove(b.group);
    b.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      (m.material as THREE.Material | undefined)?.dispose?.();
    });
    this.shafts.lod[level]!.visible = true;
  }

  setActive(level: number, instant = false) {
    this.active = level;
    for (const [lv, b] of this.levels) b.group.visible = lv === level;
    for (let L = 1; L <= LEVEL_COUNT; L++) this.shafts.lod[L]!.visible = !(L === level && this.levels.has(L));
    const th = THEMES[level];
    this.tFog.set(th.fog);
    this.tSky.set(th.sky);
    this.tGround.set(th.groundLight);
    this.tKey.set(th.key);
    this.tDensity = th.fogDensity;
    if (instant) {
      shared.uFogColor.value.copy(this.tFog);
      shared.uSkyColor.value.copy(this.tSky);
      shared.uGroundColor.value.copy(this.tGround);
      shared.uKeyColor.value.copy(this.tKey);
      shared.uFogParams.value.x = this.tDensity;
    }
  }

  /** happenings thicken the air (steam, ghost fog) */
  fogMul = 1;
  update(dt: number) {
    const k = 1 - Math.exp(-2.2 * dt);
    shared.uFogColor.value.lerp(this.tFog, k);
    shared.uSkyColor.value.lerp(this.tSky, k);
    shared.uGroundColor.value.lerp(this.tGround, k);
    shared.uKeyColor.value.lerp(this.tKey, k);
    shared.uFogParams.value.x = damp(shared.uFogParams.value.x, this.tDensity * this.fogMul, 2.2, dt);
  }
}
