// The family keeps a print, never a copy of the negative. The developer
// changes the paper. Light on it comes from the market, even in a blackout.
import * as THREE from 'three/webgpu';
import { onceDrawn } from '../../../hero/sight';
import { smooth } from '../../../core/rng';
import { Shape } from '../../../look/parts/shape';
import type { Photograph } from '../../../photos/album';
import { browser, type Reader } from '../../rooms/contact-sheet';

export const location = { x: -13.303, y: 251.585, z: 113.0006 };
const scale = 1 / 2440;

export function border(w: number, h: number) {
  const ratio = 704 / Math.max(w,h);
  const innerW = Math.max(1,w*ratio), innerH = Math.max(1,h*ratio);
  return { innerW, innerH, x: 19, y: 24, width: Math.ceil(innerW)+38, height: Math.ceil(innerH)+72 };
}

type Size = ReturnType<typeof border>;

/** Same toe and fogging as the wet tray. A little colour on the two wings,
 * as if the family had brushed transparent dyes over the dry silver. */
export function silver(data: Uint8ClampedArray, exposure: number, tint = 1): void {
  const whites = 1 - Math.max(0,exposure-.78) * (.93/.22);
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]!, g = data[i+1]!, b = data[i+2]!;
    const light = Math.sqrt(.2126*r*r + .7152*g*g + .0722*b*b);
    const density = smooth(.04,.65,exposure*(1.22-.26*light/255));
    const red = smooth(26,105,r - Math.max(g,b)), jade = smooth(14,71,Math.min(g,b)-r);
    // The brush only glazes the coloured halo. Hot pinpoints in the
    // negative should still read as bare paper through a thin wash.
    const lightest = Math.max(r,g,b);
    const core = smooth(219,253,lightest) * smooth(78,167,Math.min(r,g,b));
    const dye = tint * density * (1 - .87*core);
    // Print down for the highlights. A filtered enlargement leaves
    // pale silver under the dye, even below a saturated red flare.
    const colour = Math.max(red,jade);
    const local = light + .87*colour*(lightest-light);
    // Dodge the apartment windows in the enlargement, keeping the
    // unlit roofs and the white border at their original densities.
    const dodged = local + .46*(255-local)*smooth(38,148,local);
    const base = Math.sqrt((1 - density*(1-.955*dodged/255))*whites);
    data[i] = 240*base*(1 - .77*jade*dye);
    data[i+1] = 234*base*(1 - (.10*jade + .63*red)*dye);
    data[i+2] = 217*base*(1 - (.055*jade + .69*red)*dye);
  }
}

function stamp(ctx: CanvasRenderingContext2D, box: Size): void {
  ctx.save();
  ctx.translate(box.width - 47,box.height - 25);
  ctx.rotate(-.078);
  ctx.strokeStyle = '#9f321ecc';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(-17,-17,34,34);
  ctx.lineJoin = 'round';
  for (const i of [-1,1]) {
    ctx.beginPath();
    ctx.moveTo(i*2,-8); ctx.lineTo(i*12,-11); ctx.lineTo(i*3,-3);
    ctx.lineTo(i*8,11); ctx.lineTo(0,3);
    ctx.stroke();
  }
  ctx.restore();
}

function develop(canvas: HTMLCanvasElement, image: ImageBitmap | HTMLImageElement, box: Size, exposure: number): void {
  const { width, height, innerW, innerH, x, y } = box;
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas for the keeper’s print');
  ctx.fillStyle = '#eee8d7';
  ctx.fillRect(0,0,width,height);
  ctx.fillStyle = '#504739';
  ctx.fillRect(x-1,y-1,innerW+2,innerH+2);
  ctx.drawImage(image,x,y,innerW,innerH);
  const surface = ctx.getImageData(x,y,Math.round(innerW),Math.round(innerH));
  silver(surface.data,exposure);
  ctx.putImageData(surface,x,y);
  stamp(ctx,box);
  // A contact shadow inside the little spring clip.
  const d = ctx.createRadialGradient(width/2,10,9,width/2,10,59);
  d.addColorStop(0,'#23130ad1'); d.addColorStop(1,'#56412300');
  ctx.fillStyle = d;
  ctx.fillRect(width/2-60,0,120,71);
}

/** Pin the top edge. The coated side dries a little short, so the lower
 * corners curl forward. The back samples only the unexposed paper. */
