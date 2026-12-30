// The two pads pinch the near edge flat. While it is being lifted the
// free edge lags under the weight of the developer, then springs back.
import * as THREE from 'three/webgpu';
import type { Sheet } from './contact-sheet';
import { gripEdge } from './print-glove';
import type { Round } from './hands';

const rows = 24, columns = 12;
export class WetPaper {
  readonly mesh: THREE.Mesh;
  private readonly pos = new THREE.BufferAttribute(new Float32Array((rows+1)*(columns+1)*3),3).setUsage(THREE.DynamicDrawUsage);
  private readonly width: number;
  private readonly length: number;
  private readonly x: number;
  private last = -1;
  private readonly below: THREE.Object3D[] = [];

  constructor({ canvas, enlargement: box }: Sheet, material: THREE.Material) {
    this.width = box.w / 3000;
    this.length = box.h / 3000;
    this.x = Math.min(this.width/2 - .014, this.width * .36);
    const g = new THREE.BufferGeometry(), uv = [], index = [], wet = [];
    for (let row = 0; row <= rows; row++) for (let i = 0; i <= columns; i++) {
      const u = i/columns, v = row/rows, n = row*(columns+1)+i;
      wet.push(1+v);
      uv.push((box.x + u * box.w) / canvas.width, 1 - (box.y + (1 - v) * box.h) / canvas.height);
      if (row && i) index.push(n-columns-2,n-columns-1,n, n-columns-2,n,n-1);
    }
    g.setAttribute('position',this.pos);
    g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(this.pos.count*3),3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    g.setAttribute('bath',new THREE.Float32BufferAttribute(wet,1));
    g.setIndex(index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(),.15);
    this.mesh = new THREE.Mesh(g,material);
    this.mesh.name = 'Photograph in the developer';
    this.bend(0);
  }

  private bend(lift: number): void {
    if (lift === this.last) return;
    this.last = lift;
    const step = this.length / rows;
    const droop = .138*lift + .245*Math.sin(Math.PI*lift);
    let y = .0022, z = this.length/2;
    for (let row = 0; row <= rows; row++) {
      // March along arclength. The top of the picture mustn't stretch
      // as the far edge follows the tongs up through the surface.
      if (row) {
        const angle = droop * Math.max(0, (row - 3.5)/(rows-3.5));
        y -= step*Math.sin(angle);
        z -= step*Math.cos(angle);
      }
      for (let col = 0; col <= columns; col++) {
        const x = (col/columns - .5)*this.width;
        const corner = (x-this.x) / this.width;
        this.pos.setXYZ(row*(columns+1)+col,x,y-.047 * droop * corner * corner,z);
      }
    }
    this.pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  /** Position of the two low points on the unsupported side. */
  edge(which: number, target: THREE.Vector3): THREE.Vector3 {
    return this.mesh.localToWorld(target.fromBufferAttribute(this.pos, which ? 3*(columns+1) : 0));
  }

  private remove(): void {
    this.mesh.removeFromParent();
    for (const face of this.below) face.visible = true;
    this.below.length = 0;
  }

  draw(print: Round['print']): void {
    if (!print?.paper) { this.remove(); return; }
    const { paper, tongs, glove } = print;
    if (this.mesh.parent !== paper) {
      this.remove();
      for (const face of paper.children) if (face.visible) {
        this.below.push(face);
        face.visible = false;
      }
      paper.add(this.mesh);
    }
    print.tall = this.length > this.width;
    this.bend(print.lift ?? 0);
    if (tongs) gripEdge(paper,tongs,glove,this.x,this.length/2 - .012);
  }

  stop(): void {
    this.remove();
    this.mesh.geometry.dispose();
  }
}
