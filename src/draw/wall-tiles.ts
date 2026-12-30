// The scanned walls are long and flat. Their bounding spheres reach
// across several floors, even beside or behind the camera. Test the
// actual extents too. Three still owns ordering and the indirect lists.
import * as THREE from 'three/webgpu';
import { Indexed } from './indexed';

interface Tile {
  active: boolean;
  visible: boolean;
  geometryIndex: number;
}

interface Layout {
  _instanceInfo: Tile[];
  _geometryInfo: { boundingBox: THREE.Box3 | null }[];
  _updateDrawParameters(camera: THREE.Camera, geometry: THREE.BufferGeometry, material: THREE.Material, format?: string): void;
}

const draw = (THREE.BatchedMesh.prototype as unknown as Layout)._updateDrawParameters;
const view = new THREE.Frustum(), lens = new THREE.Matrix4();
const matrix = new THREE.Matrix4(), identity = new THREE.Matrix4(), moved = new THREE.Box3();

export class WallTiles extends Indexed {
  // A sort callback may accept any batch, including this one.
  declare customSort: THREE.BatchedMesh['customSort'];
  private readonly outside: Tile[] = [];

  _updateDrawParameters(camera: THREE.Camera, geometry: THREE.BufferGeometry, material: THREE.Material, format?: string): void {
    if (!this.perObjectFrustumCulled || (camera as THREE.ArrayCamera).isArrayCamera) {
      return draw.call(this, camera, geometry, material, format);
    }
    lens.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(this.matrixWorld);
    view.setFromProjectionMatrix(lens, camera.coordinateSystem, camera.reversedDepth);
    const { _instanceInfo: tiles, _geometryInfo: shapes } = this as unknown as Layout;
    const off = this.outside;
    try {
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i]!;
        if (!tile.active || !tile.visible) continue;
        const box = shapes[tile.geometryIndex]!.boundingBox;
        if (!box) continue;
        this.getMatrixAt(i, matrix);
        if (view.intersectsBox(matrix.equals(identity) ? box : moved.copy(box).applyMatrix4(matrix))) continue;
        tile.visible = false;
        off.push(tile);
      }
      draw.call(this, camera, geometry, material, format);
    } finally {
      // This pass can be the eye, the sun, or an indoor view. Preserve
      // other visibility decisions including the occlusion pass.
      for (let j = 0; j < off.length; j++) off[j]!.visible = true;
      off.length = 0;
    }
  }
}