export function paper(box: Size): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], indices: number[] = [];
  const nx = 14, ny = 11;
  for (const back of [false,true]) {
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
      const u = i/nx, v = j/ny, a = 2*u-1;
      const z = v*v*(.010+.009*a*a+.005*a) + .002*v*Math.sin(4*a+v);
      const n = pos.length/3;
      pos.push((u-.5)*box.width*scale, -v*box.height*scale, z);
      if (back) uv.push(.011,.5+.32*v);
      else uv.push(u,1-v);
      if (!i || !j) continue;
      const left = n-1, up = n-nx-1;
      if (back) indices.push(up-1,up,left, left,up,n);
      else indices.push(up-1,left,up, left,n,up);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

export function clip(): THREE.BufferGeometry {
  const shape = new Shape();
  const brass = {scan:'plain',tint:[.6,.32,.09]} as const;
  const patina = {scan:'plain',tint:[.12,.056,.023]} as const;
  const edge = {scan:'plain',tint:[.8,.51,.21]} as const;
  shape.box([-.016,-.009,-.004],[.016,.014,-.0003],patina,{bevel:.001});
  shape.box([-.016,-.009,.0018],[.016,.011,.004],brass,{bevel:.0008});
  shape.tube([[-.017,-.008,.003],[.017,-.008,.003]],.0015,edge,8,true);
  shape.tube([[-.018,.01,.001],[.018,.01,.001]],.004,brass,10,true);
  shape.tube([[0,.01,-.037],[0,.01,.006]],.0037,patina,10,true);
  shape.tube([[-.012,.01,.003],[-.008,.026,.009],[.008,.026,.009],[.012,.01,.003]],.0014,edge,7,true);
  const g = shape.build(), tint = g.getAttribute('aTint');
  const rgb = new Float32Array(tint.count*3);
  for (let i = 0; i < tint.count; i++) {
    rgb[3*i] = tint.getX(i)*2;
    rgb[3*i+1] = tint.getY(i)*2;
    rgb[3*i+2] = tint.getZ(i)*2;
  }
  g.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  return g;
}

/** The red shade over the fruit is behind the paper. A thick silver
 * print passes much less light than the silk wings. Bake a diffuse term
 * from this fixed source, with a penumbra behind the middle upright.
 * The gain also accounts for fill off the canopy and the counter. */
export function bounce(x: number, down: number): number {
  // KIOSKS[1] and produceLamp(1), in metres relative to the top edge.
  const depth = location.x + 15, rise = 252.434-location.y+down;
  const r2 = depth*depth + rise*rise + x*x;
  const falloff = Math.max(0,1-r2*r2/2401);
  const irradiance = 48 * falloff*falloff * depth/(r2*Math.sqrt(r2));
  const open = smooth(.016,.061,Math.abs(x));
  return irradiance * (.106 + .050*open);
}

function transmitted(box: Size): THREE.DataTexture {
  const w = 40, h = 24;
  const bytes = new Uint8Array(w*h*4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = ((i+.5)/w-.5)*box.width*scale;
    const down = (1-(j+.5)/h)*box.height*scale;
    const light = Math.min(1,bounce(x,down)/2);
    const p = (j*w+i)*4;
    bytes[p] = 255*light;
    bytes[p+1] = 194*light;
    bytes[p+2] = 135*light;
    bytes[p+3] = 255;
  }
  const map = new THREE.DataTexture(bytes,w,h);
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

export class Mount {
  readonly root = new THREE.Group();
  private readonly map: THREE.CanvasTexture;
  private readonly sheet: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardNodeMaterial>;
  private readonly clasp = new THREE.Mesh(clip(),new THREE.MeshStandardNodeMaterial({
    vertexColors:true, roughness:.43, metalness:.68,
  }));
  private age = 0;
  private flat?: THREE.Group;

  constructor(private readonly canvas: HTMLCanvasElement, box: Size) {
    this.root.name = 'The kite seller’s photograph';
    this.root.position.copy(location);
    this.root.rotation.set(0,Math.PI/2,-.034,'YXZ');
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.sheet = new THREE.Mesh(paper(box),new THREE.MeshStandardNodeMaterial({
      map:this.map, roughness:.61, metalness:0, lightMap:transmitted(box), lightMapIntensity:2,
    }));
    this.sheet.receiveShadow = this.clasp.receiveShadow = true;
    for (const part of [this.sheet,this.clasp]) {
      part.geometry.computeBoundingSphere();
      onceDrawn(part,part.geometry.boundingSphere!);
    }
    this.root.add(this.sheet,this.clasp);
    this.step(0);
  }

  /** Asking for compilation alone can leave both materials waiting for
   * their first colour pass. Submit the actual pair at zero area while
   * approaching the counter. No covered fragments, no visible gift. */
  proof(scene: THREE.Object3D): void {
    if (this.flat || this.drawn || this.root.parent) return;
    const flat = this.flat = new THREE.Group();
    flat.position.copy(location);
    flat.scale.setScalar(0);
    flat.add(this.sheet,this.clasp);
    scene.add(flat);
  }

  unpack(): void {
    if (!this.flat) return;
    this.flat.removeFromParent();
    this.flat = undefined;
    this.root.add(this.sheet,this.clasp);
  }

  /** Only a submitted colour draw restores ordinary culling. */
  get drawn(): boolean { return this.sheet.frustumCulled && this.clasp.frustumCulled; }

  step(dt: number): void {
    const t = this.age += dt;
    this.sheet.rotation.x = -.034-.011*Math.sin(2.2*t)-.007*Math.sin(6.7*t)
      - .12*Math.exp(-2.9*t)*Math.cos(9*t);
  }

  stop(): void {
    this.unpack();
    this.root.removeFromParent();
    this.sheet.material.lightMap?.dispose();
    this.sheet.material.dispose(); this.sheet.geometry.dispose();
    this.clasp.material.dispose(); this.clasp.geometry.dispose();
    this.map.dispose();
    this.canvas.width = this.canvas.height = 1;
  }
}

export async function mount(photo: Photograph, reader: Reader = browser): Promise<Mount> {
  const image = await reader.decode(photo.blob);
  try {
    const box = border(image.width,image.height);
    const canvas = reader.canvas();
    develop(canvas,image,box,photo.paper?.exposure ?? .68);
    return new Mount(canvas,box);
  } finally {
    if ('close' in image) image.close();
  }
}
