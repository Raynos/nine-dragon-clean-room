import * as THREE from 'three/webgpu';
import { normalViewGeometry, positionViewDirection } from 'three/tsl';
import { abs, attribute, dot, mix, texture, vec3 } from '../../look/tsl';
import { bumpNormal } from '../../look/surface';
import { Slowly } from '../../core/breath';
import { Rng } from '../../core/rng';

// A folded vane overlaps the one below it. The barbs split on either
// side of a paler shaft. Height and sheen vary even within one feather.
function* weave(): Generator<undefined,Uint8Array> {
  const n=192, a=new Uint8Array(n*n*4), rng=new Rng(4873);
  const tiles=Array.from({length:108},()=>({
    lean:rng.range(-5,5), bend:rng.range(-3,3), radius:rng.range(12,16),
    offset:rng.range(-3,3), lift:rng.range(-3,3), length:rng.range(28,36),
    base:rng.range(154,193), turn:rng.range(-21,21), split:rng.range(.19,.69)*rng.sign(),
  }));
  for(let y=0;y<n;y++) {
    for(let i=y*n;i<(y+1)*n;i++) {
      const v=131+Math.floor(rng.range(-18,18)), k=i*4;
      a[k]=a[k+2]=v;
      a[k+1]=68;
      a[k+3]=255;
    }
    if((y&15)===15) yield;
  }
  // Draw towards the crown, crossing both seams with the same pattern.
  for(let row=12;row>=-2;row--) for(let j=0;j<9;j++) {
    if(j%3===0) yield;
    const tile=tiles[9*((row+12)%12)+j]!;
    const start=16*row+tile.lift, root=n/9*(j+.5*(row&1))+tile.offset;
    for(let y=Math.max(0,Math.ceil(start));y<Math.min(n,start+tile.length);y++) {
      const u=(y-start)/tile.length;
      const lift=Math.exp((u-1)*6);
      const centre=root+tile.lean*u+tile.bend*4*u*(1-u);
      const width=tile.radius*(.93+.13*Math.sin(u*6))*Math.sqrt(1-u**5);
      for(let x=Math.ceil(centre-width);x<centre+width;x++) {
        const dx=x-centre, d=dx/width;
        const tooth=y-.48*Math.abs(dx)-.134*dx-.045*dx*dx;
        const slope=Math.sin(3.9*tooth+.28*Math.sin(x*1.7+y*.37));
        if((Math.abs(d)>.88 || Math.abs(d-tile.split)<.028 && u>.64) && slope<-.21) continue;
        const seam=Math.exp(-1.34*Math.abs(dx)), split=Math.abs(d-tile.split)<.042 && u>.74;
        const tilt=tile.turn*d, speckle=Math.sin(x*142.7+y*17.3+Math.cos(x*4.91-y*3.06)*6.9);
        const k=4*(y*n+(x+n)%n);
        const bright=tile.base+tilt+12*slope+speckle*14+19*seam-24*Number(split);
        a[k]=Math.max(60,Math.min(255,bright+lift*31-35*(1-u)));
        a[k+1]=Math.max(0,Math.min(255,79+54*u+17*seam+15*slope+speckle*11+37*lift-32*Number(split)));
        a[k+2]=Math.max(36,Math.min(255,148-tilt*2+16*speckle-9*slope+19*lift));
      }
    }
  }
  // The wing bars cross the tips of dark coverts. Their trailing
  // edges pick up the same chips and seams as the overlapping vanes.
  for(let y=0;y<136;y++) {
    if((y&7)===0) yield;
    const v=(y-3)/128, tip=Math.sin(36*v+Math.sin(19*v))*.006;
    const strength=Math.min(1,Math.max(0,28*(v-.022)));
    for(let x=0;x<n;x++) {
      const u=(x/n-.126+.112*v)/.86, k=4*(y*n+x);
      // A chip smaller than half a texel keeps each bar continuous.
      const chip=Math.max(-.0026,Math.min(.0026,(a[k+1]!-115)*.00019));
      const q=u-.726+.282*v-.047*v*v+tip+chip;
      const dark=Math.min(1,Math.max(0,(.049-Math.min(Math.abs(q),Math.abs(q-.16)))*101));
      a[k+3]=Math.round(255-(243-6*Math.sin(x*.34))*dark*strength);
    }
  }
  // The rest of this channel holds the leg band, repeated so the
  // engraving can be read from either shoulder.
  const die = (x:number, step:number, digits:number[][])=>{
    for(const glyph of digits) {
      for(let row=0;row<5;row++) for(let col=0;col<3;col++) {
        if(!(glyph[row]! & (4>>col))) continue;
        for(let j=0;j<6;j++) for(let i=0;i<step;i++) {
          const u=(x+col*step+i+n)%n;
          a[4*((151+row*6+j)*n+u)+3]=18;
        }
      }
      x+=4*step;
    }
  };
  for(const side of [0,96]) {
    die(side-17,5,[[2,6,2,2,7],[7,5,7,1,7]]); // 19
    die(side+26,3,[[7,4,7,1,7],[2,5,7,5,5],[5,7,7,7,5],[7,4,5,5,7]]); // SANG
  }
  return a;
}

// Prepare once under the street's shared frame allowance. A visitor who
// reaches the feeding table first can finish that same sheet immediately.
export const plumage=new Slowly(weave());

export function coat(): THREE.MeshStandardNodeMaterial {
  const patch=new THREE.DataTexture(plumage.now(),192,192);
  patch.wrapS=patch.wrapT=THREE.RepeatWrapping;
  patch.generateMipmaps=true;
  patch.magFilter=THREE.LinearFilter; patch.minFilter=THREE.LinearMipmapLinearFilter;
  patch.needsUpdate=true;
  const m=new THREE.MeshStandardNodeMaterial({vertexColors:true,side:THREE.DoubleSide});
  const surface=attribute('aQuill','vec4'), v=texture(patch,surface.xy);
  const band=surface.z.mul(-1).max(0), down=surface.z.max(0).min(1), silk=surface.w.max(0);
  const cornea=surface.w.mul(-1).max(0);
  const bars=surface.z.sub(1).max(0);
  const body=mix(mix(1,v.r.mul(1.59),down),v.a,band).mul(mix(1,v.a,bars));
  const d=abs(dot(normalViewGeometry,positionViewDirection));
  const hue=d.mul(d).add(v.r.sub(.66).mul(.81)).min(1).max(0);
  const shine=mix(vec3(2.23,.61,1.81),vec3(.39,2.06,1.46),hue);
  m.colorNode=vec3(body).mul(mix(vec3(1),shine,silk));
  m.normalNode=bumpNormal(v.g.mul(down).mul(.00047));
  m.metalnessNode=band.mul(v.a).mul(.67);
  m.roughnessNode=mix(.56,v.b.mul(.5).add(.43),down).sub(silk.mul(.30)).sub(band.mul(v.a).mul(.27)).sub(cornea.mul(.38));
  m.addEventListener('dispose',()=>patch.dispose());
  return m;
}
